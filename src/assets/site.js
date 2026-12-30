const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fr = (n) => n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Menu et thème
const menu = $(".menu"), liens = $("#liens");
menu?.addEventListener("click", () => menu.setAttribute("aria-expanded", liens.classList.toggle("ouvert")));
const theme = $(".theme"), racine = document.documentElement;
const sombre = () => (racine.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
const nommer = () => { theme.textContent = sombre() ? "Thème clair" : "Thème sombre"; };
if (theme) {
  theme.hidden = false; nommer();
  theme.addEventListener("click", () => {
    racine.dataset.theme = sombre() ? "light" : "dark";
    try { localStorage.setItem("theme", racine.dataset.theme); } catch {}
    nommer();
  });
}

// Accueil : une seule année pilote la courbe et la carte
const brut = $("#donnees-serie");
if (brut) {
  const { europe, pays } = JSON.parse(brut.textContent);
  const curseurs = $$("[data-annee]"), flotteur = $("[data-flotteur]"), lecture = $("[data-lecture]"), lire = $("[data-lire]");
  const tuiles = $$("[data-carte] a").map((a) => [a, new Map(pays[a.dataset.code])]);
  const palier = (v) => (v === 0 ? 0 : v < 5 ? 1 : v < 10 ? 2 : v < 20 ? 3 : v < 30 ? 4 : 5);
  const montrer = (annee) => {
    const v = europe.find((x) => x[0] === annee)[1], part = (annee - 1993) / 33;
    curseurs.forEach((c) => { c.value = annee; c.setAttribute("aria-valuetext", `${annee}, ${fr(v)} %`); });
    flotteur.style.left = `${part * 100}%`; flotteur.style.bottom = `${(v / 40) * 100}%`;
    flotteur.classList.toggle("gauche", part < 0.5);
    lecture.innerHTML = `<b>${fr(v)}\u00a0%</b><span>des voix en ${annee}</span>`;
    $$("[data-annee-texte]").forEach((t) => { t.textContent = annee; });
    $$(".repere").forEach((r) => { r.style.visibility = Math.abs(parseFloat(r.style.left) - part * 100) < 22 && annee !== 2026 ? "hidden" : ""; });
    for (const [a, s] of tuiles) { const x = s.get(annee); a.className = `t${palier(x ?? 0)}`; $("b", a).textContent = x == null ? "n.d." : fr(x); }
  };
  let minuterie;
  const stop = () => { clearInterval(minuterie); minuterie = null; lire.textContent = "Rejouer 1993-2026"; };
  curseurs.forEach((c) => c.addEventListener("input", () => { stop(); montrer(+c.value); }));
  lire.hidden = false;
  lire.addEventListener("click", () => {
    if (minuterie) return stop();
    let a = 1993; montrer(a); lire.textContent = "Pause";
    minuterie = setInterval(() => { if (++a > 2026) return stop(); montrer(a); }, calme ? 900 : 260);
  });
}

// Mire de lecture : le niveau monte avec la progression
const regle = $(".mire-regle i"), texte = $(".chapitre .texte");
if (regle && texte) {
  const ancres = $$(".mire a"), titres = ancres.map((a) => document.getElementById(a.hash.slice(1)));
  let attente = false;
  const suivre = () => {
    attente = false;
    const r = texte.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * 0.5 - r.top) / r.height));
    regle.style.setProperty("--niveau", `${p * 100}%`);
    let i = titres.findLastIndex((t) => t && t.getBoundingClientRect().top < innerHeight * 0.35);
    ancres.forEach((a, j) => { a.classList.toggle("ici", j === i); });
  };
  addEventListener("scroll", () => { if (!attente) { attente = true; requestAnimationFrame(suivre); } }, { passive: true });
  suivre();
}

