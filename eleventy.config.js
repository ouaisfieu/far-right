import { HtmlBasePlugin } from "@11ty/eleventy";
import markdownItAnchor from "markdown-it-anchor";
import markdownIt from "markdown-it";
import biblio from "./src/_data/biblio.js";
import types from "./src/_data/typesSources.json" with { type: "json" };

const parCle = new Map(biblio.map((b) => [b.cle, b]));
const NB = "\u00a0", NNB = "\u202f";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Espaces insécables de la typographie française.
const typo = (t) => t
  .replace(/ ([;?!»%€])/g, `${NB}$1`).replace(/(\S) :(?=\s|$)/gm, `$1${NB}:`).replace(/« /g, `«${NB}`)
  .replace(/(\d) (\d{3})(?!\d)/g, `$1${NNB}$2`).replace(/(\p{L})'(?=\p{L})/gu, "$1’");

const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function notice(b) {
  const t = b.url ? `<a href="${esc(b.url)}" rel="external">${esc(b.titre)}</a>` : esc(b.titre);
  const titre = b.ouvrage ? `<cite>${t}</cite>` : `«${NB}${t}${NB}»`;
  const doi = b.doi ? ` <span class="doi">doi:${esc(b.doi)}</span>` : "";
  const etat = b.lu ? "" : `<span class="non-relue">non relue pour ce site</span>`;
  const note = b.note ? ` <span class="note-source">${typo(esc(b.note))}</span>` : "";
  return `${esc(b.auteur)} (${b.annee}). ${titre}, ${esc(b.dans)}.${doi}${note} <span class="type type-${b.type}">${types[b.type].nom}</span>${etat}`;
}

// [@cle] ou [@cle1;@cle2] devient un appel de note numéroté ; la liste est ajoutée en fin de texte.
function citer(texte, contexte = "") {
  const ordre = [];
  const corps = typo(texte).replace(/\s*\[@([^\]]+)\]/g, (_, liste) => {
    const liens = liste.split(";").map((c) => c.trim().replace(/^@/, "")).map((cle) => {
      if (!parCle.has(cle)) throw new Error(`Source inconnue « ${cle} » (${contexte})`);
      let n = ordre.indexOf(cle);
      if (n < 0) n = ordre.push(cle) - 1;
      return `<a href="#ref-${cle}" class="appel" aria-label="Source ${n + 1}">${n + 1}</a>`;
    });
    return `<sup class="appels" data-pagefind-ignore>${liens.join("")}</sup>`;
  });
  const refs = ordre.length
    ? `<section class="references" aria-labelledby="sources"><h2 id="sources">Sources</h2><ol>${ordre.map((c) => `<li id="ref-${c}">${notice(parCle.get(c))}</li>`).join("")}</ol></section>`
    : "";
  return { corps, refs };
}

