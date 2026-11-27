"""Renderiza los GeoTIFF de BedMap3 (5 km, EPSG:3031) a PNG coloreados con relieve
sombreado, para superponerlos en el visor con L.Proj.imageOverlay.

georaster-layer-for-leaflet no funciona con el CRS polar de proj4leaflet
("Cannot read properties of null (reading 'reproj')"), así que el visor no
dibujaba los TIFF. Los PNG + los límites en metros (bedmap3_png.json) sí.

Uso:  python scripts/bedmap3_png.py
Requiere rasterio, numpy, Pillow.
"""
import json
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image

DATA = Path(__file__).resolve().parents[1] / 'app' / 'data'

# (valor, color). El lecho incluye batimetría: el corte de color va en el nivel del mar.
CAPAS = {
    'bed': {'sombra': True, 'paradas': [
        (-6000, '#08306b'), (-3000, '#2171b5'), (-1000, '#6baed6'), (-1, '#c6dbef'),
        (0, '#d9f0a3'), (500, '#fee391'), (1500, '#fe9929'), (2500, '#cc4c02'), (4000, '#67000d')]},
    'surface': {'sombra': True, 'paradas': [
        (0, '#f7fbff'), (500, '#c6dbef'), (1500, '#6baed6'), (2500, '#2171b5'), (4200, '#08306b')]},
    'thickness': {'sombra': False, 'paradas': [
        (0, '#fff7fb'), (500, '#d0d1e6'), (1500, '#74a9cf'), (3000, '#0570b0'), (4700, '#023858')]},
}


def hex_rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def colorear(z, paradas):
    vals = np.array([p[0] for p in paradas], float)
    cols = np.array([hex_rgb(p[1]) for p in paradas], float)
    rgb = np.stack([np.interp(z, vals, cols[:, i]) for i in range(3)], axis=-1)
    return rgb


def sombreado(z, celda, azimut=315, altura=45):
    gy, gx = np.gradient(z, celda)
    pend = np.pi / 2 - np.arctan(np.hypot(gx, gy) * 8)     # exageración vertical x8
    asp = np.arctan2(-gx, gy)
    az, alt = np.radians(azimut), np.radians(altura)
    s = np.sin(alt) * np.sin(pend) + np.cos(alt) * np.cos(pend) * np.cos(az - asp)
    return np.clip(s, 0, 1)


def main():
    meta = {}
    for clave, cfg in CAPAS.items():
        with rasterio.open(DATA / f'bedmap3_{clave}_5km.tif') as r:
            z = r.read(1).astype(float)
            nodata = r.nodata
            b = r.bounds
            celda = r.res[0]
        mask = z == nodata
        z_f = np.where(mask, np.nan, z)
        rgb = colorear(np.nan_to_num(z_f, nan=0), cfg['paradas'])
        if cfg['sombra']:
            relleno = np.where(mask, np.nanmedian(z_f), z_f)
            rgb *= (0.55 + 0.45 * sombreado(relleno, celda))[..., None]
        alfa = np.where(mask, 0, 255)
        img = np.dstack([np.clip(rgb, 0, 255), alfa]).astype(np.uint8)
        nombre = f'bedmap3_{clave}.png'
        Image.fromarray(img, 'RGBA').save(DATA / nombre, optimize=True)
        meta[clave] = {'png': f'data/{nombre}', 'bounds': [b.left, b.bottom, b.right, b.top],
                       'paradas': cfg['paradas']}
        print(nombre, (DATA / nombre).stat().st_size // 1024, 'KB')
    (DATA / 'bedmap3_png.json').write_text(json.dumps(meta, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
