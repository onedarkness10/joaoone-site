// ===== F5 sempre volta pro início do site =====
// O navegador costuma lembrar a posição da rolagem e também pula pra seção do
// #endereço (ex.: #sobre). Aqui desligamos as duas coisas ao carregar.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash) history.replaceState(null, "", location.pathname + location.search);
window.scrollTo({ top: 0, behavior: "instant" });

// ===== Escala da tela =====
// O layout é desenhado em 1920px de largura; em qualquer monitor ele é escalado
// proporcionalmente (CSS: zoom: var(--escala)). Medidas de getBoundingClientRect
// e do mouse vêm já escaladas, por isso dividimos por `escala` onde precisa.
// No celular (até 767px) as seções já adaptadas usam um palco de 390px (--escala-mob).
let escala = 1, escalaMob = 1;
const mqCelular = matchMedia("(max-width: 767px)");
function aplicarEscala() {
  const largura = document.documentElement.clientWidth;
  escala = largura / 1920;
  escalaMob = largura / 390;
  document.documentElement.style.setProperty("--escala", escala);
  document.documentElement.style.setProperty("--escala-mob", escalaMob);
}
aplicarEscala();
// escala do palco atual (celular ou computador), pra converter medidas da tela
const escalaAtual = () => (mqCelular.matches ? escalaMob : escala);
const aoRedimensionar = []; // funções que remedem coisas quando a tela muda
let timerResize;
window.addEventListener("resize", () => {
  aplicarEscala();
  clearTimeout(timerResize);
  timerResize = setTimeout(() => aoRedimensionar.forEach((fn) => fn()), 150);
});

// Header: clicar na logo volta suave pro topo
document.querySelector(".header__logo").addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: "smooth" });
  history.replaceState(null, "", location.pathname);
});

// ===== Menu (três barrinhas) =====
const menuBtn = document.querySelector(".header__menu-btn");
const menu = document.getElementById("menu");

function abrirMenu(abrir) {
  document.body.classList.toggle("menu-aberto", abrir);
  menuBtn.setAttribute("aria-expanded", abrir);
  menuBtn.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
  menu.setAttribute("aria-hidden", !abrir);
}

menuBtn.addEventListener("click", () => {
  abrirMenu(!document.body.classList.contains("menu-aberto"));
});
// fecha ao clicar num link ou no fundo escuro
document.querySelectorAll("[data-fechar-menu]").forEach((el) =>
  el.addEventListener("click", () => abrirMenu(false))
);
// fecha com Esc
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") abrirMenu(false);
});

// ===== Paralaxe da home no scroll =====
// Cada camada com data-speed é deslocada em (scroll * speed):
//   fundo (0.7)      → quase parado, parece bem longe
//   palavra (0.45)   → meio-termo
//   conteúdo (sem)   → rola normal
//   mão/laptop (-0.3)→ sobe mais rápido, parece mais perto
const home = document.querySelector(".home");
const camadas = [...home.querySelectorAll("[data-speed]")].map((el) => ({
  el,
  speed: parseFloat(el.dataset.speed),
}));

let agendado = false;
function atualizarParalaxe() {
  agendado = false;
  const y = Math.min(window.scrollY / escalaAtual(), home.offsetHeight); // só enquanto a home está na tela
  for (const { el, speed } of camadas) {
    el.style.transform = `translate3d(0, ${y * speed}px, 0)`;
  }
}

window.addEventListener(
  "scroll",
  () => {
    if (!agendado) {
      agendado = true;
      requestAnimationFrame(atualizarParalaxe);
    }
  },
  { passive: true }
);
atualizarParalaxe();

// ===== Rabiscos que se desenham ao descer (todas as seções) =====
document.querySelectorAll(".rabisco").forEach((p) => {
  p.setAttribute("pathLength", "1");
  p.style.transitionDelay = `${p.dataset.delay || 0}s`;
  p.style.transitionDuration = `${p.dataset.dur || 0.4}s`;
});

