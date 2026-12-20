/* eslint-disable no-undef -- se pega en la consola del navegador, no se ejecuta en la app. */
// Auditoría de la costura decorativa: revisa cada trazo visible contra el texto con 16 px de margen.
// Pega este archivo completo en la consola del navegador en Acceso (#/acceso) e Introducción (#/).
// No se carga en producción. Revisa cada trazo visible de `.costura` contra el texto en pantalla.
(function auditarCostura(selector = ".costura", margen = 16) {
  const svgs = [...document.querySelectorAll(selector)].filter((svg) => svg.getClientRects().length > 0);
  if (svgs.length === 0) return console.warn("No encontré", selector);

  const textos = [...document.querySelectorAll("h1,h2,h3,h4,p,label,a,summary,.logo")]
    .filter((el) => el.getClientRects().length > 0)
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && r.height > 0);

  const choques = [];
  for (const svg of svgs) {
    svg.querySelectorAll("path, line, circle, polyline").forEach((forma) => {
      if (typeof forma.getTotalLength !== "function") return;
      const m = forma.getScreenCTM();
      if (!m) return;
      const largo = forma.getTotalLength();
      for (let d = 0; d <= largo; d += 6) {
        const p = forma.getPointAtLength(d);
        const x = m.a * p.x + m.c * p.y + m.e;
        const y = m.b * p.x + m.d * p.y + m.f;
        const golpe = textos.find(
          ({ el, r }) =>
            !svg.contains(el) &&
            x > r.left - margen &&
            x < r.right + margen &&
            y > r.top - margen &&
            y < r.bottom + margen,
        );
        if (golpe) {
          choques.push({
            svg: svg.getAttribute("class"),
            texto: golpe.el.textContent.trim().slice(0, 40),
            x: Math.round(x),
            y: Math.round(y),
          });
          break;
        }
      }
    });
  }
  console.table(choques);
  console.log(choques.length ? `${choques.length} choque(s) con texto` : "Sin choques con texto");
  return choques;
})();
