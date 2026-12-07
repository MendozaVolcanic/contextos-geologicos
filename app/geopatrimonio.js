// Pestaña "Geopatrimonio antártico": inventario de geositios del EG-GEOCON (SCAR)
// sobre los 9 Geological Frameworks. Script clásico (no módulo) que expone
// window.initGeopatrimonio(); app.js lo llama al abrir la pestaña.
// Bilingüe: usa window.t(es, en) y window.LANG de i18n.js.
(function () {
  'use strict';

  const t = window.t || (es => es);
  const EN = window.LANG === 'en';

  // Los 9 Geological Frameworks del EG-GEOCON. Nombre oficial en inglés,
  // nombre corto y resumen en ambos idiomas. Colores alineados con antartica_frameworks.geojson.
  const FRAMEWORKS = [
    { n: 1, en: 'Archean cratons', es: 'Cratones arqueanos', color: '#9e9e9e',
      resumen: 'Las rocas más antiguas del continente: núcleos continentales de más de 2.500 Ma y la vida temprana.',
      summary: 'The oldest rocks on the continent: continental nuclei older than 2,500 Ma, and early life.' },
    { n: 2, en: 'Proterozoic orogens and Neoproterozoic–early Palaeozoic rifted margins', es: 'Orógenos proterozoicos y márgenes de rift', color: '#8d6e63',
      resumen: 'Formación y ruptura de Rodinia; cinturones orogénicos proterozoicos.',
      summary: 'Assembly and breakup of Rodinia; Proterozoic orogenic belts.' },
    { n: 3, en: 'Gondwana amalgamation and breakup', es: 'Ensamble y ruptura de Gondwana', color: '#7e57c2',
      resumen: 'Orogenia Ross, suturas Pan-Africanas, Beacon Supergroup y la gran provincia ígnea Ferrar.',
      summary: 'Ross Orogeny, Pan-African sutures, Beacon Supergroup and the Ferrar large igneous province.' },
    { n: 4, en: "Geological history of Antarctica's active margin and West Antarctic rift system", es: 'Margen activo y rift antártico occidental', color: '#ef6c00',
      resumen: 'Subducción y arcos magmáticos de la Península Antártica, arco de Scotia, Bransfield y volcanismo del rift.',
      summary: 'Subduction and magmatic arcs of the Antarctic Peninsula, Scotia Arc, Bransfield and rift volcanism.' },
    { n: 5, en: 'The Cretaceous–Palaeogene (K-Pg) transition', es: 'Transición Cretácico-Paleógeno (K-Pg)', color: '#c62828',
      resumen: 'Registros paleontológicos y geoquímicos de la extinción masiva del fin del Cretácico.',
      summary: 'Palaeontological and geochemical records of the end-Cretaceous mass extinction.' },
    { n: 6, en: 'Cenozoic glacial history', es: 'Historia glacial cenozoica', color: '#3498db',
      resumen: 'Nacimiento y fluctuaciones del manto de hielo, nivel del mar y hielo antiguo.',
      summary: 'Birth and fluctuations of the ice sheet, sea level and ancient ice.' },
    { n: 7, en: 'Meteorites and evidence of impacts', es: 'Meteoritos y evidencias de impacto', color: '#f1c40f',
      resumen: 'Campos de hielo azul que concentran meteoritos; la Antártica aporta la mayoría de los recuperados en el mundo.',
      summary: 'Blue-ice fields that concentrate meteorites; Antarctica yields most of the meteorites recovered worldwide.' },
    { n: 8, en: 'Subglacial water bodies, deposits and morphological features', es: 'Agua, depósitos y formas subglaciales', color: '#26a69a',
      resumen: 'Lagos subglaciales, sedimentos y relieve bajo el hielo.',
      summary: 'Subglacial lakes, sediments and landforms beneath the ice.' },
    { n: 9, en: 'Geological features or materials which cannot be included in other frameworks', es: 'Otros rasgos geológicos', color: '#78909c',
      resumen: 'Minerales, rocas, fósiles, suelos o estructuras que no encajan en los otros ocho.',
      summary: 'Minerals, rocks, fossils, soils or structures that do not fit the other eight.' },
  ];
  const FW = Object.fromEntries(FRAMEWORKS.map(f => [f.n, f]));

  const ESTATUS = {
    aprobado: { label: t('Aprobado', 'Approved'), color: '#5fb878' },
    nominado: { label: t('Nominado 2026–2028', 'Nominated 2026–2028'), color: '#e0a83a' },
    potencial: { label: t('Candidato propio', 'Own candidate'), color: '#9b59b6' },
    aspa: { label: t('ASPA (Tratado Antártico)', 'ASPA (Antarctic Treaty)'), color: '#e74c3c' },
  };

  // Traducción de los geositios SCAR oficiales (el GeoJSON está en español).
  // Si se agrega un geositio al GeoJSON sin entrada aquí, se muestra en español.
  const GEOSITIOS_EN = {
    'GEOCON-GF5-01': { nombre: 'Cretaceous–Palaeogene (K-Pg) transition, Seymour (Marambio) Island',
      descripcion: 'The first geosite selected through the SCAR method and one of the IUGS First 100 Geological Heritage Sites (2022). It is the most representative high-latitude K-Pg boundary locality and one of the best exposed in the world: the section is continuous and is where the iridium anomaly was identified (Elliot et al., 1994). It shows that the extinction at high latitudes was as severe as near the impact. A southern-hemisphere reference for palaeontology, biostratigraphy, geochemistry and magnetostratigraphy.',
      nota: 'Official coordinate of the geosite centre, not the gazetteer one.' },
    'GEOCON-GF1-01': { nombre: 'Torckler-Tang Øy layered complex, Rauer Islands',
      descripcion: 'Mafic-ultramafic intrusion of 3280–3300 Ma, one of the oldest known layered igneous complexes. It preserves syn-magmatic structures: graded and rhythmic layering and pyroxenitic cumulates.' },
    'GEOCON-GF1-02': { nombre: 'Taynaya paragneiss, Vestfold Hills',
      descripcion: 'Late Archean ultra-magnesian chemical metasediments: almost pure sapphirine-spinel-enstatite, virtually iron-free.' },
    'GEOCON-GF1-03': { nombre: 'Shcherbinina layered complex, Rauer Islands',
      descripcion: 'Layered mafic complex of 2840 Ma (diorite-ferrodiorite-ferrogabbro) metamorphosed under granulite facies, with graded igneous layering and relict ophitic textures.' },
    'GEOCON-GF1-04': { nombre: 'Mount Sones tonalitic orthogneiss, Enderby Land',
      descripcion: 'Eoarchean lithology dated at ~3850 Ma. Its zircon U-Pb ages drove research into nanoscale Pb behaviour. Approved as IUGS Third 100 together with Mount Riiser-Larsen.' },
    'GEOCON-GF1-05': { nombre: 'Mount Riiser-Larsen UHT metamorphism, Enderby Land',
      descripcion: 'Defining UHT assemblage sapphirine + orthopyroxene + quartz, with osumilite and isoclinal folding from UHT deformation. Approved as IUGS Third 100 together with Mount Sones.' },
    'GEOCON-GF1-06': { nombre: 'Casey Bay beryllium pegmatites, Enderby Land',
      descripcion: 'The only known occurrence in the world of high-temperature beryllium mineralisation.',
      nota: 'Pegmatite locality within Casey Bay.' },
    'GEOCON-GF7-01': { nombre: 'Yamato Mountains meteorite fields',
      descripcion: '~14,000 meteorites recovered from the blue-ice fields, one of the main sources worldwide. The collection is curated at NIPR. Approved as IUGS Third 100.' },
    'GEOCON-GF3-N1': { nombre: 'Rundvågshetta, Lützow-Holm Complex',
      descripcion: 'High- to ultra-high-temperature pelitic and mafic granulites recording late Neoproterozoic events (~600 to ~530 Ma) during Gondwana amalgamation.' },
    'GEOCON-GF3-N2': { nombre: 'Sør Rondane Mountains',
      descripcion: 'Record of two Neoproterozoic metamorphic events (~600 and ~550 Ma) and a multi-stage collisional history. Type locality of the mineral dissakisite-(Ce).' },
    'GEOCON-GF3-N3': { nombre: 'Trollslottet intrusive complex, Filchnerfjella (central Dronning Maud Land)',
      descripcion: 'Late-magmatic fluid infiltration in the final phase of the Pan-African orogen. The alteration zones extend for hundreds of km: a textbook example on a global scale.' },
    'GEOCON-GF3-N4': { nombre: 'Jutulhogget gneiss (central Dronning Maud Land)',
      descripcion: 'Polyphase tectonometamorphic evolution of the Maud Belt, from the Mesoproterozoic to the Ediacaran-Cambrian orogeny. Anatectic melts can be traced from source to dyke.' },
    'GEOCON-GF3-N5': { nombre: 'Fremouw Peak silicified peat',
      descripcion: 'Middle-Late Triassic permineralised peat with flora, fungi and a cyanobacterium. Permineralisation preserves cell-level anatomy, which is rare in the global plant record.' },
    'GEOCON-GF3-N6': { nombre: 'Skaar Ridge silicified peat, Beardmore Glacier',
      descripcion: 'Upper Permian peat with permineralised Glossopteris flora. Fossil growth rings provide palaeoclimate data.' },
    'GEOCON-GF3-N7': { nombre: 'The Palisades',
      descripcion: 'Contact between the folded Neoproterozoic Goldie Formation and the overlying Cambrian Shackleton Limestone. NOTE: the presentation states that additional geological justification was requested and that it is NOT being considered as a nomination for now.' },
    'GEOCON-GF4-N1': { nombre: 'Permian-Mesozoic record of Hope Bay',
      descripcion: 'At least four sedimentary, volcanic and plutonic units forming a very complete record of the Antarctic Peninsula active margin, from the Permo-Triassic to the Cretaceous.' },
    'GEOCON-GF4-N2': { nombre: 'Dufek layered mafic intrusion',
      descripcion: 'One of the largest layered mafic intrusions in the world: >6,600 km² exposed and 8–9 km thick. Emplaced around 183 Ma during Gondwana breakup; probable feeder of the Ferrar basalts.',
      nota: 'Resolved to Dufek Massif (Pensacola), not Dufek Coast or Dufekfjellet, which are other features with the same name.' },
  };

  // Sitio IUGS: First 100 (2022) o Third 100.
  const esIugs = p => !!(p.iugs_first_100 || p.iugs_third_100);
  const etiquetaIugs = p => p.iugs_first_100 ? 'IUGS First 100' : 'IUGS Third 100';

  function nombre(p) { return (EN && GEOSITIOS_EN[p.codigo]?.nombre) || p.nombre || p.name || t('Sin nombre', 'Unnamed'); }
  function descripcion(p) { return (EN && GEOSITIOS_EN[p.codigo]?.descripcion) || p.descripcion || p.interes || '—'; }
  function notaUbicacion(p) { return (EN && GEOSITIOS_EN[p.codigo]?.nota) || p.nota_ubicacion; }
  function origenCoord(p) {
    if (EN && p.origen_coordenada === 'coordenada oficial del documento') return 'official coordinate from the document';
    return p.origen_coordenada;
  }

  // Nombres de unidades GeoMAP: vienen en inglés con algunos términos en español.
  const UNIDAD_EN = [['Jurásico-Paleógeno', 'Jurassic–Palaeogene'], ['Triásico-Cretácico', 'Triassic–Cretaceous'],
    ['Devónico-Triásico', 'Devonian–Triassic'], ['Jurásico', 'Jurassic'], ['lavas y piroclásticos', 'lavas and pyroclastics']];
  function nombreUnidad(p) {
    let n = (p.nombre || '').replace(/^\[\d+\]\s*/, '');
    if (EN) for (const [a, b] of UNIDAD_EN) n = n.replace(a, b);
    return n;
  }

  // Mapa base: unidades geológicas (21 clases GeoMAP) o contextos (9 GF del EG-GEOCON).
  const BASES = {
    unidades: { archivo: 'data/web/antartica_unidades.geojson', opacidad: 0.6 },
    contextos: { archivo: 'data/web/antartica_contextos.geojson', opacidad: 0.55 },
  };

  const S = {
    base: 'unidades',
    capasBase: {},      // clave → L.GeoJSON (se carga una vez)
    datosBase: {},
    fotos: {},          // codigo → { lamina, fotos[] }
    bm3: {},            // codigo → valores Bedmap3 en el punto (scripts/bedmap3_capas.py)
    renderer: null,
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
    S.fotos = await fetch('data/fotos/indice.json').then(r => r.json()).catch(() => ({}));
    S.bm3 = await fetch('data/bedmap3_geositios.json').then(r => r.json()).catch(() => ({}));
  }

  // ---------- Mapa base geológico ----------
  async function mostrarBase(clave) {
    S.base = clave;
    document.querySelectorAll('#geopat-base button').forEach(b => b.classList.toggle('active', b.dataset.base === clave));
    for (const [k, capa] of Object.entries(S.capasBase)) if (k !== clave) S.map.removeLayer(capa);
    renderLeyenda();
    if (!clave || clave === 'ninguna') return;
    const status = $('geopat-base-status');
    if (!S.capasBase[clave]) {
      status.textContent = t('Cargando capa…', 'Loading layer…');
      try {
        S.datosBase[clave] = await fetch(BASES[clave].archivo).then(r => r.json());
      } catch (e) {
        status.textContent = t('No se pudo cargar la capa.', 'Could not load the layer.');
        return;
      }
      S.capasBase[clave] = L.geoJSON(S.datosBase[clave], {
        renderer: S.renderer,
        style: f => {
          const c = clave === 'contextos' ? (FW[+f.properties.framework] || {}).color : f.properties.color;
          return { color: c, weight: 0.6, fillColor: c, fillOpacity: BASES[clave].opacidad, opacity: 0.9 };
        },
        onEachFeature: (f, layer) => {
          const p = f.properties;
          const txt = clave === 'contextos'
            ? `GF${p.framework} · ${EN ? FW[+p.framework].en : FW[+p.framework].es}`
            : nombreUnidad(p);
          layer.bindTooltip(txt, { sticky: true });
        },
      });
      status.textContent = '';
      renderLeyenda();
    }
    if (S.base !== clave) return;           // el usuario cambió mientras cargaba
    S.capasBase[clave].addTo(S.map);
    S.capasBase[clave].bringToBack();
    if (S.layerOficiales) S.layerOficiales.bringToFront();
  }

  function renderLeyenda() {
    const box = $('geopat-leyenda');
    box.replaceChildren();
    // En "contextos" la lista de los 9 GF de más abajo ya es la leyenda.
    const visible = S.base === 'unidades';
    box.hidden = !visible;
    $('geopat-fw-nota').hidden = S.base !== 'contextos';
    if (!visible) return;
    const datos = S.datosBase.unidades;
    if (!datos) return;
    for (const f of datos.features) {
      const p = f.properties;
      if (String(p.simplecode) === '10') continue;          // agua/hielo estacional, no es roca
      const li = el('li', 'gp-ley');
      const sw = el('span', 'swatch'); sw.style.background = p.color;
      li.append(sw, el('span', null, nombreUnidad(p)));
      box.append(li);
    }
  }

  // ---------- Mapa ----------
  function iniciarMapa() {
    S.renderer = L.canvas({ padding: 0.5 });
    S.map = L.map('geopat-map', { crs: crs(), center: [-90, 0], zoom: 2, minZoom: 1, maxZoom: 7 });
    L.tileLayer.wms('https://gibs.earthdata.nasa.gov/wms/epsg3031/best/wms.cgi', {
      layers: 'BlueMarble_ShadedRelief_Bathymetry', format: 'image/jpeg', transparent: false,
      attribution: 'NASA GIBS / Blue Marble · ' + t('Geositios', 'Geosites') + ': SCAR EG-GEOCON',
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
      color: esIugs(p) ? '#f1c40f' : (aprobado ? '#ffffff' : '#e0a83a'),
      weight: esIugs(p) ? 3 : 2,
      dashArray: aprobado ? null : '3 2',
      fillColor: fw ? fw.color : '#888',
      fillOpacity: aprobado ? 0.95 : 0.6,
    });
    m.bindTooltip(nombre(p), { direction: 'top', offset: [0, -6] });
    m.on('click', () => mostrarDetalle(f));
    return m;
  }

  function filtrar(f) {
    const p = f.properties;
    if (!S.filtroEstatus.has(p.estatus)) return false;
    if (S.filtroFw.size && !S.filtroFw.has(p.framework_n)) return false;
    if (S.soloIugs && !esIugs(p)) return false;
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
      }).bindTooltip(nombre(f.properties) + ' · ' + t('candidato', 'candidate'), { direction: 'top' })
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
    const iugs = S.oficiales.filter(f => esIugs(f.properties)).length;
    const espera = S.oficiales.filter(f => f.properties.en_espera).length;
    const box = $('geopat-cifras');
    box.replaceChildren();
    for (const [v, txt] of [[n('aprobado'), t('aprobados', 'approved')], [iugs, t('sitios IUGS', 'IUGS sites')],
                            [n('nominado'), t('nominados', 'nominated')], [9, 'frameworks']]) {
      const c = el('div', 'gp-cifra');
      c.append(el('strong', null, String(v)), el('span', null, txt));
      box.append(c);
    }
    $('geopat-nota-espera').textContent = espera
      ? t(`${espera} de los nominados está en espera: SCAR pidió justificación geológica adicional.`,
          `${espera} of the nominated sites is on hold: SCAR requested additional geological justification.`)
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
      if (EN) txt.append(el('div', 'gp-fw-nom', `GF${fw.n} · ${fw.en}`));
      else txt.append(el('div', 'gp-fw-nom', `GF${fw.n} · ${fw.es}`), el('div', 'gp-fw-en', fw.en));
      li.append(sw, txt, el('span', 'gp-fw-n', total ? String(total) : '—'));
      li.title = t(fw.resumen, fw.summary);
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
      txt.append(el('div', 'gp-item-nom', nombre(p)));
      const meta = el('div', 'gp-item-meta', `GF${p.framework_n} · ${ESTATUS[p.estatus].label}`);
      if (esIugs(p)) meta.append(el('span', 'gp-tag iugs', 'IUGS'));
      if (p.en_espera) meta.append(el('span', 'gp-tag espera', t('en espera', 'on hold')));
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

    $('gpd-nombre').textContent = nombre(p);
    const badges = $('gpd-badges');
    badges.replaceChildren();
    const est = ESTATUS[p.estatus] || ESTATUS.potencial;
    const b1 = el('span', null, est.label); b1.style.background = est.color; b1.style.color = '#111';
    badges.append(b1, el('span', null, p.codigo || ''));
    if (esIugs(p)) { const b = el('span', null, etiquetaIugs(p)); b.style.background = '#f1c40f'; b.style.color = '#111'; badges.append(b); }
    if (p.en_espera) badges.append(el('span', null, t('En espera', 'On hold')));

    const fw = FW[p.framework_n];
    $('gpd-fw').textContent = fw ? `GF${fw.n} — ${fw.en}` : (p.framework || t('Sin asignar', 'Unassigned'));
    $('gpd-fw-es').textContent = fw ? t(fw.resumen, fw.summary)
      : (p.framework_source ? t('Asignación: ', 'Assignment: ') + p.framework_source : '');
    $('gpd-desc').textContent = descripcion(p);
    const [lon, lat] = f.geometry.coordinates;
    $('gpd-coord').textContent = `${Math.abs(lat).toFixed(3)}° S, ${Math.abs(lon).toFixed(3)}° ${lon < 0 ? t('O', 'W') : 'E'}`;
    $('gpd-origen').textContent = [origenCoord(p), notaUbicacion(p)].filter(Boolean).join('. ') || '—';
    $('gpd-fuente').textContent = p.fuente || '—';
    renderFotos(p);
    renderEnlaces(p);
    renderBedmap3(p);
    $('gpd-aviso').textContent = p.estatus === 'potencial'
      ? t('Candidato propio del inventario, no evaluado por SCAR. Su framework usa la numeración antigua del proyecto y puede no coincidir con los GF oficiales.',
          'Own inventory candidate, not assessed by SCAR. Its framework uses the project\'s older numbering and may not match the official GFs. Description in Spanish.')
      : p.estatus === 'aspa'
        ? t('Área Antártica Especialmente Protegida: figura de protección del Tratado Antártico, no un geositio.',
            'Antarctic Specially Protected Area: a protection category of the Antarctic Treaty, not a geosite.')
        : '';
    renderLista(S.oficiales.filter(filtrar));
  }

  // Galería de la ficha: fotos extraídas de la presentación EG-GEOCON (Oslo 2026).
  function renderFotos(p) {
    const box = $('gpd-fotos');
    box.replaceChildren();
    const info = S.fotos[p.codigo];
    if (!info || !info.fotos.length) {
      box.hidden = !(p.estatus === 'aprobado' || p.estatus === 'nominado');
      if (p.enlaces && p.enlaces.length) {
        // Fotos de terceros que no se pueden republicar: se enlaza a la ficha de origen.
        const a = el('a', 'gp-foto-externa', t('Ver fotos en la ficha IUGS ↗', 'See photos on the IUGS record ↗'));
        a.href = p.enlaces[0].url; a.target = '_blank'; a.rel = 'noopener';
        box.append(a);
      } else {
        box.append(el('p', 'gp-sin-foto', t('Sin foto en la presentación EG-GEOCON.', 'No photo in the EG-GEOCON presentation.')));
      }
      return;
    }
    box.hidden = false;
    const grande = el('img', 'gp-foto');
    // Clic en la foto: se abre a pantalla completa (lightbox.js), con cruz para volver.
    const link = el('a'); link.href = '#'; link.className = 'gp-foto-link'; link.append(grande);
    link.title = t('Ver en grande', 'View larger');
    let actual = 0;
    link.addEventListener('click', e => {
      e.preventDefault();
      if (!window.abrirLightbox) return;
      const cap = `${nombre(p)} · ${credito.textContent}`;
      window.abrirLightbox(info.fotos.map(f => ({ src: 'data/fotos/' + f, caption: cap })), actual);
    });
    const mini = el('div', 'gp-minis');
    const elegir = (archivo, boton) => {
      grande.src = 'data/fotos/' + archivo;
      grande.alt = nombre(p);
      actual = info.fotos.indexOf(archivo);
      mini.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === boton));
    };
    info.fotos.forEach((archivo, i) => {
      if (info.fotos.length < 2) return;
      const b = el('button');
      const im = el('img'); im.src = 'data/fotos/' + archivo; im.alt = ''; im.loading = 'lazy';
      b.append(im);
      b.addEventListener('click', () => elegir(archivo, b));
      mini.append(b);
      if (i === 0) setTimeout(() => b.classList.add('active'));
    });
    elegir(info.fotos[0], null);
    let credito;
    if (info.credito) {
      // Fotos de otra fuente (p. ej. ficha IUGS): crédito propio con enlace al origen.
      credito = el('p', 'gp-credito', t('Imágenes: ', 'Images: '));
      const a = el('a', null, t(info.credito, info.credito_en || info.credito));
      a.href = info.url; a.target = '_blank'; a.rel = 'noopener';
      credito.append(a);
    } else {
      const esLamina = info.fotos[0].endsWith('-lamina.jpg');
      credito = el('p', 'gp-credito', t(
        `${esLamina ? 'Lámina' : 'Imagen'}: presentación EG-GEOCON, SCAR Open Science Conference, Oslo 2026 (lámina ${info.lamina}).`,
        `${esLamina ? 'Slide' : 'Image'}: EG-GEOCON presentation, SCAR Open Science Conference, Oslo 2026 (slide ${info.lamina}).`));
    }
    box.append(link, mini, credito);
  }

  function renderEnlaces(p) {
    const ul = $('gpd-enlaces');
    ul.replaceChildren();
    const lista = p.enlaces || [];
    $('gpd-enlaces-h').hidden = !lista.length;
    for (const e of lista) {
      const a = el('a', null, t(e.texto, e.texto_en || e.texto) + ' ↗');
      a.href = e.url; a.target = '_blank'; a.rel = 'noopener';
      const li = el('li'); li.append(a); ul.append(li);
    }
  }

  // Hielo y lecho en el geositio. Máscara, incertidumbre y conteo a 500 m;
  // lecho, superficie y espesor de la grilla de 5 km (por eso en roca el espesor es 0).
  function renderBedmap3(p) {
    const v = S.bm3[p.codigo];
    const tabla = $('gpd-bm3');
    tabla.replaceChildren();
    $('gpd-bm3-h').hidden = !v;
    $('gpd-bm3-nota').textContent = '';
    if (!v) return;
    const num = x => x.toLocaleString(EN ? 'en' : 'es');
    const fila = (a, b) => { const tr = el('tr'); tr.append(el('td', 'muted', a), el('td', null, b)); tabla.append(tr); };
    const tipos = { 1: t('Hielo asentado', 'Grounded ice'), 2: t('Plataforma asentada intermitente', 'Transiently grounded ice shelf'),
                    3: t('Plataforma de hielo flotante', 'Floating ice shelf'), 4: t('Roca aflorante', 'Rock outcrop') };
    fila(t('Cobertura', 'Cover'), v.masks ? tipos[v.masks] : t('Mar', 'Sea'));
    if (v.masks === 4) {
      if (v.surface != null) fila(t('Altitud aprox.', 'Approx. elevation'), `${num(v.surface)} m`);
    } else {
      if (v.thickness != null) fila(t('Espesor de hielo', 'Ice thickness'), `${num(v.thickness)} m`);
      if (v.bed != null) fila(t('Lecho rocoso', 'Bedrock'), `${num(v.bed)} m`);
      if (v.bed_uncertainty != null) fila(t('Incertidumbre del lecho', 'Bed uncertainty'), `± ${num(v.bed_uncertainty)} m`);
      fila(t('Mediciones de espesor', 'Thickness measurements'),
        v.survey_count ? num(v.survey_count) : t('ninguna en la celda (interpolado)', 'none in the cell (interpolated)'));
    }
    $('gpd-bm3-nota').textContent = t(
      'Pritchard et al. (2025). Tipo de superficie a 500 m; cotas de la grilla de 5 km.',
      'Pritchard et al. (2025). Surface type at 500 m; elevations from the 5 km grid.');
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
    document.querySelectorAll('#geopat-base button').forEach(b =>
      b.addEventListener('click', () => mostrarBase(b.dataset.base)));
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
      // Enlaces directos: ?base=contextos|unidades|ninguna y ?ficha=<código del geositio>
      const q = new URLSearchParams(location.search);
      mostrarBase(BASES[q.get('base')] || q.get('base') === 'ninguna' ? q.get('base') : S.base);
      const cod = q.get('ficha');
      const f = cod && [...S.oficiales, ...S.potenciales, ...S.aspas].find(x => x.properties.codigo === cod);
      if (f) {
        mostrarDetalle(f);
        S.map.setView([f.geometry.coordinates[1], f.geometry.coordinates[0]], +q.get('zoom') || 4);
      } else if (q.get('zoom')) {
        S.map.setView([-90, 0], +q.get('zoom'));
      }
    } catch (e) {
      console.error('[geopatrimonio]', e);
      $('geopat-lista').replaceChildren(el('li', 'muted', t('No se pudo cargar antartica_geositios.geojson.', 'Could not load antartica_geositios.geojson.')));
    }
  };
})();
