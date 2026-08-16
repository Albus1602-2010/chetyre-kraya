"""Regenerates shared/ru-map.js from Natural Earth admin-1 boundaries.

Run it after changing the ZONES table below:  python3 tools/gen-map.py
The source geojson is downloaded once into tools/ and can be deleted afterwards.
"""
import json, math, os, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(HERE, 'ne_50m_admin_1_states_provinces.geojson')
OUT = os.path.join(ROOT, 'data', 'ru-map.js')
URL = ('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/'
       'geojson/ne_50m_admin_1_states_provinces.geojson')

if not os.path.exists(SRC):
    print('downloading Natural Earth admin-1 ...')
    urllib.request.urlretrieve(URL, SRC)

W=1600.0  # target width
PAD=12.0

# --- Albers equal-area conic, tuned for Russia ---
lat0, lon0 = 56.0, 100.0
lat1, lat2 = 52.0, 64.0
r=math.radians
n=(math.sin(r(lat1))+math.sin(r(lat2)))/2.0
C=math.cos(r(lat1))**2 + 2*n*math.sin(r(lat1))
rho0=math.sqrt(C-2*n*math.sin(r(lat0)))/n

def project(lon, lat):
    if lon < -20: lon += 360.0      # Chukotka across the 180th meridian
    theta = n*r(lon-lon0)
    rho = math.sqrt(C-2*n*math.sin(r(lat)))/n
    x = rho*math.sin(theta)
    y = rho*math.cos(theta) - rho0
    return x, y

def rings(geom):
    t=geom['type']; c=geom['coordinates']
    if t=='Polygon': return c
    out=[]
    for poly in c: out.extend(poly)
    return out

def rdp(pts, eps):
    if len(pts)<3: return pts
    dmax, idx = 0.0, 0
    (x1,y1),(x2,y2)=pts[0],pts[-1]
    dx,dy=x2-x1,y2-y1
    den=math.hypot(dx,dy)
    for i in range(1,len(pts)-1):
        x,y=pts[i]
        d = abs(dy*x-dx*y+x2*y1-y2*x1)/den if den else math.hypot(x-x1,y-y1)
        if d>dmax: dmax,idx=d,i
    if dmax>eps:
        return rdp(pts[:idx+1],eps)[:-1]+rdp(pts[idx:],eps)
    return [pts[0],pts[-1]]

# ---- zones: the four dining areas of the restaurant, as in КОНЦЕПЦИЯ.pdf ----
ZONES = {
 'siberia': ['RU-KR','RU-ARK','RU-MUR','RU-VLG','RU-KO','RU-NEN','RU-LEN','RU-SPE','RU-NGR','RU-PSK','RU-KGD',
             'RU-SVE','RU-CHE','RU-PER','RU-KGN','RU-TYU','RU-KHM','RU-YAN',
             'RU-AL','RU-ALT','RU-NVS','RU-TOM','RU-OMS','RU-KEM','RU-KYA','RU-KK','RU-TY','RU-IRK'],
 'east':    ['RU-SA','RU-KAM','RU-PRI','RU-KHA','RU-SAK','RU-MAG','RU-CHU','RU-AMU','RU-YEV','RU-BU','RU-ZAB'],
 'volga':   ['RU-TA','RU-BA','RU-CU','RU-ME','RU-MO','RU-UD','RU-NIZ','RU-SAM','RU-SAR','RU-ULY','RU-PNZ','RU-KIR','RU-ORE',
             'RU-MOS','RU-MOW','RU-VLA','RU-YAR','RU-KOS','RU-IVA','RU-TVE','RU-SMO','RU-KLU','RU-TUL','RU-RYA',
             'RU-BRY','RU-ORL','RU-KRS','RU-LIP','RU-TAM','RU-BEL','RU-VOR'],
 'south':   ['RU-KDA','RU-ROS','RU-VGG','RU-AST','RU-KL','RU-DA','RU-CE','RU-IN','RU-SE','RU-KB','RU-KC','RU-AD','RU-STA'],
}
CODE2ZONE={c:z for z,cs in ZONES.items() for c in cs}

# marker anchors (lon, lat) — placed by hand so the dots sit nicely
ANCHORS={
 'siberia': (88.0, 60.0),
 'east':    (137.0, 58.0),
 'volga':   (47.0, 55.5),
 'south':   (44.0, 44.6),
}

d=json.load(open(SRC))
feats=[f for f in d['features'] if f['properties'].get('admin')=='Russia']

# first pass: project everything, find bbox
projected=[]
minx=miny=1e9; maxx=maxy=-1e9
for f in feats:
    code=f['properties'].get('iso_3166_2')
    name=f['properties'].get('name_ru') or f['properties'].get('name')
    prs=[]
    for ring in rings(f['geometry']):
        pr=[project(lo,la) for lo,la in ring]
        prs.append(pr)
        for x,y in pr:
            minx=min(minx,x); maxx=max(maxx,x); miny=min(miny,y); maxy=max(maxy,y)
    projected.append((code,name,prs))

scale=(W-2*PAD)/(maxx-minx)
H=(maxy-miny)*scale+2*PAD

def to_screen(x,y):
    return ((x-minx)*scale+PAD, (y-miny)*scale+PAD)

EPS=0.55           # simplification tolerance in px
MIN_AREA=1.2       # drop islands smaller than this (px²)

def ring_area(p):
    a=0.0
    for i in range(len(p)):
        x1,y1=p[i]; x2,y2=p[(i+1)%len(p)]
        a+=x1*y2-x2*y1
    return abs(a)/2.0

def fmt(v): return ('%.1f'%v).rstrip('0').rstrip('.')

regions=[]
for code,name,prs in projected:
    subpaths=[]
    for ring in prs:
        pts=[to_screen(x,y) for x,y in ring]
        if ring_area(pts)<MIN_AREA: continue
        pts=rdp(pts,EPS)
        if len(pts)<3: continue
        s='M'+' '.join('%s %s'%(fmt(x),fmt(y)) for x,y in pts)+'Z'
        subpaths.append((ring_area(pts),s))
    if not subpaths: continue
    subpaths.sort(reverse=True, key=lambda t:t[0])
    regions.append({
        'code':code,
        'name':name,
        'zone':CODE2ZONE.get(code),
        'd':''.join(s for _,s in subpaths),
    })

anchors={z:[round(v,1) for v in to_screen(*project(*ll))] for z,ll in ANCHORS.items()}

payload={
  'width':round(W,1),
  'height':round(H,1),
  'regions':regions,
  'anchors':anchors,
}
js='// Generated from Natural Earth 50m admin-1 (public domain). Albers conic projection.\nwindow.RU_MAP = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n'
open(OUT,'w').write(js)
print('regions:',len(regions),'unzoned:',[r['code'] for r in regions if not r['zone']])
print('viewBox: 0 0 %.1f %.1f'%(W,H))
print('size: %.0f KB'%(len(js)/1024))
