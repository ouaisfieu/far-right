# Marégraphe

Atlas critique de l'extrême droite dans le monde : 14 chapitres, 50 fiches pays, une série statistique de 1993 à 2026, une chronologie, un glossaire et un registre public des vérifications. État des connaissances au 30 décembre 2026.

Site statique construit avec [Eleventy](https://www.11ty.dev/), sans base de données ni traceur. La recherche est produite par [Pagefind](https://pagefind.app/). Le contenu reste lisible sans JavaScript.

## Travailler sur le site

```sh
npm ci
npm run dev      # serveur local (la recherche demande un npm run build préalable)
npm run build    # construit _site/
npm run check    # liens, ancres et identifiants du site construit
```

| Pour modifier | Ouvrir |
|---|---|
| Un chapitre | `src/chapitres/*.md` |
| Une fiche pays | `src/_data/pays.js` |
| Une source | `src/_data/biblio.js` |
| Le registre, la chronologie, le glossaire | `src/_data/*.json` |
| Le nom et la description du site | `src/_data/site.json` |

Une source s'appelle dans le texte par sa clé : `[@krause2023]`, ou `[@cle1;@cle2]`. La numérotation et la liste de fin de page sont automatiques. Une clé inconnue fait échouer la construction.

## Mettre à jour la série statistique

```sh
npm run import:populist
```

La commande retélécharge les fichiers publics de [The PopuList](https://popu-list.org/) et régénère `src/_data/populist.json`. Relisez les textes qui citent des valeurs : ils ne se mettent pas à jour seuls.

## Publication

Chaque envoi sur `main` construit et publie le site par GitHub Actions. À régler une seule fois : **Settings → Pages → Source : GitHub Actions**.

`google904c7912b51bcbda.html` est le fichier de validation Google Search Console. Il est recopié tel quel à la racine du site.

## Droits

Données électorales agrégées : © The PopuList (Rooduijn et al.), reproduites avec attribution ; la base ne publie pas de licence explicite. Polices Archivo et Spectral : SIL Open Font License, textes joints dans `src/assets/fonts/`.
