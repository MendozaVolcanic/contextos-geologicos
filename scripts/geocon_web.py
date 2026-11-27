"""Versión liviana para web de las capas antárticas que carga el visor SCAR Geoheritage.

Redondea coordenadas a 3 decimales (~100 m, de sobra a escala continental) y
escribe JSON compacto. Entrada: los GeoJSON que generan build_antartica_geocon.py
y el pipeline de SIMPLECODE. Salida: app/data/web/*.geojson (versionados).

Uso:  python scripts/geocon_web.py
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / 'app' / 'data'
SALIDA = DATA / 'web'
CAPAS = {
    'antartica_geocon.geojson': 'antartica_contextos.geojson',     # 9 GF del EG-GEOCON
    'antartica_simplecode.geojson': 'antartica_unidades.geojson',  # 21 clases GeoMAP
}


def redondear(c):
    if isinstance(c[0], (int, float)):
        return [round(c[0], 3), round(c[1], 3)]
    return [redondear(x) for x in c]


def sin_repetidos(anillo):
    out = [anillo[0]]
    for p in anillo[1:]:
        if p != out[-1]:
            out.append(p)
    return out if len(out) >= 4 else None


def limpiar(geom):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    nuevos = []
    for poly in polys:
        anillos = [sin_repetidos(a) for a in redondear(poly)]
        if anillos[0] is None:
            continue
        nuevos.append([a for a in anillos if a])
    return {'type': 'MultiPolygon', 'coordinates': nuevos}


def main():
    SALIDA.mkdir(exist_ok=True)
    for src, dst in CAPAS.items():
        d = json.loads((DATA / src).read_text(encoding='utf-8'))
        for f in d['features']:
            f['geometry'] = limpiar(f['geometry'])
        txt = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
        (SALIDA / dst).write_text(txt, encoding='utf-8')
        print(f'{dst}: {len(txt) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
