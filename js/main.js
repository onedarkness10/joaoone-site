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
let escala = 1, escalaMob = 1, escalaSec = 1, sobraSec = 0;
const mqCelular = matchMedia("(max-width: 767px)");
function aplicarEscala() {
  const largura = document.documentElement.clientWidth;
  escala = largura / 1920;
  escalaMob = largura / 390;
  document.documentElement.style.setProperty("--escala", escala);
  document.documentElement.style.setProperty("--escala-mob", escalaMob);
  // computador: as seções depois da home encolhem até caber inteiras na altura da janela
  escalaSec = Math.min(escala, window.innerHeight / 1080);
  document.documentElement.style.setProperty("--escala-sec", escalaSec);
  // a seção ocupa a tela toda; o palco de 1920 fica no meio, com essa sobra de cada lado
  const larguraSec = largura / escalaSec;
  sobraSec = (larguraSec - 1920) / 2;
  document.documentElement.style.setProperty("--sec-largura", `${larguraSec}px`);
  document.documentElement.style.setProperty("--sec-g", `${sobraSec}px`);
  // home do tamanho exato da janela (entre 800 e 1080 do palco): um scroll já leva pra seção 2
  const alturaHome = Math.round(Math.min(1080, Math.max(800, window.innerHeight / escala)));
  document.documentElement.style.setProperty("--home-h", `${alturaHome}px`);
  document.documentElement.style.setProperty("--home-sobe", `${Math.round((1080 - alturaHome) * 0.45)}px`);
}
aplicarEscala();
// escala do palco atual (celular ou computador), pra converter medidas da tela
const escalaAtual = () => (mqCelular.matches ? escalaMob : escala);
// mesma coisa, pras seções 2 em diante (reel, galeria, especialidades, sobre, contato)
const escalaSecao = () => (mqCelular.matches ? escalaMob : escalaSec);
const aoRedimensionar = []; // funções que remedem coisas quando a tela muda
let timerResize, larguraAntes = document.documentElement.clientWidth;
window.addEventListener("resize", () => {
  // no celular a barra de endereço some/aparece ao rolar e muda só a altura da janela:
  // nada do layout do celular depende da altura, então ignora (era o que travava o iPhone)
  const largura = document.documentElement.clientWidth;
  if (mqCelular.matches && largura === larguraAntes) return;
  larguraAntes = largura;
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

// rostinho animado em loop. Chrome/Edge/Firefox: WebM transparente. Safari e iPhone não mostram
// a transparência do WebM, então recebem a animação WebP. O desenho parado fica até a animação carregar.
document.querySelectorAll(".home__rosto, .contato__rosto").forEach(function rostoAnimado(rosto) {
  if (!rosto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ua = navigator.userAgent;
  const webkit = /iP(hone|ad|od)/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox|Android/.test(ua));
  const trocar = (novo) => {
    novo.className = rosto.className + " home__rosto--anim";
    novo.alt = rosto.alt;
    novo.setAttribute("aria-label", rosto.alt);
    if (rosto.dataset.speed) novo.dataset.speed = rosto.dataset.speed;
    novo.style.transform = rosto.style.transform;
    rosto.replaceWith(novo);
    const camada = camadas.find((c) => c.el === rosto); // o paralaxe passa a mover o novo
    if (camada) camada.el = novo;
    atualizarParalaxe();
  };
  if (webkit) {
    const img = new Image();
    const parado = rosto.getAttribute("src");
    img.onload = () => {
      img.onload = null;
      trocar(img);
      // fora da tela volta pro desenho parado: o WebP animado pesa no iPhone
      new IntersectionObserver(([e]) => {
        const quer = e.isIntersecting ? "videos/rosto-loop.webp" : parado;
        if (img.getAttribute("src") !== quer) img.src = quer;
      }, { rootMargin: "100px" }).observe(img);
    };
    img.src = "videos/rosto-loop.webp";
  } else {
    const v = Object.assign(document.createElement("video"), { muted: true, loop: true, autoplay: true, playsInline: true, preload: "auto" });
    v.disablePictureInPicture = true;
    v.setAttribute("disableremoteplayback", "");
    v.addEventListener("canplay", () => { trocar(v); v.play().catch(() => {}); }, { once: true });
    v.addEventListener("pause", () => v.play().catch(() => {})); // se algo pausar, volta a tocar
    v.src = "videos/rosto-loop.webm";
  }
});

// slot dos 3 "O" empilhados da logo: cada clique sobe a tira um O (o de cima some, o do meio
// vai pra cima, o de baixo vai pro meio e surge outro embaixo). Todos os O são cópias do O do meio.
(function slotDosO() {
  const logo = home.querySelector("svg.home__logo");
  const meio = logo && logo.querySelector('[data-letra="O do meio"]');
  if (!meio) return;
  const NS = "http://www.w3.org/2000/svg";
  const PASSO = 148; // distância entre um O e o próximo (medida no desenho)
  const novo = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  };
  // janela: a coluna dos O, do topo ao pé da logo
  const defs = novo("defs", {});
  const clip = novo("clipPath", { id: "janela-dos-o" });
  clip.appendChild(novo("rect", { x: 110, y: 0, width: 135, height: 290.93 }));
  defs.appendChild(clip);
  logo.prepend(defs);

  const slot = novo("g", { class: "slot-o", "clip-path": "url(#janela-dos-o)" });
  slot.appendChild(novo("rect", { class: "slot-o__area", x: 110, y: 0, width: 135, height: 290.93 }));
  const fita = novo("g", { class: "slot-o__fita" });
  for (let k = -1; k <= 2; k++) { // cima (cortado), meio, baixo (cortado) e o próximo, escondido
    const o = meio.cloneNode(true);
    o.setAttribute("data-letra", "O");
    o.setAttribute("transform", `translate(0 ${k * PASSO})`);
    fita.appendChild(o);
  }
  slot.appendChild(fita);
  logo.querySelectorAll('[data-letra^="O de"], [data-letra="O do meio"]').forEach((p) => p.remove());
  logo.appendChild(slot);

  let girando = false, fila = 0;
  function girar() {
    if (girando) { fila = Math.min(fila + 1, 3); return; } // cliques rápidos viram giros seguidos
    girando = true;
    const anim = fita.animate(
      [{ transform: "translateY(0)" }, { transform: `translateY(${-PASSO}px)` }],
      { duration: 520, easing: "cubic-bezier(.55, -0.15, .3, 1.3)" }
    );
    anim.onfinish = () => { // volta pro começo sem animar: como os O são iguais, não dá pra perceber
      girando = false;
      if (fila > 0) { fila--; girar(); }
    };
  }
  slot.addEventListener("click", girar);
})();
// mexidinha na mão e no notebook ao passar o mouse (ou tocar, no celular)
home.querySelectorAll(".home__mao, .home__laptop").forEach((el) => {
  el.addEventListener("mouseenter", () => {
    if (el.classList.contains("mexendo")) return; // deixa terminar a anterior
    el.classList.add("mexendo");
  });
  el.addEventListener("animationend", () => el.classList.remove("mexendo"));
});

// ===== Rabiscos que se desenham ao descer (todas as seções) =====
document.querySelectorAll(".rabisco").forEach((p) => {
  p.setAttribute("pathLength", "1");
  p.style.transitionDelay = `${p.dataset.delay || 0}s`;
  p.style.transitionDuration = `${p.dataset.dur || 0.4}s`;
});

// ===== Seção 3: líquido preto que enche a caixa da ferramenta no mouse =====
document.querySelectorAll(".ferr__papel").forEach((papel) => {
  const onda = '<svg viewBox="0 0 400 36" preserveAspectRatio="none"><path d="M0,18 C33,-4 67,-4 100,18 S167,40 200,18 S267,-4 300,18 S367,40 400,18 V36 H0 Z" /></svg>';
  papel.insertAdjacentHTML("afterbegin",
    `<div class="ferr__liquido" aria-hidden="true">${onda}</div><div class="ferr__liquido ferr__liquido--2" aria-hidden="true">${onda}</div>`);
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
  const k = H / 140; // no celular a faixa é menor: o corte encolhe junto
  const cima = [], baixo = [];
  for (let x = 0; x <= W; x += (14 + Math.random() * 18) * k) {
    cima.push([x, (4 + Math.random() * 9) * k]);
    baixo.push([x, H - (4 + Math.random() * 9) * k]);
  }
  cima.push([W, 6 * k]);
  baixo.push([W, H - 6 * k]);
  const pts = [...cima, ...baixo.slice().reverse()];
  faixa.style.clipPath = `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
  const linha = (lista, dy) => lista.map(([x, y]) => `${x.toFixed(1)},${(y + dy).toFixed(1)}`).join(" ");
  faixa.insertAdjacentHTML(
    "beforeend",
    `<svg class="faixa__corte" viewBox="0 0 ${W} ${H}" aria-hidden="true">
       <polyline points="${linha(cima, 3 * k)}" /><polyline points="${linha(baixo, -3 * k)}" />
     </svg>`
  );
});

// ===== Galeria de projetos =====
// PRA ADICIONAR UM PROJETO, preencha uma linha aqui:
//   vimeo:  link do vídeo completo no Vimeo (abre no player ao clicar)
//   previa: trechinho mudo em videos/ (toca no hover; no celular, quando o card aparece)
//   capa:   imagem parada do card (opcional; sem capa aparece o nome do tema)
//   video:  opcional, vídeo completo hospedado no próprio site (se não tiver Vimeo)
//   (com Vimeo, a capa e o formato do player — deitado/em pé — vêm sozinhos do próprio vídeo)
// Temas: motion, social, branding, comerciais, youtube.
const PROJETOS = [
  { titulo: "Chip na Copa",                      descricao: "", tema: "motion",     vimeo: "https://vimeo.com/1254083986/0f1351f589", previa: "videos/previas/chip-na-copa.mp4", capa: "" },
  { titulo: "Quinzena Loja do Reparador",        descricao: "", tema: "comerciais", vimeo: "https://vimeo.com/1254628565/e820143d3e", previa: "videos/previas/quinzena-loja-do-reparador.mp4", capa: "" },
  { titulo: "Finalização Black November",        descricao: "", tema: "comerciais", vimeo: "https://vimeo.com/1254629942/d1c7e39930", previa: "videos/previas/finalizacao-black-november.mp4", capa: "" },
  { titulo: "5 Dicas ChipCarreiras",             descricao: "", tema: "social",     vimeo: "https://vimeo.com/1254628372/59dd62af57", previa: "videos/previas/5-dicas-chipcarreiras.mp4", capa: "" },
  { titulo: "Dicas de Produtividade",            descricao: "", tema: "social",     vimeo: "https://vimeo.com/1254630768/45d7651b12", previa: "videos/previas/dicas-de-produtividade.mp4", capa: "" },
  { titulo: "Animação V15 DieselDiag",           descricao: "", tema: "motion",     vimeo: "https://vimeo.com/1254628255/035ef5abbb", previa: "videos/previas/animacao-v15-dieseldiag.mp4", capa: "" },
  { titulo: "ATT V15",                           descricao: "", tema: "motion",     vimeo: "https://vimeo.com/1254628371/3284236cdc", previa: "videos/previas/att-v15.mp4", capa: "" },
  { titulo: "Motion Novas Cargas OBDMAP",        descricao: "", tema: "motion",     vimeo: "https://vimeo.com/1254628520/0b887ab5a1", previa: "videos/previas/novas-cargas-obdmap.mp4", capa: "" },
  { titulo: "Black November Loja do Reparador",  descricao: "", tema: "comerciais", vimeo: "https://vimeo.com/1254628517/d19bec2b8b", previa: "videos/previas/black-november-loja-do-reparador.mp4", capa: "" },
];
const TEMAS = {
  motion: "Motion Design",
  social: "Social Media",
  branding: "Branding",
  comerciais: "Comerciais",
  youtube: "YouTube",
};
// cards quadrados: 4 por linha no computador, 2 no celular
const colunas = () => (mqCelular.matches ? 2 : 4);
const porTela = () => colunas() * 2; // duas linhas visíveis antes de clicar em "ver todos"
const ALTURA_LINHA = 510; // altura de um card 3x4 (488) + espaço entre linhas (22)

const secaoGaleria = document.querySelector(".galeria");
const grade = document.getElementById("galeria-grade");
const vazio = document.querySelector(".galeria__vazio");
const verTodos = document.querySelector(".galeria__ver-todos");
const verTodosTexto = verTodos.querySelector(".galeria__ver-todos-texto");
let filtroAtual = "todos";
let mostrarTodos = false;

// capa e proporção do vídeo direto do Vimeo (uma busca por vídeo, guardada)
const cacheVimeo = new Map();
function infoVimeo(link) {
  if (!cacheVimeo.has(link)) {
    cacheVimeo.set(link, fetch(`https://vimeo.com/api/oembed.json?width=960&url=${encodeURIComponent(link)}&v=${Math.floor(Date.now() / 36e5)}`) // muda a cada hora: pega a capa nova do Vimeo
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j && { capa: j.thumbnail_url, largura: j.width, altura: j.height })
      .catch(() => null));
  }
  return cacheVimeo.get(link);
}

