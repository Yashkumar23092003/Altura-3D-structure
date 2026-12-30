"""Pulls the columns and shear walls (solid black fills) out of the drawing PDFs.
Run after updating assets/:  python3 scripts/extract-columns.py   (needs PyMuPDF)
Coordinates are PDF points x (1623 / 842), the same units as src/data/plans.js."""
import json
import fitz

K = 1623 / 842
SHEETS = {
    'g': 'Gr Floor', 'f1': '1st Floor', 'f2': '2nd Floor', 'f3': '3rd Floor',
    'f4': '4th, 7th, 10th Floor', 'f5': '5th, 8th, 11th Floor', 'f6': '6th Floor',
    'f9': '9th Floor', 'f12': '12th Floor',
    'b1': 'Basement 1', 'b2': 'Basement 2', 'b3': 'Basement 3',
}

out = {}
for key, name in SHEETS.items():
    page = fitz.open(f'assets/Sahakar Cinemas - {name}.pdf')[0]
    rects = []
    for d in page.get_drawings():
        fill = d.get('fill')
        # curved outlines are revision clouds, not structure
        if fill is None or max(fill) > 0.15 or any(item[0] == 'c' for item in d['items']):
            continue
        r = d['rect'] * page.rotation_matrix
        r.normalize()
        w, h = r.width * K, r.height * K
        if min(w, h) < 6 or not 14 <= max(w, h) <= 130:
            continue
        box = [round(v * K) for v in r]
        if box not in rects:
            rects.append(box)
    if key == 'g':
        # C20's west end, shown blue on the sheet, is left out for the stair down to the basement
        rects = [[798, 1135, 858, 1141] if r == [767, 1135, 858, 1141] else r for r in rects]
    out[key] = sorted(rects, key=lambda a: (a[1], a[0]))
    print(key, len(rects))

with open('src/data/columns.json', 'w') as f:
    json.dump(out, f, separators=(',', ':'))
