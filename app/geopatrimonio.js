// Pestaña "Geopatrimonio antártico": inventario de geositios del EG-GEOCON (SCAR)
// sobre los 9 Geological Frameworks. Script clásico (no módulo) que expone
// window.initGeopatrimonio(); app.js lo llama al abrir la pestaña.
(function () {
  'use strict';

  // Los 9 Geological Frameworks del EG-GEOCON. Nombres oficiales en inglés,
  // resumen en español. Colores alineados con antartica_frameworks.geojson.
  const FRAMEWORKS = [
    { n: 1, en: 'Archean cratons', es: 'Cratones arqueanos', color: '#9e9e9e',
      resumen: 'Las rocas más antiguas del continente: núcleos continentales de más de 2.500 Ma y la vida temprana.' },
    { n: 2, en: 'Proterozoic orogens and Neoproterozoic–early Palaeozoic rifted margins', es: 'Orógenos proterozoicos y márgenes de rift', color: '#8d6e63',
      resumen: 'Formación y ruptura de Rodinia; cinturones orogénicos proterozoicos.' },
    { n: 3, en: 'Gondwana amalgamation and breakup', es: 'Ensamble y ruptura de Gondwana', color: '#7e57c2',
      resumen: 'Orogenia Ross, suturas Pan-Africanas, Beacon Supergroup y la gran provincia ígnea Ferrar.' },
    { n: 4, en: "Geological history of Antarctica's active margin and West Antarctic rift system", es: 'Margen activo y rift antártico occidental', color: '#ef6c00',
      resumen: 'Subducción y arcos magmáticos de la Península Antártica, arco de Scotia, Bransfield y volcanismo del rift.' },
    { n: 5, en: 'The Cretaceous–Palaeogene (K-Pg) transition', es: 'Transición Cretácico-Paleógeno (K-Pg)', color: '#c62828',
      resumen: 'Registros paleontológicos y geoquímicos de la extinción masiva del fin del Cretácico.' },
    { n: 6, en: 'Cenozoic glacial history', es: 'Historia glacial cenozoica', color: '#3498db',
      resumen: 'Nacimiento y fluctuaciones del manto de hielo, nivel del mar y hielo antiguo.' },
    { n: 7, en: 'Meteorites and evidence of impacts', es: 'Meteoritos y evidencias de impacto', color: '#f1c40f',
      resumen: 'Campos de hielo azul que concentran meteoritos; la Antártica aporta la mayoría de los recuperados en el mundo.' },
    { n: 8, en: 'Subglacial water bodies, deposits and morphological features', es: 'Agua, depósitos y formas subglaciales', color: '#26a69a',
      resumen: 'Lagos subglaciales, sedimentos y relieve bajo el hielo.' },
    { n: 9, en: 'Geological features or materials which cannot be included in other frameworks', es: 'Otros rasgos geológicos', color: '#78909c',
      resumen: 'Minerales, rocas, fósiles, suelos o estructuras que no encajan en los otros ocho.' },
  ];
  const FW = Object.fromEntries(FRAMEWORKS.map(f => [f.n, f]));

  const ESTATUS = {
    aprobado: { label: 'Aprobado', color: '#5fb878' },
    nominado: { label: 'Nominado 2026–2028', color: '#e0a83a' },
    potencial: { label: 'Candidato propio', color: '#9b59b6' },
    aspa: { label: 'ASPA (Tratado Antártico)', color: '#e74c3c' },
  };

  const S = {
    map: null,
    oficiales: [],      // features aprobado + nominado
    potenciales: [],    // potencial del catálogo + candidatos bibliométricos
    aspas: [],
    filtroEstatus: new Set(['aprobado', 'nominado']),
    filtroFw: new Set(),          // vacío = todos
    soloIugs: false,
    layerOficiales: null,
    layerPotenciales: null,
    layerAspas: null,
    layerCosta: null,
    markers: new Map(),           // codigo → marker
    seleccion: null,
  };

  const $ = id => document.getElementById(id);
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // Mismo CRS polar que app.js (EPSG:3031, resoluciones ADD).
  function crs() {
    const B = 12367396.2185;
    return new L.Proj.CRS('EPSG:3031',
      '+proj=stere +lat_0=-90 +lat_ts=-71 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',
      { origin: [-B, B], resolutions: [67733.46880027094, 33866.73440013547, 16933.367200067736,
        8466.683600033868, 4233.341800016934, 2116.670900008467, 1058.3354500042335,
        529.1677250021168, 264.5838625010584] });
  }

  async function cargarDatos() {
    const [cat, prop] = await Promise.all([
      fetch('data/antartica_geositios.geojson').then(r => r.json()),
      fetch('data/antartica_geositios_propuestos.geojson').then(r => r.json()).catch(() => ({ features: [] })),
    ]);
    for (const f of cat.features) {
      const e = f.properties.estatus;
      if (e === 'aprobado' || e === 'nominado') S.oficiales.push(f);
      else if (e === 'aspa') S.aspas.push(f);
      else S.potenciales.push(f);
    }
    for (const f of prop.features) S.potenciales.push(f);
  }

  // ---------- Mapa ----------
  function iniciarMapa() {
    S.map = L.map('geopat-map', { crs: crs(), center: [-90, 0], zoom: 2, minZoom: 1, maxZoom: 7 });
    L.tileLayer.wms('https://gibs.earthdata.nasa.gov/wms/epsg3031/best/wms.cgi', {
      layers: 'BlueMarble_ShadedRelief_Bathymetry', format: 'image/jpeg', transparent: false,
      attribution: 'NASA GIBS / Blue Marble · Geositios: SCAR EG-GEOCON',
    }).addTo(S.map);
    fetch('data/add_coastline_rock_coastline.geojson').then(r => r.json()).then(d => {
      S.layerCosta = L.geoJSON(d, { style: { color: '#cfd8dc', weight: 0.7, opacity: 0.6 }, interactive: false }).addTo(S.map);
      S.layerCosta.bringToBack();
    }).catch(() => {});
  }

  function marcadorOficial(f, latlng) {
    const p = f.properties;
    const fw = FW[p.framework_n];
    const aprobado = p.estatus === 'aprobado';
    const m = L.circleMarker(latlng, {
      radius: aprobado ? 8 : 7,
      color: p.iugs_third_100 ? '#f1c40f' : (aprobado ? '#ffffff' : '#e0a83a'),
      weight: p.iugs_third_100 ? 3 : 2,
      dashArray: aprobado ? null : '3 2',
      fillColor: fw ? fw.color : '#888',
      fillOpacity: aprobado ? 0.95 : 0.6,
    });
    m.bindTooltip(p.nombre, { direction: 'top', offset: [0, -6] });
    m.on('click', () => mostrarDetalle(f));
    return m;
  }

  function filtrar(f) {
    const p = f.properties;
    if (!S.filtroEstatus.has(p.estatus)) return false;
    if (S.filtroFw.size && !S.filtroFw.has(p.framework_n)) return false;
    if (S.soloIugs && !p.iugs_third_100) return false;
    return true;
  }

  function renderOficiales() {
    if (S.layerOficiales) S.map.removeLayer(S.layerOficiales);
    S.markers.clear();
    const visibles = S.oficiales.filter(filtrar);
    S.layerOficiales = L.geoJSON({ type: 'FeatureCollection', features: visibles }, {
      pointToLayer: (f, ll) => {
        const m = marcadorOficial(f, ll);
        S.markers.set(f.properties.codigo, m);
        return m;
      },
    }).addTo(S.map);
    renderLista(visibles);
    renderFrameworks();
  }

  function renderPotenciales(show) {
    if (S.layerPotenciales) { S.map.removeLayer(S.layerPotenciales); S.layerPotenciales = null; }
    if (!show) return;
    S.layerPotenciales = L.geoJSON({ type: 'FeatureCollection', features: S.potenciales }, {
      pointToLayer: (f, ll) => L.circleMarker(ll, {
        radius: 4, color: '#9b59b6', weight: 1.5, fillColor: '#9b59b6', fillOpacity: 0.25,
      }).bindTooltip(f.properties.nombre + ' · candidato', { direction: 'top' })
        .on('click', () => mostrarDetalle(f)),
    }).addTo(S.map);
    if (S.layerOficiales) S.layerOficiales.bringToFront();
  }

  function renderAspas(show) {
    if (S.layerAspas) { S.map.removeLayer(S.layerAspas); S.layerAspas = null; }
    if (!show) return;
    S.layerAspas = L.geoJSON({ type: 'FeatureCollection', features: S.aspas }, {
      pointToLayer: (f, ll) => L.circleMarker(ll, {
        radius: 3.5, color: '#e74c3c', weight: 1, fillColor: '#e74c3c', fillOpacity: 0.5,
      }).bindTooltip(f.properties.codigo + ' · ' + f.properties.nombre, { direction: 'top' })
        .on('click', () => mostrarDetalle(f)),
    }).addTo(S.map);
    if (S.layerOficiales) S.layerOficiales.bringToFront();
  }

  // ---------- Panel lateral ----------
  function renderResumen() {
    const n = e => S.oficiales.filter(f => f.properties.estatus === e).length;
    const iugs = S.oficiales.filter(f => f.properties.iugs_third_100).length;
    const espera = S.oficiales.filter(f => f.properties.en_espera).length;
    const box = $('geopat-cifras');
    box.replaceChildren();
    for (const [v, t] of [[n('aprobado'), 'aprobados'], [iugs, 'IUGS Third 100'], [n('nominado'), 'nominados'], [9, 'frameworks']]) {
      const c = el('div', 'gp-cifra');
      c.append(el('strong', null, String(v)), el('span', null, t));
      box.append(c);
    }
    $('geopat-nota-espera').textContent = espera
      ? `${espera} de los nominados está en espera: SCAR pidió justificación geológica adicional.`
      : '';
    $('geopat-n-pot').textContent = S.potenciales.length;
    $('geopat-n-aspa').textContent = S.aspas.length;
  }

  function renderFrameworks() {
    const ul = $('geopat-fw');
    ul.replaceChildren();
    for (const fw of FRAMEWORKS) {
      const total = S.oficiales.filter(f => f.properties.framework_n === fw.n).length;
      const li = el('li', 'gp-fw' + (S.filtroFw.has(fw.n) ? ' active' : '') + (total ? '' : ' vacio'));
      const sw = el('span', 'swatch'); sw.style.background = fw.color;
      const txt = el('div', 'gp-fw-txt');
      txt.append(el('div', 'gp-fw-nom', `GF${fw.n} · ${fw.es}`), el('div', 'gp-fw-en', fw.en));
      li.append(sw, txt, el('span', 'gp-fw-n', total ? String(total) : '—'));
      li.title = fw.resumen;
      li.addEventListener('click', () => {
        if (S.filtroFw.has(fw.n)) S.filtroFw.delete(fw.n); else S.filtroFw.add(fw.n);
        renderOficiales();
      });
      ul.append(li);
    }
    $('geopat-fw-reset').style.visibility = S.filtroFw.size ? 'visible' : 'hidden';
  }

  function renderLista(visibles) {
    const ul = $('geopat-lista');
    ul.replaceChildren();
    $('geopat-n-visibles').textContent = visibles.length;
    const orden = [...visibles].sort((a, b) =>
      (a.properties.estatus === 'aprobado' ? 0 : 1) - (b.properties.estatus === 'aprobado' ? 0 : 1) ||
      a.properties.framework_n - b.properties.framework_n);
    for (const f of orden) {
      const p = f.properties;
      const li = el('li', 'gp-item' + (S.seleccion === p.codigo ? ' active' : ''));
      const sw = el('span', 'swatch'); sw.style.background = (FW[p.framework_n] || {}).color || '#888';
      const txt = el('div');
      txt.append(el('div', 'gp-item-nom', p.nombre));
      const meta = el('div', 'gp-item-meta', `GF${p.framework_n} · ${ESTATUS[p.estatus].label}`);
      if (p.iugs_third_100) meta.append(el('span', 'gp-tag iugs', 'IUGS'));
      if (p.en_espera) meta.append(el('span', 'gp-tag espera', 'en espera'));
      txt.append(meta);
      li.append(sw, txt);
      li.addEventListener('click', () => {
        mostrarDetalle(f);
        S.map.flyTo([f.geometry.coordinates[1], f.geometry.coordinates[0]], 4, { duration: 0.8 });
      });
      ul.append(li);
    }
  }

  // ---------- Ficha ----------
  function mostrarDetalle(f) {
    const p = f.properties;
    S.seleccion = p.codigo;
    const panel = $('geopat-detalle');
    panel.classList.remove('hidden');
    $('tab-geopat').classList.add('with-detail');
    setTimeout(() => S.map.invalidateSize(), 50);

    $('gpd-nombre').textContent = p.nombre || p.name || 'Sin nombre';
    const badges = $('gpd-badges');
    badges.replaceChildren();
    const est = ESTATUS[p.estatus] || ESTATUS.potencial;
    const b1 = el('span', null, est.label); b1.style.background = est.color; b1.style.color = '#111';
    badges.append(b1, el('span', null, p.codigo || ''));
    if (p.iugs_third_100) { const b = el('span', null, 'IUGS Third 100'); b.style.background = '#f1c40f'; b.style.color = '#111'; badges.append(b); }
    if (p.en_espera) badges.append(el('span', null, 'En espera'));

    const fw = FW[p.framework_n];
    $('gpd-fw').textContent = fw ? `GF${fw.n} — ${fw.en}` : (p.framework || 'Sin asignar');
    $('gpd-fw-es').textContent = fw ? fw.resumen : (p.framework_source ? `Asignación: ${p.framework_source}` : '');
    $('gpd-desc').textContent = p.descripcion || p.interes || '—';
    const [lon, lat] = f.geometry.coordinates;
    $('gpd-coord').textContent = `${Math.abs(lat).toFixed(3)}° S, ${Math.abs(lon).toFixed(3)}° ${lon < 0 ? 'O' : 'E'}`;
    $('gpd-origen').textContent = [p.origen_coordenada, p.nota_ubicacion].filter(Boolean).join('. ') || '—';
    $('gpd-fuente').textContent = p.fuente || '—';
    $('gpd-aviso').textContent = p.estatus === 'potencial'
      ? 'Candidato propio del inventario, no evaluado por SCAR. Su framework usa la numeración antigua del proyecto y puede no coincidir con los GF oficiales.'
      : p.estatus === 'aspa' ? 'Área Antártica Especialmente Protegida: figura de protección del Tratado Antártico, no un geositio.' : '';
    renderLista(S.oficiales.filter(filtrar));
  }

  function cerrarDetalle() {
    S.seleccion = null;
    $('geopat-detalle').classList.add('hidden');
    $('tab-geopat').classList.remove('with-detail');
    setTimeout(() => S.map.invalidateSize(), 50);
    renderLista(S.oficiales.filter(filtrar));
  }

  function conectarControles() {
    document.querySelectorAll('#geopat-estatus input').forEach(chk => {
      chk.addEventListener('change', () => {
        if (chk.checked) S.filtroEstatus.add(chk.value); else S.filtroEstatus.delete(chk.value);
        renderOficiales();
      });
    });
    $('geopat-iugs').addEventListener('change', e => { S.soloIugs = e.target.checked; renderOficiales(); });
    $('geopat-pot').addEventListener('change', e => renderPotenciales(e.target.checked));
    $('geopat-aspa').addEventListener('change', e => renderAspas(e.target.checked));
    $('geopat-fw-reset').addEventListener('click', () => { S.filtroFw.clear(); renderOficiales(); });
    document.querySelector('#geopat-detalle .close').addEventListener('click', cerrarDetalle);
    $('geopat-vista').addEventListener('click', () => S.map.flyTo([-90, 0], 2, { duration: 0.8 }));
  }

  let iniciado = false;
  window.initGeopatrimonio = async function () {
    if (iniciado) { setTimeout(() => S.map && S.map.invalidateSize(), 50); return; }
    iniciado = true;
    iniciarMapa();
    conectarControles();
    try {
      await cargarDatos();
      renderResumen();
      renderOficiales();
    } catch (e) {
      console.error('[geopatrimonio]', e);
      $('geopat-lista').replaceChildren(el('li', 'muted', 'No se pudo cargar antartica_geositios.geojson.'));
    }
  };
})();