// celular/tablet (sem mouse): a prévia toca quando o card está bem visível na tela
const comMouse = matchMedia("(hover: hover) and (pointer: fine)");
const observadorPrevias = new WeakMap();
const vigiaPrevias = new IntersectionObserver(
  (entradas) => entradas.forEach((e) => {
    const acoes = observadorPrevias.get(e.target);
    if (acoes) (e.isIntersecting ? acoes.tocar : acoes.parar)();
  }),
  { threshold: 0.15 } // começa a tocar assim que um pedacinho do card aparece
);

function montarGaleria() {
  vigiaPrevias.disconnect();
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
    // sem capa própria: usa a thumbnail do Vimeo
    if (!p.capa && p.vimeo) {
      infoVimeo(p.vimeo).then((info) => {
        if (!info || !info.capa) return;
        const img = Object.assign(document.createElement("img"), { src: info.capa, alt: "", loading: "lazy" });
        const tema = card.querySelector(".projeto__tema");
        if (tema) tema.replaceWith(img);
      });
    }
    card.addEventListener("click", () => abrirPlayer(p));
    // prévia muda: no computador toca com o mouse em cima; no celular, quando o card
    // aparece na tela. O arquivo só é baixado na primeira vez que precisa tocar.
    // Com arquivo de prévia (videos/), usa ele; senão toca o próprio vídeo do Vimeo,
    // mudo e sem controles, só enquanto precisa.
    const fontePrevia = p.previa || p.video;
    if (fontePrevia || p.vimeo) {
      let previa;
      const comando = (metodo) => previa && previa.contentWindow &&
        previa.contentWindow.postMessage(JSON.stringify({ method: metodo }), "https://player.vimeo.com");
      const tocar = () => {
        card.classList.add("tocando");
        if (previa) return fontePrevia ? previa.play().catch(() => {}) : comando("play");
        if (fontePrevia) {
          previa = Object.assign(document.createElement("video"), { src: fontePrevia, muted: true, loop: true, playsInline: true, preload: "auto" });
          previa.setAttribute("muted", ""); previa.setAttribute("playsinline", ""); previa.disablePictureInPicture = true;
          previa.play().catch(() => {});
        } else {
          previa = document.createElement("iframe");
          previa.className = "projeto__previa-vimeo";
          previa.src = linkVimeo(p.vimeo).replace("autoplay=1", "background=1&autoplay=1&muted=1&loop=1" + (mqCelular.matches ? "&quality=360p" : ""));
          previa.allow = "autoplay";
          previa.tabIndex = -1;
          // o iframe cobre o quadrado inteiro, mesmo com vídeo em pé ou deitado
          infoVimeo(p.vimeo).then((info) => info && info.largura && previa.style.setProperty("--proporcao", info.largura / info.altura));
          previa.addEventListener("load", () => setTimeout(() => previa.classList.add("pronta"), 350));
        }
        previa.setAttribute("aria-hidden", "true");
        card.querySelector(".projeto__capa").prepend(previa);
      };
      const parar = () => {
        card.classList.remove("tocando");
        if (!previa) return;
        if (fontePrevia) previa.pause();
        else if (mqCelular.matches) { previa.remove(); previa = null; } // celular: libera a memória
        else comando("pause");
      };
      // todos os cards tocam a prévia sozinhos enquanto aparecem na tela (computador e celular)
      observadorPrevias.set(card, { tocar, parar });
      vigiaPrevias.observe(card);
    }
    grade.appendChild(card);
  });

  vazio.hidden = lista.length > 0;
  verTodos.hidden = lista.length <= porTela();
  verTodos.classList.toggle("aberto", mostrarTodos);
  verTodosTexto.firstChild.textContent = mostrarTodos ? "Ver menos " : "Ver todos os projetos ";
  // linhas além das duas do layout aumentam a altura da seção
  const linhas = Math.ceil(visiveis.length / colunas());
  secaoGaleria.style.setProperty("--extra", `${Math.max(0, linhas - 2) * ALTURA_LINHA}px`);
  secaoGaleria.style.setProperty("--linhas", linhas); // usado na versão celular
}

