// Idioma de la interfaz (es | en). Se carga antes que el resto de los scripts.
// - Prioridad: ?lang=xx en la URL > localStorage > idioma por defecto de la página.
// - Textos estáticos: los elementos con data-en="…" cambian su innerHTML;
//   data-en-placeholder y data-en-title hacen lo mismo con esos atributos.
// - Textos generados por JS: window.t('español', 'english').
// Cambiar de idioma recarga la página con ?lang=, así el JS vuelve a construir
// todo en el idioma correcto y el enlace en inglés se puede compartir.
(function () {
  'use strict';
  const VALIDOS = ['es', 'en'];
  // Idioma por defecto de la página: <html data-lang-default="en"> (antartica.html).
  let lang = VALIDOS.includes(document.documentElement.dataset.langDefault) ? document.documentElement.dataset.langDefault : 'es';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    const guardado = localStorage.getItem('lang:' + location.pathname);
    if (VALIDOS.includes(q)) lang = q;
    else if (VALIDOS.includes(guardado)) lang = guardado;
  } catch (e) { /* localStorage bloqueado: queda 'es' */ }

  window.LANG = lang;
  window.t = (es, en) => (lang === 'en' && en != null ? en : es);
  document.documentElement.lang = lang;

  function aplicar() {
    if (lang === 'en') {
      document.querySelectorAll('[data-en]').forEach(n => { n.innerHTML = n.dataset.en; });
      document.querySelectorAll('[data-en-placeholder]').forEach(n => { n.placeholder = n.dataset.enPlaceholder; });
      document.querySelectorAll('[data-en-title]').forEach(n => { n.title = n.dataset.enTitle; });
      const tt = document.querySelector('title[data-en]');
      if (tt) document.title = tt.dataset.en;
    }
    document.querySelectorAll('.lang-switch button').forEach(b => {
      b.classList.toggle('active', b.dataset.lang === lang);
      b.addEventListener('click', () => {
        if (b.dataset.lang === lang) return;
        try { localStorage.setItem('lang:' + location.pathname, b.dataset.lang); } catch (e) {}
        const u = new URL(location.href);
        u.searchParams.set('lang', b.dataset.lang);
        location.href = u.toString();
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplicar);
  else aplicar();
})();
