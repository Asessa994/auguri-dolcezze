#!/usr/bin/env python3
"""Build the self-contained greeting without third-party dependencies."""
import argparse
import base64
import html
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]


def build(site_url=None, output=None):
    settings = json.loads((ROOT / 'project.json').read_text(encoding='utf-8'))
    site_url = (site_url if site_url is not None else settings.get('site_url', '')).strip()
    if site_url:
        parsed = urlparse(site_url)
        if parsed.scheme not in ('http', 'https') or not parsed.netloc or parsed.query or parsed.fragment:
            raise ValueError('site_url deve essere un URL HTTP(S) completo, senza query o frammenti.')
        site_url = site_url.rstrip('/') + '/'
    target = Path(output).resolve() if output else ROOT
    target.mkdir(parents=True, exist_ok=True)
    page = (ROOT / 'src/index.template.html').read_text(encoding='utf-8')
    page = page.replace('{{STYLES}}', (ROOT / 'src/styles.css').read_text(encoding='utf-8'))
    page = page.replace('{{SCRIPT}}', (ROOT / 'src/app.js').read_text(encoding='utf-8'))
    manifest = json.loads((ROOT / 'src/assets.json').read_text(encoding='utf-8'))
    external = []
    for path, item in manifest.items():
        if item.get('inline', True) is False:
            # File pesanti non necessari alla prima apertura (musica): restano esterni.
            page = page.replace('{{FILE:' + path + '}}', path)
            external.append(path)
            continue
        data = (ROOT / path).read_bytes()
        uri = 'data:' + item['mime'] + ';base64,' + base64.b64encode(data).decode('ascii')
        page = page.replace('{{ASSET:' + path + '}}', uri)
    page = page.replace('{{SITE_URL}}', html.escape(site_url, quote=True))
    page = page.replace('{{OG_IMAGE}}', html.escape(site_url + 'assets/anteprima.jpg', quote=True))
    if not site_url:
        page = re.sub(r'<meta property="og:url" content="">', '', page)
    if re.search(r'\{\{(?:ASSET:|FILE:|STYLES|SCRIPT|SITE_URL|OG_IMAGE)', page):
        raise ValueError('Il modello contiene un segnaposto non risolto.')
    (target / 'index.html').write_text(page, encoding='utf-8')
    (target / '.nojekyll').write_text('', encoding='utf-8')
    if target != ROOT:
        (target / 'assets').mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / 'assets/anteprima.jpg', target / 'assets/anteprima.jpg')
        shutil.copytree(ROOT / 'assets/fonts/licenses', target / 'assets/fonts/licenses', dirs_exist_ok=True)
        for path in external:
            (target / path).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / path, target / path)
    print(f'Pronto: {target / "index.html"} ({len(page.encode("utf-8")):,} byte)')
    print('Anteprima sociale:', site_url or 'URL da impostare alla pubblicazione')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site-url', help='URL definitivo della pagina, compresa la cartella del repository.')
    parser.add_argument('--output', help='Cartella di pubblicazione; predefinita: radice del progetto.')
    args = parser.parse_args()
    build(args.site_url, args.output)
