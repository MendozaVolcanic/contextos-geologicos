// Visor de imágenes a pantalla completa (fotos de las fichas y figuras del paper).
// Se cierra con la cruz, con Esc o haciendo clic fuera de la imagen, y vuelve a la
// página tal como estaba. Con varias imágenes se navega con las flechas.
//
// Uso: window.abrirLightbox([{ src, caption }], indiceInicial)
//      o marcar enlaces con data-lightbox="grupo" (y data-caption opcional).
(function () {
  'use strict';
  const t = window.t || (es => es);
  let lista = [], i = 0, caja = null, previoFoco = null;

  function crear() {
    caja = document.createElement('div');
    caja.className = 'lb';
    caja.hidden = true;
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    caja.innerHTML = `
      <button class="lb-cerrar" type="button" aria-label="${t('Cerrar', 'Close')}" title="${t('Cerrar (Esc)', 'Close (Esc)')}">×</button>
      <button class="lb-nav lb-prev" type="button" aria-label="${t('Anterior', 'Previous')}">‹</button>
      <figure class="lb-fig"><img class="lb-img" alt="" /><figcaption class="lb-cap"></figcaption></figure>
      <button class="lb-nav lb-next" type="button" aria-label="${t('Siguiente', 'Next')}">›</button>
      <div class="lb-cont"></div>`;
    document.body.append(caja);
    caja.querySelector('.lb-cerrar').addEventListener('click', cerrar);
    caja.querySelector('.lb-prev').addEventListener('click', e => { e.stopPropagation(); mover(-1); });
    caja.querySelector('.lb-next').addEventListener('click', e => { e.stopPropagation(); mover(1); });
    // clic en el fondo (fuera de la imagen y de los botones) cierra
    caja.addEventListener('click', e => { if (e.target === caja || e.target.classList.contains('lb-fig')) cerrar(); });
    document.addEventListener('keydown', e => {
      if (caja.hidden) return;
      if (e.key === 'Escape') cerrar();
      else if (e.key === 'ArrowLeft') mover(-1);
      else if (e.key === 'ArrowRight') mover(1);
    });
  }

  function mostrar() {
    const it = lista[i];
    caja.querySelector('.lb-img').src = it.src;
    caja.querySelector('.lb-img').alt = it.caption || '';
    caja.querySelector('.lb-cap').textContent = it.caption || '';
    const varias = lista.length > 1;
    caja.querySelectorAll('.lb-nav').forEach(b => { b.hidden = !varias; });
    caja.querySelector('.lb-cont').textContent = varias ? `${i + 1} / ${lista.length}` : '';
  }

  function mover(d) {
    if (lista.length < 2) return;
    i = (i + d + lista.length) % lista.length;
    mostrar();
  }

  function cerrar() {
    caja.hidden = true;
    document.body.classList.remove('lb-abierto');
    caja.querySelector('.lb-img').removeAttribute('src');
    if (previoFoco) previoFoco.focus();
  }

  window.abrirLightbox = function (items, inicio = 0) {
    if (!items || !items.length) return;
    if (!caja) crear();
    lista = items; i = inicio;
    previoFoco = document.activeElement;
    mostrar();
    caja.hidden = false;
    document.body.classList.add('lb-abierto');
    caja.querySelector('.lb-cerrar').focus();
  };

  // Enlaces marcados con data-lightbox: se abren aquí en vez de en otra pestaña.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-lightbox]');
    if (!a) return;
    e.preventDefault();
    const grupo = [...document.querySelectorAll(`a[data-lightbox="${a.dataset.lightbox}"]`)];
    window.abrirLightbox(grupo.map(x => ({ src: x.href, caption: x.dataset.caption || x.textContent.trim() })),
      grupo.indexOf(a));
  });
})();