document.querySelectorAll(".galeria__filtros button").forEach((botao) => {
  botao.addEventListener("click", () => {
    document.querySelector(".galeria__filtros .ativo").classList.remove("ativo");
    botao.classList.add("ativo");
    filtroAtual = botao.dataset.filtro;
    mostrarTodos = false;
    montarGaleria();
    filtroLiquido.escorrer();
  });
});

// ---- caixa líquida dos filtros: brota da linha e escorre até o filtro escolhido ----
// Cada lado da caixa é uma mola: o lado da frente é mais rápido que o de trás, então ela
// estica no caminho, abaixa um pouco e balança quando chega.
const filtroLiquido = (() => {
  const barra = document.querySelector(".galeria__filtros");
  const item = document.createElement("li");
  item.className = "filtros__liquido";
  item.setAttribute("role", "presentation");
  item.innerHTML = '<svg aria-hidden="true"><path /></svg>';
  barra.appendChild(item);
  const path = item.querySelector("path");
  const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");
  let largura = 0, altura = 0, rodando = false, antes = 0;
  const esq = { x: 0, v: 0, alvo: 0 }, dir = { x: 0, v: 0, alvo: 0 };

  function desenhar() {
    const base = altura - 3; // a linha tem 3px
    const vel = (esq.v + dir.v) / 2;
    const alt = (base - 2) * (1 - Math.min(0.3, Math.abs(vel) / 7000)); // abaixa enquanto corre
    const topo = base - alt;
    const tomba = Math.max(-10, Math.min(10, vel / 220)); // o topo fica pra trás, como líquido
    const l = esq.x, r = dir.x, R = Math.min(16, (r - l) / 3), F = 16;
    path.setAttribute("d",
      `M0,${altura} L0,${base} L${l - F},${base} ` +
      `C${l - F / 3},${base} ${l},${base - F / 3} ${l - tomba * 0.2},${base - F} ` +
      `L${l - tomba},${topo + R} Q${l - tomba},${topo} ${l - tomba + R},${topo} ` +
      `L${r - tomba - R},${topo} Q${r - tomba},${topo} ${r - tomba},${topo + R} ` +
      `L${r - tomba * 0.2},${base - F} C${r},${base - F / 3} ${r + F / 3},${base} ${r + F},${base} ` +
      `L${largura},${base} L${largura},${altura} Z`);
  }
  function mola(m, rigidez, atrito, dt) {
    m.v += ((m.alvo - m.x) * rigidez - m.v * atrito) * dt;
    m.x += m.v * dt;
  }
  function quadro(agora) {
    const dt = Math.min(0.032, (agora - antes) / 1000) / 4;
    antes = agora;
    const praDireita = dir.alvo + esq.alvo > dir.x + esq.x;
    for (let i = 0; i < 4; i++) {
      mola(dir, praDireita ? 260 : 130, praDireita ? 22 : 17, dt);
      mola(esq, praDireita ? 130 : 260, praDireita ? 17 : 22, dt);
    }
    const parado = [esq, dir].every((m) => Math.abs(m.alvo - m.x) < 0.2 && Math.abs(m.v) < 4);
    if (parado) for (const m of [esq, dir]) { m.x = m.alvo; m.v = 0; }
    desenhar();
    rodando = !parado;
    if (rodando) requestAnimationFrame(quadro);
  }
  function mirar() {
    const b = barra.querySelector(".ativo");
    esq.alvo = b.offsetLeft;
    dir.alvo = b.offsetLeft + b.offsetWidth;
    return b;
  }
  // encaixa sem animar (ao abrir e quando a tela muda de tamanho)
  function encaixar() {
    const b = mirar();
    const ultimo = barra.querySelector("li:nth-last-child(2) button");
    largura = Math.max(barra.clientWidth, ultimo.offsetLeft + ultimo.offsetWidth + 20);
    altura = barra.clientHeight;
    item.style.width = `${largura}px`;
    for (const m of [esq, dir]) { m.x = m.alvo; m.v = 0; }
    desenhar();
    return b;
  }
  function escorrer() {
    if (semMovimento.matches) { encaixar(); return; }
    const b = mirar();
    // celular: rola a barra até o filtro escolhido ficar no meio
    barra.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - barra.clientWidth / 2, behavior: "smooth" });
    if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); }
  }
  encaixar();
  document.fonts.ready.then(encaixar);
  aoRedimensionar.push(encaixar);
  return { escorrer };
})();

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
    ? { "galeria__titulo-1": 232 }
    : { "galeria__titulo-1": 690 };
  for (const [classe, alvo] of Object.entries(larguras)) {
    const el = document.querySelector(`.${classe}`);
    el.style.transform = "none";
    const atual = el.getBoundingClientRect().width / escalaSecao();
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
    ? { "contato__titulo-1": ["--sx1", 350], "contato__titulo-2": ["--sx2", 350] }
    : { "contato__titulo-1": ["--sx1", 690], "contato__titulo-2": ["--sx2", 690] };
  for (const [classe, [variavel, alvo]] of Object.entries(larguras)) {
    const el = secao.querySelector(`.${classe}`);
    el.style.transform = "none";
    const atual = el.getBoundingClientRect().width / escalaSecao();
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
const playerEmbed = player.querySelector(".player__embed");

// aceita vimeo.com/123, vimeo.com/123/abc (não listado) e player.vimeo.com/video/123?h=abc
function linkVimeo(link) {
  const m = String(link).match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\da-f]+))?(?:.*[?&]h=([\da-f]+))?/i);
  if (!m) return "";
  const hash = m[2] || m[3];
  return `https://player.vimeo.com/video/${m[1]}?autoplay=1&title=0&byline=0&portrait=0&dnt=1${hash ? `&h=${hash}` : ""}`;
}
let focoAntes = null;