// ===== Seção 3: estrelas das ferramentas (data-nota="3.5") =====
const NS = "http://www.w3.org/2000/svg";
document.querySelectorAll(".ferr__estrelas").forEach((linha) => {
  const nota = parseFloat(linha.dataset.nota);
  const atrasoCard = parseFloat(getComputedStyle(linha.closest(".ferr")).getPropertyValue("--d")) || 0;
  for (let i = 0; i < 5; i++) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.classList.add("estrela");
    const usar = (classe, meia) => {
      const u = document.createElementNS(NS, "use");
      u.setAttribute("href", "#estrela");
      u.setAttribute("class", classe);
      if (meia) u.setAttribute("clip-path", "url(#meia-estrela)");
      svg.appendChild(u);
    };
    if (nota >= i + 1) usar("cheia");
    else if (nota >= i + 0.5) { usar("vazia"); usar("cheia", true); }
    else usar("vazia");
    // cada estrela com tamanho/giro levemente diferente, como desenhada à mão
    svg.style.setProperty("--s", (0.9 + Math.random() * 0.25).toFixed(2));
    svg.style.setProperty("--r", `${(Math.random() * 16 - 8).toFixed(1)}deg`);
    svg.style.setProperty("--d", `${(atrasoCard - 0.3 + i * 0.09).toFixed(2)}s`);
    linha.appendChild(svg);
  }
});

// ===== Seção 3: bordas de papel rasgado =====
function rasgar(el) {
  const w = el.offsetWidth, h = el.offsetHeight;
  const baixoForte = el.dataset.rasgado === "baixo";
  const r = (max) => (Math.random() * max).toFixed(1);
  const pts = [];
  for (let x = 0; x <= w; x += 9) pts.push(`${x}px ${r(baixoForte ? 2 : 4)}px`);
  for (let y = 0; y <= h; y += 11) pts.push(`${w - r(baixoForte ? 2 : 3)}px ${y}px`);
  for (let x = w; x >= 0; x -= 7) pts.push(`${x}px ${h - r(baixoForte ? 12 : 5)}px`);
  for (let y = h; y >= 0; y -= 11) pts.push(`${r(3)}px ${y}px`);
  el.style.clipPath = `polygon(${pts.join(",")})`;
}
document.querySelectorAll("[data-rasgado]").forEach(rasgar);