export default function (cfg) {
  cfg.addPlugin(HtmlBasePlugin);
  cfg.addPassthroughCopy({ "src/assets": "assets" });
  // Fichier de validation Google Search Console, à servir tel quel.
  cfg.addPassthroughCopy("google904c7912b51bcbda.html");
  cfg.addWatchTarget("src/assets");

  const md = markdownIt({ html: true, typographer: false }).use(markdownItAnchor, { slugify: slug, level: [2, 3] });
  cfg.setLibrary("md", md);
  cfg.addPreprocessor("sources", "md", (data, contenu) => {
    const { corps, refs } = citer(contenu, data.page.inputPath);
    return `${corps}\n\n${refs}\n`;
  });

  // Typographie française sur tout le texte rendu, hors balises, scripts et blocs préformatés.
  cfg.addTransform("typographie", function (html) {
    if (!(this.page.outputPath || "").endsWith(".html")) return html;
    return html.split(/(<(?:script|style|pre)[\s\S]*?<\/(?:script|style|pre)>|<[^>]+>)/).map((x, i) => (i % 2 ? x : typo(x))).join("");
  });

  cfg.addFilter("cite", (t, ctx) => { const { corps, refs } = citer(t, ctx); return md.render(corps) + refs; });
  cfg.addFilter("citeLigne", (t) => md.renderInline(citer(t, "ligne").corps));
  cfg.addFilter("mdLigne", (t) => md.renderInline(typo(t)));
  cfg.addFilter("typo", typo);
  cfg.addFilter("notice", notice);
  cfg.addFilter("slug", slug);
  cfg.addFilter("source", (cle) => { if (!parCle.has(cle)) throw new Error(`Source inconnue ${cle}`); return parCle.get(cle); });
  cfg.addFilter("fr", (n, d = 1) => n === null || n === undefined ? "n.d." : Number(n).toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }));
  cfg.addFilter("palier", (v) => (v === 0 ? 0 : v < 5 ? 1 : v < 10 ? 2 : v < 20 ? 3 : v < 30 ? 4 : 5));
  // « Nom, Prénom, Nom, Prénom et Nom, Prénom » devient « Nom, Prénom and Nom, Prénom » ; les institutions sont protégées.
  cfg.addFilter("bibAuteur", (a) => {
    const m = a.replace(/ et /g, ", ").split(", ");
    if (!a.includes(",") || m.length % 2) return `{${a}}`;
    return m.reduce((l, x, i) => (i % 2 ? l : [...l, `${x}, ${m[i + 1]}`]), []).join(" and ");
  });
  cfg.addFilter("json", (o) => JSON.stringify(o).replace(/</g, "\\u003c"));
  cfg.addFilter("ou", (liste, cle, val) => liste.filter((x) => x[cle] === val));
  cfg.addFilter("triNom", (l) => [...l].sort((a, b) => (a.nom ?? a.auteur).localeCompare(b.nom ?? b.auteur, "fr") || (a.annee ?? 0) - (b.annee ?? 0)));
  cfg.addFilter("dernier", (l) => l.at(-1));
  cfg.addFilter("maximum", (serie) => serie.reduce((m, x) => (x[1] !== null && x[1] >= m[1] ? x : m), [0, -1]));
  cfg.addFilter("toc", (html) => [...html.matchAll(/<h2 id="([^"]+)"[^>]*>(.*?)<\/h2>/gs)].map((m) => ({ id: m[1], titre: m[2].replace(/<[^>]+>/g, "") })));
  cfg.addFilter("minutes", (html) => Math.max(1, Math.round(html.replace(/<section class="references".*$/s, "").replace(/<[^>]+>/g, " ").split(/\s+/).length / 220)));

  // Courbe en « surface d'eau » : aire en escalier ou continue, sans dépendance côté client.
  cfg.addFilter("aire", (serie, max, L = 1000, H = 400) => {
    const pts = serie.filter((x) => x[1] !== null), a0 = pts[0][0], an = pts.at(-1)[0];
    const X = (a) => +(((a - a0) / (an - a0)) * L).toFixed(1), Y = (v) => +(H - (v / max) * H).toFixed(1);
    const ligne = pts.map(([a, v], i) => (i ? `L${X(a)},${Y(v)}` : `M${X(a)},${Y(v)}`)).join("");
    return { ligne, aire: `${ligne}L${L},${H}L0,${H}Z` };
  });
  cfg.addFilter("escalier", (serie, max, L = 640, H = 220) => {
    const a0 = serie[0][0], n = serie.length, X = (i) => +((i / n) * L).toFixed(1), Y = (v) => +(H - (v / max) * H).toFixed(1);
    let d = "", bas = true;
    serie.forEach(([, v], i) => {
      if (v === null) { bas = true; return; }
      d += `${bas ? "M" : "L"}${X(i)},${Y(v)}L${X(i + 1)},${Y(v)}`; bas = false;
    });
    return { ligne: d, aire: `${d}L${L},${H}L0,${H}Z`, a0 };
  });

  cfg.addCollection("chapitres", (api) => api.getFilteredByGlob("src/chapitres/*.md").sort((a, b) => a.data.num - b.data.num));
  return {
    pathPrefix: "/far-right/",
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
  };
}