// Notes : la référence s'affiche près de l'appel, sans quitter la phrase
let bulle;
const fermer = () => { bulle?.remove(); bulle = null; };
const ouvrir = (a) => {
  const ref = document.getElementById(a.hash.slice(1));
  if (!ref) return;
  fermer();
  bulle = Object.assign(document.createElement("div"), { className: "infobulle", innerHTML: ref.innerHTML });
  document.body.append(bulle);
  const r = a.getBoundingClientRect(), l = bulle.offsetWidth, h = bulle.offsetHeight;
  bulle.style.left = `${Math.max(16, Math.min(r.left - l / 2, innerWidth - l - 16))}px`;
  bulle.style.top = `${scrollY + (r.bottom + h + 12 > innerHeight ? r.top - h - 8 : r.bottom + 8)}px`;
  bulle.addEventListener("mouseleave", fermer);
};
let delai;
$$(".appel").forEach((a) => {
  if (matchMedia("(hover: hover)").matches) {
    a.addEventListener("mouseenter", () => { clearTimeout(delai); delai = setTimeout(() => ouvrir(a), 120); });
    a.addEventListener("mouseleave", () => { clearTimeout(delai); setTimeout(() => { if (bulle && !bulle.matches(":hover")) fermer(); }, 220); });
  } else a.addEventListener("click", (e) => { e.preventDefault(); ouvrir(a); });
  a.addEventListener("focus", () => { if (a.matches(":focus-visible")) ouvrir(a); });
  a.addEventListener("blur", fermer);
});
addEventListener("keydown", (e) => { if (e.key === "Escape") fermer(); });
addEventListener("click", (e) => { if (bulle && !e.target.closest(".infobulle,.appel")) fermer(); });

// Graphiques des fiches
$$("[data-graphe]").forEach((f) => {
  const serie = JSON.parse(f.dataset.graphe), cadre = $(".graphe-cadre", f), b = $(".bulle", f), c = $(".curseur", f);
  cadre.addEventListener("pointermove", (e) => {
    const r = cadre.getBoundingClientRect(), i = Math.min(serie.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * serie.length)));
    const x = ((i + 0.5) / serie.length) * r.width, [an, v] = serie[i];
    b.hidden = c.hidden = false; b.textContent = `${an} : ${v === null ? "n.d." : `${fr(v)} %`}`;
    c.style.left = `${x}px`; b.style.left = `${x > r.width / 2 ? x - b.offsetWidth - 8 : x + 8}px`;
  });
  cadre.addEventListener("pointerleave", () => { b.hidden = c.hidden = true; });
});

// Filtres de l'atlas et de la chronologie
const filtres = $("[data-filtres]");
if (filtres) {
  filtres.hidden = false;
  const rangs = $$(".table-pays tbody tr");
  const filtrer = () => {
    let n = 0;
    for (const r of rangs) {
      r.hidden = !$$("[data-filtre]", filtres).every((c) => { const v = c.type === "checkbox" ? (c.checked ? c.value : "") : c.value; return !v || r.dataset[c.dataset.filtre] === v; });
      n += !r.hidden;
    }
    $("[data-compte]").textContent = `${n} fiche${n > 1 ? "s" : ""}`;
  };
  filtres.addEventListener("change", filtrer); filtrer();
}
const fc = $("[data-filtres-chrono]");
if (fc) {
  fc.hidden = false;
  fc.addEventListener("change", () => { const ok = new Set($$("input:checked", fc).map((i) => i.value)); $$(".chrono li").forEach((l) => { l.hidden = !ok.has(l.dataset.s); }); });
}

// Copier la référence
$$("[data-copier]").forEach((b) => {
  if (!navigator.clipboard) return;
  b.hidden = false;
  b.addEventListener("click", async () => { await navigator.clipboard.writeText(document.getElementById(b.dataset.copier).textContent.trim()); b.textContent = "Référence copiée"; });
});

// Recherche (index Pagefind, produit à la construction)
const rech = $("[data-recherche]");
if (rech) {
  const champ = $("input", rech), etat = $("[data-etat]"), liste = $("[data-resultats]");
  let moteur, tour = 0;
  const chercher = async () => {
    const q = champ.value.trim(), moi = ++tour;
    if (!q) { liste.replaceChildren(); etat.textContent = ""; return; }
    try { moteur ??= await import(rech.dataset.recherche); } catch { etat.textContent = "L'index de recherche n'est pas disponible. Passez par le sommaire ou l'atlas."; return; }
    const { results } = await moteur.search(q);
    const pages = await Promise.all(results.slice(0, 20).map((r) => r.data()));
    if (moi !== tour) return;
    etat.textContent = results.length ? `${results.length} page${results.length > 1 ? "s" : ""}` : "Aucun résultat. Essayez un nom de pays, un sigle ou un mot plus court.";
    liste.replaceChildren(...pages.map((p) => { const li = document.createElement("li"), a = document.createElement("a"), t = document.createElement("p"); a.href = p.url; a.textContent = p.meta.title; t.innerHTML = p.excerpt; li.append(a, t); return li; }));
  };
  rech.addEventListener("submit", (e) => { e.preventDefault(); chercher(); });
  champ.addEventListener("input", chercher);
  const q = new URLSearchParams(location.search).get("q"); if (q) { champ.value = q; chercher(); }
}