// ===== Faixas (entre seções): texto em loop infinito =====
// Repete o grupo até cobrir bem mais que a tela e depois duplica tudo;
// a animação CSS anda exatamente uma cópia e recomeça no mesmo ponto, sem emenda.
document.querySelectorAll(".faixa__trilho").forEach((trilho) => {
  const faixa = trilho.parentElement;
  const grupo = trilho.querySelector(".faixa__grupo");
  const base = grupo.innerHTML;
  const VELOCIDADE = 64; // px por segundo (menor = mais devagar)

  // Monta o loop só depois da fonte carregar: medir com a fonte reserva deixa
  // as medidas erradas e o loop "teleporta" na emenda.
  function montarFaixa() {
    trilho.style.animation = "none";
    trilho.querySelectorAll(".faixa__grupo").forEach((g, i) => i && g.remove());
    grupo.innerHTML = base;
    // um grupo sozinho precisa cobrir a faixa inteira com sobra
    while (grupo.getBoundingClientRect().width / escalaAtual() < faixa.offsetWidth + 200) {
      grupo.insertAdjacentHTML("beforeend", base);
    }
    const copia = grupo.cloneNode(true);
    copia.setAttribute("aria-hidden", "true");
    trilho.appendChild(copia);
    // período exato = distância entre o início das duas cópias (com subpixel)
    const periodo = (copia.getBoundingClientRect().left - grupo.getBoundingClientRect().left) / escalaAtual();
    trilho.style.setProperty("--faixa-distancia", `${-periodo}px`);
    trilho.style.setProperty("--faixa-tempo", `${(periodo / VELOCIDADE).toFixed(2)}s`);
    void trilho.offsetWidth;
    trilho.style.animation = "";
  }
  montarFaixa();
  document.fonts.ready.then(montarFaixa);
  aoRedimensionar.push(montarFaixa);

  // pausa quando a faixa está fora da tela (não gasta nada à toa)
  new IntersectionObserver(([e]) => {
    trilho.style.animationPlayState = e.isIntersecting ? "running" : "paused";
  }).observe(faixa);

  // bordas cortadas em cima e embaixo, com uma linha clara seguindo o corte
  const W = faixa.offsetWidth, H = faixa.offsetHeight;
  const cima = [], baixo = [];
  for (let x = 0; x <= W; x += 14 + Math.random() * 18) {
    cima.push([x, 4 + Math.random() * 9]);
    baixo.push([x, H - 4 - Math.random() * 9]);
  }
  cima.push([W, 6]);
  baixo.push([W, H - 6]);
  const pts = [...cima, ...baixo.slice().reverse()];
  faixa.style.clipPath = `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
  const linha = (lista, dy) => lista.map(([x, y]) => `${x.toFixed(1)},${(y + dy).toFixed(1)}`).join(" ");
  faixa.insertAdjacentHTML(
    "beforeend",
    `<svg class="faixa__corte" viewBox="0 0 ${W} ${H}" aria-hidden="true">
       <polyline points="${linha(cima, 3)}" /><polyline points="${linha(baixo, -3)}" />
     </svg>`
  );
});

// ===== Galeria de projetos =====
// PRA ADICIONAR UM PROJETO: coloque o vídeo (e, se quiser, uma imagem de capa)
// na pasta videos/ e preencha uma linha aqui. Temas: motion, social, branding,
// comerciais, youtube. Sem "capa", o card mostra o nome do tema e um play.
const PROJETOS = [
  { titulo: "Nome do projeto", descricao: "Motion para campanha de lançamento.", tema: "motion",     video: "", capa: "" },
  { titulo: "Nome do projeto", descricao: "Identidade visual + motion.",          tema: "branding",   video: "", capa: "" },
  { titulo: "Nome do projeto", descricao: "Conteúdo para redes sociais.",         tema: "social",     video: "", capa: "" },
  { titulo: "Nome do projeto", descricao: "Motion para aplicativo.",              tema: "motion",     video: "", capa: "" },
  { titulo: "Nome do projeto", descricao: "Comercial para e-commerce.",           tema: "comerciais", video: "", capa: "" },
  { titulo: "Nome do projeto", descricao: "Abertura animada para canal.",         tema: "youtube",    video: "", capa: "" },
  { titulo: "Nome do projeto", descricao: "Reels animados.",                      tema: "social",     video: "", capa: "" },
  { titulo: "Nome do projeto", descricao: "Logo animado.",                        tema: "branding",   video: "", capa: "" },
  { titulo: "Nome do projeto", descricao: "Edição + motion para vídeo.",          tema: "youtube",    video: "", capa: "" },
];
const TEMAS = {
  motion: "Motion Design",
  social: "Social Media",
  branding: "Branding",
  comerciais: "Comerciais",
  youtube: "YouTube",
};
const porTela = () => (mqCelular.matches ? 4 : 6); // cards visíveis antes de clicar em "ver todos"
const ALTURA_LINHA = 275; // altura de um card (253) + espaço entre linhas (22)

const secaoGaleria = document.querySelector(".galeria");
const grade = document.getElementById("galeria-grade");
const vazio = document.querySelector(".galeria__vazio");
const verTodos = document.querySelector(".galeria__ver-todos");
const verTodosTexto = verTodos.querySelector(".galeria__ver-todos-texto");
let filtroAtual = "todos";
let mostrarTodos = false;

function montarGaleria() {
  const lista = PROJETOS.filter((p) => filtroAtual === "todos" || p.tema === filtroAtual);
  const visiveis = mostrarTodos ? lista : lista.slice(0, porTela());
  grade.innerHTML = "";
  visiveis.forEach((p, i) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "projeto";
    card.style.setProperty("--d", `${(i % porTela()) * 0.05}s`);
    card.setAttribute("aria-label", `Assistir: ${p.titulo}`);
    card.innerHTML = `
      <span class="projeto__capa">
        ${p.capa ? `<img src="${p.capa}" alt="" loading="lazy" />` : `<span class="projeto__tema">${TEMAS[p.tema] || ""}</span>`}
        <svg class="projeto__play" viewBox="0 0 58 58"><circle cx="29" cy="29" r="27" /><path d="M24,19 L40,29 L24,39 Z" /></svg>
      </span>
      <span class="projeto__info">
        <span class="projeto__nome"></span>
        <span class="projeto__desc"></span>
      </span>
      <svg class="projeto__mais" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16.5" /><path d="M18,10 V26 M10,18 H26" /></svg>`;
    card.querySelector(".projeto__nome").textContent = p.titulo;
    card.querySelector(".projeto__desc").textContent = p.descricao;
    card.addEventListener("click", () => abrirPlayer(p));
    // prévia: com vídeo, toca mudo na capa enquanto o mouse está em cima
    if (p.video) {
      let previa;
      card.addEventListener("mouseenter", () => {
        if (!previa) {
          previa = Object.assign(document.createElement("video"), { src: p.video, muted: true, loop: true, playsInline: true, preload: "none" });
          card.querySelector(".projeto__capa").prepend(previa);
        }
        previa.play().catch(() => {});
      });
      card.addEventListener("mouseleave", () => previa && previa.pause());
    }
    grade.appendChild(card);
  });

  vazio.hidden = lista.length > 0;
  verTodos.hidden = lista.length <= porTela();
  verTodos.classList.toggle("aberto", mostrarTodos);
  verTodosTexto.firstChild.textContent = mostrarTodos ? "Ver menos " : "Ver todos os projetos ";
  // linhas além das duas do layout aumentam a altura da seção
  const linhas = Math.ceil(visiveis.length / 3);
  secaoGaleria.style.setProperty("--extra", `${Math.max(0, linhas - 2) * ALTURA_LINHA}px`);
  secaoGaleria.style.setProperty("--n-cards", visiveis.length); // no celular é 1 card por linha
}

