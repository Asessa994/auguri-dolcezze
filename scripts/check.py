#!/usr/bin/env python3
"""Check export integrity, local assets, fonts, media, and source references."""
import base64
from html.parser import HTMLParser
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
page = (ROOT / 'index.html').read_text(encoding='utf-8')
manifest = json.loads((ROOT / 'src/assets.json').read_text(encoding='utf-8'))
for path, item in manifest.items():
    if item.get('inline', True) is False:
        assert (ROOT / path).is_file(), f'File esterno mancante: {path}'
        assert f'"{path}"' in page, f'File esterno non collegato: {path}'
        continue
    data = (ROOT / path).read_bytes()
    expected = f'data:{item["mime"]};base64,' + base64.b64encode(data).decode('ascii')
    assert expected in page, f'Asset non incorporato: {path}'
assert not re.search(r'\{\{(?:ASSET:|FILE:|STYLES|SCRIPT|SITE_URL|OG_IMAGE)', page), 'Segnaposto non risolto'
assert 'halvedtoucan2.chatgpt.site' not in page, 'Riferimento alla vecchia pubblicazione'
assert (ROOT / 'assets/anteprima.jpg').read_bytes().startswith(b'\xff\xd8\xff'), 'Anteprima JPEG mancante'


class SourceChecker(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get('id'):
            assert attrs['id'] not in self.ids, f'ID sorgente duplicato: {attrs["id"]}'
            self.ids.add(attrs['id'])
        if tag in ('script', 'link'):
            ref = attrs.get('src') or attrs.get('href') or ''
            assert not ref.startswith(('http://', 'https://')), f'Dipendenza esterna: {ref}'


parser = SourceChecker()
parser.feed(page)
for required in ('app', 'book', 'env', 'letter', 'seal', 'prevBtn', 'nextBtn', 'santa-flight'):
    assert required in parser.ids, f'Elemento mancante: {required}'
inline = sum(1 for item in manifest.values() if item.get('inline', True) is not False)
print(f'Integrità verificata: {inline} asset incorporati, {len(manifest) - inline} esterni, ID univoci e nessuna dipendenza remota di esecuzione.')
