#!/usr/bin/env python3
"""Génère la carte SVG des Pays de la Loire (fichier statique, aucune dépendance côté site).
Source : https://github.com/gregoiredavid/france-geojson (Licence Ouverte Etalab / IGN Admin Express).
Usage : python3 tools/build-map.py departements.geojson > assets/map-pdl.svgfrag
"""
import json, math, sys
data = json.load(open(sys.argv[1]))
LAT0 = 47.4
K = math.cos(math.radians(LAT0))
def proj(lon, lat): return (lon * K, -lat)
def area(ring):
    return abs(sum(ring[i][0]*ring[i+1][1]-ring[i+1][0]*ring[i][1] for i in range(-1,len(ring)-1)))/2
def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0]-a[0], b[1]-a[1]
    n = math.hypot(dx, dy) or 1e-12
    dmax, idx = 0, 0
    for i in range(1, len(pts)-1):
        d = abs(dy*(pts[i][0]-a[0]) - dx*(pts[i][1]-a[1]))/n
        if d > dmax: dmax, idx = d, i
    if dmax > eps:
        return rdp(pts[:idx+1], eps)[:-1] + rdp(pts[idx:], eps)
    return [a, b]
feats = []
for f in data['features']:
    polys = f['geometry']['coordinates'] if f['geometry']['type']=='MultiPolygon' else [f['geometry']['coordinates']]
    feats.append((f['properties']['code'], f['properties']['nom'], polys))
allp = [proj(*p) for _,_,polys in feats for poly in polys for p in poly[0]]
minx=min(p[0] for p in allp); maxx=max(p[0] for p in allp); miny=min(p[1] for p in allp); maxy=max(p[1] for p in allp)
W = 560; pad = 18
S = (W-2*pad)/(maxx-minx)
H = round((maxy-miny)*S + 2*pad)
def xy(lon, lat):
    x,y = proj(lon,lat); return ((x-minx)*S+pad, (y-miny)*S+pad)
out = {}
for code, nom, polys in feats:
    d = []
    for poly in polys:
        ring = [xy(*p) for p in poly[0]]
        if area(ring) < 14: continue   # ignore micro-îlots
        far = max(range(len(ring)), key=lambda i: (ring[i][0]-ring[0][0])**2 + (ring[i][1]-ring[0][1])**2)
        ring = rdp(ring[:far+1], 0.45)[:-1] + rdp(ring[far:], 0.45)
        d.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x,y in ring[:-1]) + 'Z')
    out[code] = (nom, ''.join(d))
cities = [
 # nom, lat, lon, taille(1 principale / 0 secondaire), ancrage, dx, dy
 ("Nantes",47.2184,-1.5536,1,"start",10,5),
 ("Angers",47.4784,-0.5632,1,"start",10,5),
 ("Le Mans",48.0061,0.1996,1,"start",10,5),
 ("Laval",48.0698,-0.7700,1,"end",-10,-6),
 ("La Roche-sur-Yon",46.6705,-1.4269,1,"start",10,5),
 ("Saint-|Nazaire",47.2733,-2.2137,1,"end",-6,30),
 ("Cholet",47.0606,-0.8797,1,"start",10,5),
 ("Saumur",47.2600,-0.0770,1,"start",10,15),
 ("Les Sables-|d'Olonne",46.4960,-1.7830,1,"end",-10,4),
 ("Château-Gontier",47.8286,-0.7040,0,"end",-9,4),
 ("La Baule",47.2864,-2.3903,0,"end",-9,-8),
 ("Sablé-sur-Sarthe",47.8400,-0.3350,0,"start",9,4),
 ("Fontenay-le-Comte",46.4667,-0.8000,0,"start",9,5),
 ("Challans",46.8450,-1.8780,0,"end",-9,4),
]
print(json.dumps({'W':W,'H':H,'depts':out,'cities':[(n,)+tuple(round(v,1) for v in xy(lon,lat))+(s,a,dx,dy) for n,lat,lon,s,a,dx,dy in cities]}, ensure_ascii=False))