document.querySelectorAll(".galeria__filtros button").forEach((botao) => {
  botao.addEventListener("click", () => {
    document.querySelector(".galeria__filtros .ativo").classList.remove("ativo");
    botao.classList.add("ativo");
    filtroAtual = botao.dataset.filtro;
    mostrarTodos = false;
    montarGaleria();
  });
});
verTodos.addEventListener("click", () => {
  mostrarTodos = !mostrarTodos;
  montarGaleria();
  if (!mostrarTodos) secaoGaleria.scrollIntoView({ behavior: "smooth" });
});
montarGaleria();
// virou celular ↔ computador (girar a tela, redimensionar): remonta a quantidade de cards
mqCelular.addEventListener("change", montarGaleria);

// título no tamanho exato da referência (a Anton é mais larga que a letra original)
function ajustarTituloGaleria() {
  const larguras = mqCelular.matches
    ? { "galeria__titulo-1": 222, "galeria__titulo-2": 330 }
    : { "galeria__titulo-1": 473, "galeria__titulo-2": 698 };
  for (const [classe, alvo] of Object.entries(larguras)) {
    const el = document.querySelector(`.${classe}`);
    el.style.transform = "none";
    const atual = el.getBoundingClientRect().width / escalaAtual();
    el.style.transform = "";
    secaoGaleria.style.setProperty(classe.endsWith("1") ? "--sx1" : "--sx2", (alvo / atual).toFixed(3));
  }
}
ajustarTituloGaleria();
document.fonts.ready.then(ajustarTituloGaleria);
aoRedimensionar.push(ajustarTituloGaleria);

// mesmo ajuste pro título da tela de contato
function ajustarTituloContato() {
  const secao = document.querySelector(".contato");
  const larguras = mqCelular.matches
    ? { "contato__titulo-1": ["--sx1", 350], "contato__titulo-2": ["--sx2", 218] }
    : { "contato__titulo-1": ["--sx1", 673], "contato__titulo-2": ["--sx2", 418] };
  for (const [classe, [variavel, alvo]] of Object.entries(larguras)) {
    const el = secao.querySelector(`.${classe}`);
    el.style.transform = "none";
    const atual = el.getBoundingClientRect().width / escalaAtual();
    el.style.transform = "";
    secao.style.setProperty(variavel, (alvo / atual).toFixed(3));
  }
}
ajustarTituloContato();
document.fonts.ready.then(ajustarTituloContato);
aoRedimensionar.push(ajustarTituloContato);

// ---- player ----
const player = document.getElementById("player");
const playerVideo = player.querySelector(".player__video");
const playerSemVideo = player.querySelector(".player__sem-video");
let focoAntes = null;

