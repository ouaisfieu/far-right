// Contrôle du site construit : liens internes, ancres, identifiants en double, syntaxe de source oubliée.
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";

const RACINE = resolve("_site"), PREFIXE = "/far-right/";
const fichiers = (await readdir(RACINE, { recursive: true })).filter((f) => f.endsWith(".html") && !f.startsWith("pagefind"));
const pages = new Map();
for (const f of fichiers) pages.set(f, await readFile(join(RACINE, f), "utf8"));
const ids = new Map([...pages].map(([f, h]) => [f, [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])]));
const erreurs = [];
let liens = 0;
for (const [f, h] of pages) {
  if (f.startsWith("google")) continue;
  const vus = new Set();
  for (const i of ids.get(f)) vus.has(i) ? erreurs.push(`${f} : id en double « ${i} »`) : vus.add(i);
  if (/\[@|\{\{|\{%/.test(h.replace(/<pre[\s\S]*?<\/pre>/g, ""))) erreurs.push(`${f} : balisage non traité`);
  if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) erreurs.push(`${f} : il faut exactement un h1`);
  for (const [, brut] of h.matchAll(/(?:href|src)="([^"]*)"/g)) {
    const u = brut.replace(/&amp;/g, "&");
    if (/^(https?:|mailto:|data:)/.test(u)) continue;
    liens++;
    const [chemin, ancre] = u.split("#");
    let cible = f;
    if (chemin) {
      if (chemin.startsWith("/") && !chemin.startsWith(PREFIXE)) { erreurs.push(`${f} : lien hors préfixe ${u}`); continue; }
      cible = chemin.startsWith("/") ? chemin.slice(PREFIXE.length) : join(dirname(f), chemin);
      if (cible === "" || cible.endsWith("/")) cible += "index.html";
      if (!existsSync(join(RACINE, decodeURI(cible)))) { erreurs.push(`${f} : lien mort ${u}`); continue; }
    }
    if (ancre && !ids.get(cible)?.includes(decodeURIComponent(ancre))) erreurs.push(`${f} : ancre absente ${u}`);
  }
}
if (erreurs.length) { console.error(erreurs.join("\n")); process.exit(1); }
console.log(`${pages.size} pages, ${liens} liens internes, aucune erreur.`);
