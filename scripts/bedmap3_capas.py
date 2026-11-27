"""Capas derivadas de Bedmap3 (Pritchard et al. 2025, Sci. Data 12:414) para el visor
SCAR Geoheritage. Complementa a bedmap3_png.py (lecho, superficie, espesor).

Entradas (descargadas del BAS, carpeta ignorada por git):
  docs/mapas/antartica/bedmap3/bm3_masks.tif, bm3_bed_uncertainty.tif,
  bm3_thickness_uncertainty.tif, bm3_thickness_survey_count.tif   (500 m, 13334²)
  app/data/bedmap3_{bed,surface,thickness}_5km.tif                 (5 km, 1333²)

Salidas en app/data/:
  bedmap3_{masks,bed_uncertainty,survey_count}.png  capas para el mapa (5 km)
  bedmap3_consulta.bin + .json   grilla Int16 de 10 km con 7 capas, para la consulta al clic
  bedmap3_geositios.json         valores en cada geositio SCAR (500 m donde hay dato a 500 m)
  bedmap3_png.json               se le agregan las capas nuevas y los puntos notables

Uso:  python scripts/bedmap3_capas.py
"""
import json
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from pyproj import Transformer

RAIZ = Path(__file__).resolve().parents[1]
DATA = RAIZ / 'app' / 'data'
BM3 = RAIZ / 'docs' / 'mapas' / 'antartica' / 'bedmap3'
F = 10            # 500 m → 5 km
FILAS = 1000      # franja de lectura (múltiplo de F) para no cargar 355 MB por capa

NUEVAS = {
    'masks': 'bm3_masks.tif',
    'bed_uncertainty': 'bm3_bed_uncertainty.tif',
    'thickness_uncertainty': 'bm3_thickness_uncertainty.tif',
    'survey_count': 'bm3_thickness_survey_count.tif',
}
MASCARA = {1: ('#e8f1f8', 'Hielo asentado', 'Grounded ice'),
           2: ('#f39c12', 'Plataforma asentada intermitente', 'Transiently grounded ice shelf'),
           3: ('#7fb3d5', 'Plataforma de hielo flotante', 'Floating ice shelf'),
           4: ('#6e4b2a', 'Roca aflorante', 'Rock outcrop')}


