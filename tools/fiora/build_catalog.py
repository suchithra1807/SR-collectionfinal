"""Build the SR FIORA product display for the website.

Reads tools/fiora/products.json, converts each product photograph to a web-sized JPG, and writes
catalog.json. The website uses catalog.json as its fallback when the seller's designs cannot be
read from the database.

Usage
    python3 tools/fiora/build_catalog.py <source-folder> public/assets/fiora

<source-folder> holds the original photographs, in the folders named in products.json.
"""
import json
import os
import sys

from PIL import Image

MAX_SIDE = 1400   # longest side of a web image, in pixels
QUALITY = 88

HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
if len(args) != 2:
    raise SystemExit(__doc__)
SRC, OUT = args
os.makedirs(os.path.join(OUT, 'products'), exist_ok=True)

manifest = json.load(open(os.path.join(HERE, 'products.json')))
problems = []
catalog = {'collection': 'SR FIORA', 'materials': []}

for mat in manifest['materials']:
    designs_out = []
    for d in mat['designs']:
        products_out = []
        for i, p in enumerate(d['products'], start=1):
            src = os.path.join(SRC, p['file'])
            if not os.path.exists(src):
                problems.append(f'missing photograph: {p["file"]}')
                continue
            img = Image.open(src).convert('RGB')
            if max(img.size) > MAX_SIDE:
                scale = MAX_SIDE / max(img.size)
                img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
            pid = f"{d['id']}-p{i:02d}"
            rel = f'products/{pid}.jpg'
            img.save(os.path.join(OUT, rel), quality=QUALITY, optimize=True)
            products_out.append({'id': pid, 'name': p['name'], 'image': rel, 'width': img.width, 'height': img.height})
        designs_out.append({'id': d['id'], 'name': d['name'], 'products': products_out})
    catalog['materials'].append({'id': mat['id'], 'label': mat['label'], 'designs': designs_out})

if problems:
    raise SystemExit('CATALOGUE CHECK FAILED:\n' + '\n'.join(problems))

with open(os.path.join(OUT, 'catalog.json'), 'w') as f:
    json.dump(catalog, f, indent=2)

total = sum(len(d['products']) for m in catalog['materials'] for d in m['designs'])
print(f'catalogue written: {total} products across {sum(len(m["designs"]) for m in catalog["materials"])} designs')
