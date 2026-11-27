"""Extrae las fotos de los geositios desde la presentación del workshop EG-GEOCON
(Oslo OSC 2026) y las deja en app/data/fotos/<codigo>-<n>.jpg para las fichas
del visor SCAR Geoheritage.

Cada geositio de antartica_geositios.geojson trae en `fuente` la lámina de origen
("Presentación GEOCON, lámina 6"). De cada lámina se toman las imágenes grandes que
no se repiten en otras láminas (las repetidas son logos y el mapa índice).

Uso:  python scripts/extraer_fotos_geocon.py "<ruta al PDF>"
Requiere PyMuPDF y Pillow.
"""
import collections, io, json, re, sys
from pathlib import Path

import pymupdf
from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
GEOJSON = RAIZ / 'app' / 'data' / 'antartica_geositios.geojson'
SALIDA = RAIZ / 'app' / 'data' / 'fotos'
LADO_MAX = 1200      # px, lado mayor de la foto publicada
LADO_MIN = 350       # px, descarta íconos y recortes pequeños
MAX_FOTOS = 3        # por geositio

# Foto de portada elegida a mano (índice 1-based dentro de las extraídas): varias
# láminas ponen primero el mapa de ubicación y después la foto de afloramiento.
PORTADA = {
    'GEOCON-GF1-01': 2, 'GEOCON-GF1-02': 2, 'GEOCON-GF1-04': 2, 'GEOCON-GF7-01': 2,
    'GEOCON-GF3-N1': 2, 'GEOCON-GF3-N3': 2, 'GEOCON-GF3-N4': 2, 'GEOCON-GF3-N7': 2,
    'GEOCON-GF4-N1': 2,
}


# Fotos que no vienen de la presentación: ya están en app/data/fotos y se agregan
# al índice con su propio crédito. K-Pg Seymour no está en la presentación de Oslo;
# sus imágenes son de la ficha IUGS (descargadas el 2026-11-27). El uso en el visor
# está pendiente de autorización de la IUGS, que se pedirá vía EG-GEOCON.
EXTERNAS = {
    'GEOCON-GF5-01': {
        'fotos': ['GEOCON-GF5-01-1.jpg', 'GEOCON-GF5-01-2.jpg', 'GEOCON-GF5-01-3.jpg'],
        'credito': 'IUGS International Commission on Geoheritage — ficha "Cretaceous–Paleogene transition at Seymour (Marambio) Island"',
        'credito_en': 'IUGS International Commission on Geoheritage — record "Cretaceous–Paleogene transition at Seymour (Marambio) Island"',
        'url': 'https://iugs-geoheritage.org/geoheritage_sites/cretaceous-paleogene-k-pg-transition-at-seymour-marambio-island-antarctica/',
    },
}


def main(pdf_path):
    doc = pymupdf.open(pdf_path)
    # xref → cuántas láminas lo usan (logos y mapa índice aparecen en muchas)
    usos = collections.Counter()
    for page in doc:
        for x in {img[0] for img in page.get_images(full=True)}:
            usos[x] += 1

    geo = json.loads(GEOJSON.read_text(encoding='utf-8'))
    SALIDA.mkdir(parents=True, exist_ok=True)
    indice = {}
    for f in geo['features']:
        p = f['properties']
        m = re.search(r'lámina (\d+)', p.get('fuente', ''))
        if not m or p.get('estatus') not in ('aprobado', 'nominado'):
            continue
        lamina = int(m.group(1))
        page = doc[lamina - 1]
        candidatas = []
        for img in page.get_images(full=True):
            xref = img[0]
            if usos[xref] > 1:
                continue
            info = doc.extract_image(xref)
            w, h = info['width'], info['height']
            if max(w, h) < LADO_MIN or w / h > 3.5 or h / w > 3.5:
                continue
            # orden de lectura: posición en la lámina (arriba-izquierda primero)
            rects = page.get_image_rects(xref)
            pos = (round(rects[0].y0 / 50), rects[0].x0) if rects else (99, 0)
            candidatas.append((pos, xref, info))
        candidatas.sort(key=lambda c: c[0])
        archivos = []
        for n, (_, xref, info) in enumerate(candidatas[:MAX_FOTOS], 1):
            im = Image.open(io.BytesIO(info['image']))
            if im.mode not in ('RGB', 'L'):
                im = im.convert('RGB')
            im.thumbnail((LADO_MAX, LADO_MAX))
            nombre = f"{p['codigo']}-{n}.jpg"
            im.save(SALIDA / nombre, 'JPEG', quality=82, optimize=True)
            archivos.append(nombre)
        if not archivos:
            # Lámina sin fotos grandes (p. ej. Fremouw Peak: solo miniaturas):
            # se publica la lámina completa como imagen.
            pix = page.get_pixmap(matrix=pymupdf.Matrix(LADO_MAX / page.rect.width, LADO_MAX / page.rect.width))
            nombre = f"{p['codigo']}-lamina.jpg"
            Image.frombytes('RGB', (pix.width, pix.height), pix.samples).save(SALIDA / nombre, 'JPEG', quality=82, optimize=True)
            archivos.append(nombre)
        k = PORTADA.get(p['codigo'], 1) - 1
        if 0 < k < len(archivos):
            archivos.insert(0, archivos.pop(k))
        indice[p['codigo']] = {'lamina': lamina, 'fotos': archivos}
        print(f"{p['codigo']:16s} lámina {lamina:2d}: {len(archivos)} foto(s)")

    for codigo, ext in EXTERNAS.items():
        faltan = [f for f in ext['fotos'] if not (SALIDA / f).exists()]
        if faltan:
            print(f'[WARN] {codigo}: faltan {faltan} en {SALIDA}', file=sys.stderr)
            continue
        indice[codigo] = dict(ext)
        print(f"{codigo:16s} externa: {len(ext['fotos'])} foto(s)")

    (SALIDA / 'indice.json').write_text(json.dumps(indice, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main(sys.argv[1])