def agregar(path, n_out, modo):
    """Reduce la grilla de 500 m a 5 km por bloques de 10x10, leyendo por franjas."""
    out = np.full((n_out, n_out), -9999, np.float32)
    with rasterio.open(path) as r:
        nod = r.nodata
        for f0 in range(0, n_out * F, FILAS):
            h = min(FILAS, n_out * F - f0)
            a = r.read(1, window=((f0, f0 + h), (0, n_out * F))).astype(np.float32)
            a[a == nod] = np.nan
            b = a.reshape(h // F, F, n_out, F).transpose(0, 2, 1, 3).reshape(h // F, n_out, F * F)
            if modo == 'media':
                v = np.nanmean(b, axis=2)
            elif modo == 'suma':
                v = np.nansum(b, axis=2)
                v[np.all(np.isnan(b), axis=2)] = np.nan
            else:  # moda, para la máscara categórica
                v = np.full(b.shape[:2], np.nan, np.float32)
                cuentas = np.stack([(b == k).sum(axis=2) for k in (1, 2, 3, 4)], axis=-1)
                hay = cuentas.sum(axis=-1) > 0
                v[hay] = np.argmax(cuentas[hay], axis=-1) + 1
            out[f0 // F:(f0 + h) // F] = np.nan_to_num(v, nan=-9999)
    return out


def png(z, colorear, nombre):
    mask = z == -9999
    rgb, alfa = colorear(np.where(mask, 0, z))
    alfa = np.where(mask, 0, alfa)
    img = np.dstack([np.clip(rgb, 0, 255), alfa]).astype(np.uint8)
    # paleta de 256 colores: misma apariencia, un cuarto del peso
    Image.fromarray(img, 'RGBA').quantize(256, method=Image.Quantize.FASTOCTREE).save(DATA / nombre, optimize=True)
    print(nombre, (DATA / nombre).stat().st_size // 1024, 'KB')


def hex_rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def rampa(z, paradas):
    vals = np.array([p[0] for p in paradas], float)
    cols = np.array([hex_rgb(p[1]) for p in paradas], float)
    return np.stack([np.interp(z, vals, cols[:, i]) for i in range(3)], axis=-1)


def main():
    meta = json.loads((DATA / 'bedmap3_png.json').read_text(encoding='utf-8'))
    with rasterio.open(DATA / 'bedmap3_bed_5km.tif') as r:
        n = r.width
        b = r.bounds
        bounds = [b.left, b.bottom, b.right, b.top]
        base = {k: rasterio.open(DATA / f'bedmap3_{k}_5km.tif').read(1).astype(np.float32)
                for k in ('bed', 'surface', 'thickness')}
    for k in base:
        base[k][base[k] == -32768] = -9999
    with rasterio.open(BM3 / NUEVAS['masks']) as r:
        assert abs(r.bounds.left - b.left) < 1 and abs(r.bounds.top - b.top) < 1, 'grillas no alineadas'

    capas = {
        'masks': agregar(BM3 / NUEVAS['masks'], n, 'moda'),
        'bed_uncertainty': agregar(BM3 / NUEVAS['bed_uncertainty'], n, 'media'),
        'thickness_uncertainty': agregar(BM3 / NUEVAS['thickness_uncertainty'], n, 'media'),
        'survey_count': agregar(BM3 / NUEVAS['survey_count'], n, 'suma'),
    }

    # Sin dato de conteo dentro del hielo = ninguna medición en la celda (valor interpolado)
    hielo = np.isin(capas['masks'], (1, 2, 3))
    capas['survey_count'][hielo & (capas['survey_count'] == -9999)] = 0

    # ---- PNG para el mapa ----
    def col_mask(z):
        rgb = np.zeros(z.shape + (3,))
        for k, (c, *_r) in MASCARA.items():
            rgb[z == k] = hex_rgb(c)
        return rgb, np.where(z > 0, 235, 0)
    png(capas['masks'], col_mask, 'bedmap3_masks.png')

    p_unc = [(0, '#1a9850'), (50, '#91cf60'), (100, '#fee08b'), (200, '#fc8d59'), (400, '#d73027'), (800, '#67001f')]
    png(capas['bed_uncertainty'], lambda z: (rampa(z, p_unc), 230), 'bedmap3_bed_uncertainty.png')

    # Conteo: celdas de 5 km con mediciones (log) vs. sin ninguna (gris = interpolado)
    p_cnt = [(0, '#3a3a3a'), (0.5, '#3a3a3a'), (1, '#253494'), (2, '#2c7fb8'), (3, '#41b6c4'), (4, '#a1dab4'), (5, '#ffffcc')]
    # escala: 0 → gris; n ≥ 1 → log10(n) + 1 (1 punto = 1, 10 = 2, 100 = 3, ...)
    png(capas['survey_count'], lambda z: (rampa(np.where(z > 0, np.log10(np.maximum(z, 1)) + 1, 0), p_cnt), 230),
        'bedmap3_survey_count.png')

    meta['masks'] = {'png': 'data/bedmap3_masks.png', 'bounds': bounds,
                     'clases': [[k, c, es, en] for k, (c, es, en) in MASCARA.items()]}
    meta['bed_uncertainty'] = {'png': 'data/bedmap3_bed_uncertainty.png', 'bounds': bounds, 'paradas': p_unc}
    meta['survey_count'] = {'png': 'data/bedmap3_survey_count.png', 'bounds': bounds,
                            'paradas': [[0, '#3a3a3a'], [1, '#253494'], [10, '#2c7fb8'], [100, '#41b6c4'],
                                        [1000, '#a1dab4'], [10000, '#ffffcc']]}

    # ---- Grilla de consulta a 10 km ----
    orden = ['bed', 'surface', 'thickness', 'bed_uncertainty', 'thickness_uncertainty', 'survey_count', 'masks']
    todas = {**base, **capas}
    m = n // 2
    pila = []
    for k in orden:
        z = todas[k][:m * 2, :m * 2]
        z = z.reshape(m, 2, m, 2)[:, 0, :, 0]                  # muestreo (no promedio) para no mezclar mar y tierra
        z = np.clip(np.round(z), -32767, 32767).astype('<i2')
        pila.append(z)
    np.stack(pila).tofile(DATA / 'bedmap3_consulta.bin')
    (DATA / 'bedmap3_consulta.json').write_text(json.dumps({
        'n': m, 'celda': 10000, 'x0': b.left, 'y0': b.top, 'capas': orden, 'nodata': -9999,
        'nota': 'Muestreo cada 10 km de las grillas de 5 km. survey_count = puntos de medición en la celda de 5 km.'}),
        encoding='utf-8')
    print('bedmap3_consulta.bin', (DATA / 'bedmap3_consulta.bin').stat().st_size // 1024, 'KB')

    # ---- Valores en cada geositio SCAR (máscara, incertidumbre y conteo a 500 m) ----
    tr = Transformer.from_crs(4326, 3031, always_xy=True)
    geo = json.loads((DATA / 'antartica_geositios.geojson').read_text(encoding='utf-8'))
    salida = {}
    fuentes = {k: rasterio.open(BM3 / v) for k, v in NUEVAS.items()}
    for f in geo['features']:
        p = f['properties']
        if p.get('estatus') not in ('aprobado', 'nominado'):
            continue
        x, y = tr.transform(*f['geometry']['coordinates'])
        v = {}
        col, fil = int((x - b.left) // 5000), int((b.top - y) // 5000)
        for k in ('bed', 'surface', 'thickness'):
            val = base[k][fil, col]
            v[k] = None if val == -9999 else int(val)
        for k, src in fuentes.items():
            val = next(src.sample([(x, y)]))[0]
            v[k] = None if val == src.nodata else int(val)
        salida[p['codigo']] = v
    (DATA / 'bedmap3_geositios.json').write_text(json.dumps(salida, indent=1), encoding='utf-8')
    print('bedmap3_geositios.json', len(salida), 'geositios')

    # ---- Puntos notables (Tabla 5 del paper) ----
    # Lecho más profundo bajo el nivel del mar: el paper da −2973 m en el glaciar Byrd
    # sin coordenada; se ubica el mínimo del lecho asentado en esa zona (aprox. 5 km).
    lon_b, lat_b = np.meshgrid(np.arange(n), np.arange(n))
    xs = b.left + (lon_b + 0.5) * 5000
    ys = b.top - (lat_b + 0.5) * 5000
    inv = Transformer.from_crs(3031, 4326, always_xy=True)
    lo, la = inv.transform(xs, ys)
    zona = (la < -79.5) & (la > -81.5) & (lo > 150) & (lo < 165) & (capas['masks'] == 1)
    bed = np.where(zona & (base['bed'] != -9999), base['bed'], np.inf)
    i = np.unravel_index(np.argmin(bed), bed.shape)
    meta['notables'] = [
        {'lat': -76.052, 'lon': 118.378, 'valor': 4757, 'clave': 'grueso',
         'es': 'Hielo más grueso de la Antártica: 4.757 m (cañón sin nombre)',
         'en': 'Thickest ice in Antarctica: 4,757 m (unnamed canyon)'},
        {'lat': round(float(la[i]), 3), 'lon': round(float(lo[i]), 3), 'valor': -2973, 'clave': 'profundo',
         'es': 'Lecho más profundo bajo el hielo asentado: −2.973 m (glaciar Byrd; ubicación aproximada)',
         'en': 'Deepest bed beneath grounded ice: −2,973 m (Byrd Glacier; approximate location)'},
    ]
    print('lecho mínimo zona Byrd en grilla 5 km:', float(bed[i]), 'en', meta['notables'][1]['lat'], meta['notables'][1]['lon'])
    (DATA / 'bedmap3_png.json').write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main()
