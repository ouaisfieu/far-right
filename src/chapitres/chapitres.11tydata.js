export default {
  layout: "chapitre.njk",
  tags: "chapitre",
  eleventyComputed: { titreComplet: (d) => `${d.titre} : ${d.sujet}` },
};