function abrirPlayer(p) {
  focoAntes = document.activeElement;
  player.querySelector(".player__titulo").textContent = p.titulo;
  player.querySelector(".player__desc").textContent = p.descricao;
  playerVideo.hidden = !p.video;
  playerSemVideo.hidden = !!p.video;
  if (p.video) {
    playerVideo.src = p.video;
    if (p.capa) playerVideo.poster = p.capa;
  }
  player.hidden = false;
  document.body.style.overflow = "hidden";
  player.querySelector(".player__fechar").focus();
  if (p.video) playerVideo.play().catch(() => {});
}
function fecharPlayer() {
  if (player.hidden) return;
  playerVideo.pause();
  playerVideo.removeAttribute("src");
  playerVideo.removeAttribute("poster");
  playerVideo.load();
  player.hidden = true;
  document.body.style.overflow = "";
  if (focoAntes) focoAntes.focus();
}
player.querySelectorAll("[data-fechar-player]").forEach((el) => el.addEventListener("click", fecharPlayer));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") fecharPlayer();
});

// ===== Seção 4: números contando quando a seção aparece =====
const secaoSobre = document.querySelector(".sobre");
const numeros = [...document.querySelectorAll(".stat__num")].map((el) => ({
  el,
  alvo: parseInt(el.dataset.num, 10),
  sufixo: el.textContent.replace(/[0-9]/g, ""),
}));
let contou = false;
function contarNumeros() {
  const inicio = performance.now(), DUR = 1400;
  (function quadro(agora) {
    const t = Math.min(1, (agora - inicio) / DUR);
    const ease = 1 - Math.pow(1 - t, 3);
    for (const n of numeros) n.el.textContent = Math.round(n.alvo * ease) + n.sufixo;
    if (t < 1) requestAnimationFrame(quadro);
  })(inicio);
}

// ===== Seção 3: clicar na câmera dispara um flash =====
const camera = document.querySelector(".esp__camera");
const flash = document.querySelector(".flash-foto");
camera.addEventListener("click", () => {
  for (const el of [flash, camera]) {
    el.classList.remove(flash === el ? "ativo" : "clicou");
    void el.offsetWidth; // reinicia a animação mesmo clicando várias vezes seguidas
  }
  flash.classList.add("ativo");
  camera.classList.add("clicou");
});

// ===== Seção 3: cursor da "timeline do After Effects" segue o mouse =====
// O cursor anda só na horizontal e fica preso entre os limites dos retângulos
// (com folga de ~20px antes do fim), deslizando suave até a posição do mouse.
const secaoEsp = document.querySelector(".esp");
const cursorTL = document.getElementById("cursor-timeline");
const TL = {
  origem: 941, // x original da linha no desenho
  min: 695,    // bloco mais à esquerda começa em 675 → 20px de folga
  max: 1150,   // bloco mais à direita termina em 1170 → 20px de folga
};
let tlAlvo = TL.origem;
let tlAtual = TL.origem;
let tlRodando = false;

function animarCursor() {
  tlAtual += (tlAlvo - tlAtual) * 0.12; // easing: vai desacelerando ao chegar
  cursorTL.setAttribute("transform", `translate(${(tlAtual - TL.origem).toFixed(2)},0)`);
  if (Math.abs(tlAlvo - tlAtual) > 0.3) requestAnimationFrame(animarCursor);
  else tlRodando = false;
}

secaoEsp.addEventListener("mousemove", (e) => {
  const x = (e.clientX - secaoEsp.getBoundingClientRect().left) / escalaAtual();
  tlAlvo = Math.min(TL.max, Math.max(TL.min, x));
  if (!tlRodando) {
    tlRodando = true;
    requestAnimationFrame(animarCursor);
  }
});

// Desenha/anima quando a seção entra na tela; reseta quando sai totalmente,
// pra tocar de novo sempre que a pessoa descer até ela.
const observador = new IntersectionObserver(
  (entradas) => {
    for (const entrada of entradas) {
      const secao = entrada.target;
      if (entrada.intersectionRatio >= 0.45) {
        secao.classList.add("desenhar");
        if (secao === secaoSobre && !contou) { contou = true; contarNumeros(); }
      } else if (entrada.intersectionRatio === 0) {
        secao.classList.remove("desenhar");
        if (secao === secaoSobre) contou = false;
      }
    }
  },
  { threshold: [0, 0.45] }
);
document.querySelectorAll("[data-anima]").forEach((s) => observador.observe(s));