function abrirPlayer(p) {
  focoAntes = document.activeElement;
  player.querySelector(".player__titulo").textContent = p.titulo;
  player.querySelector(".player__desc").textContent = p.descricao;
  const vimeo = p.vimeo ? linkVimeo(p.vimeo) : "";
  const local = !vimeo && p.video;
  playerEmbed.hidden = !vimeo;
  // proporção real do vídeo (deitado, quadrado ou em pé); até chegar, usa 16:9
  playerEmbed.style.removeProperty("--proporcao");
  playerEmbed.classList.remove("em-pe");
  if (vimeo) {
    infoVimeo(p.vimeo).then((info) => {
      if (!info || !info.largura || player.hidden) return;
      playerEmbed.style.setProperty("--proporcao", info.largura / info.altura);
      playerEmbed.classList.toggle("em-pe", info.altura > info.largura);
    });
  }
  playerVideo.hidden = !local;
  playerSemVideo.hidden = !!(vimeo || local);
  if (vimeo) {
    playerEmbed.innerHTML = `<iframe src="${vimeo}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title=""></iframe>`;
    playerEmbed.querySelector("iframe").title = p.titulo;
  } else if (local) {
    playerVideo.src = p.video;
    if (p.capa) playerVideo.poster = p.capa;
  }
  player.hidden = false;
  document.body.style.overflow = "hidden";
  player.querySelector(".player__fechar").focus();
  if (local) playerVideo.play().catch(() => {});
}
function fecharPlayer() {
  if (player.hidden) return;
  playerVideo.pause();
  playerVideo.removeAttribute("src");
  playerVideo.removeAttribute("poster");
  playerVideo.load();
  playerEmbed.innerHTML = ""; // tira o iframe: para o vídeo do Vimeo na hora
  player.hidden = true;
  document.body.style.overflow = "";
  if (focoAntes) focoAntes.focus();
}
player.querySelectorAll("[data-fechar-player]").forEach((el) => el.addEventListener("click", fecharPlayer));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") fecharPlayer();
});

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
  origem: 976, // x original da linha no desenho
  min: 730,    // bloco mais à esquerda começa em 710 → 20px de folga
  max: 1185,   // bloco mais à direita termina em 1205 → 20px de folga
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
  const x = (e.clientX - secaoEsp.getBoundingClientRect().left) / escalaSecao() - (mqCelular.matches ? 0 : sobraSec);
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
      } else if (entrada.intersectionRatio === 0) {
        secao.classList.remove("desenhar");
      }
    }
  },
  { threshold: [0, 0.45] }
);
document.querySelectorAll("[data-anima]").forEach((s) => observador.observe(s));

// ===== Contato: o rostinho reage =====
// Passar o mouse no "Vamos conversar" → pulinho. Clicar no rostinho → pulinho, brilho nos óculos e balão.
(function rostinhoReage() {
  const marca = document.querySelector(".contato__marca");
  const balao = marca.querySelector(".contato__balao");
  const FALAS = ["Bora?", "Chama aí!", "Tô on!"];
  let vez = 0, some;
  const pular = () => {
    if (marca.classList.contains("pulando")) return; // deixa terminar o pulo
    marca.classList.add("pulando");
  };
  marca.addEventListener("animationend", (e) => {
    if (e.animationName === "rosto-pulo") marca.classList.remove("pulando");
  });
  document.querySelector(".contato__botao").addEventListener("mouseenter", pular);
  marca.addEventListener("click", () => {
    pular();
    balao.textContent = FALAS[vez++ % FALAS.length];
    marca.classList.remove("falando");
    void marca.offsetWidth; // reinicia o brilho mesmo clicando várias vezes
    marca.classList.add("falando");
    clearTimeout(some);
    some = setTimeout(() => marca.classList.remove("falando"), 1900);
  });
})();
