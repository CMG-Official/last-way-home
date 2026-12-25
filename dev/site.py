# packs the game as a standalone website: site/ and last-way-home-site.zip
import zipfile, os, shutil
for d in ['css', 'js', 'tex']: shutil.copytree(d, 'site/' + d, dirs_exist_ok=True)
b = open('index.html').read(); i = b.index('<canvas id="view">'); d = "Live on a moving train, keep it running, and get home before the nights get you. A first-person survival game in the browser."
open('site/index.html', 'w').write(f'<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="description" content="{d}">\n<meta property="og:title" content="Last way home">\n<meta property="og:description" content="{d}">\n' + b[:i] + '</head><body>\n' + b[i:] + '</body></html>\n')
with zipfile.ZipFile('last-way-home-site.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for r, _, fs in os.walk('site'):
        for f in fs: p = os.path.join(r, f); z.write(p, os.path.relpath(p, 'site'))
print('ok')
