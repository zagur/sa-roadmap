from html.parser import HTMLParser
from pathlib import Path
from html import escape
from base64 import b64decode
from hashlib import sha256
import re
import sys

root = Path(__file__).resolve().parents[1]
if len(sys.argv) != 2:
    raise SystemExit('Usage: python scripts/extract_material.py path/to/source.html')
source = Path(sys.argv[1])
target = root / 'public/materials/content.html'

class Extractor(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.depth = 0
        self.active = False
        self.skip = 0
        self.parts = []
        self.span_tags = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if not self.active and tag == 'div' and 'doc-content' in attributes.get('class', ''):
            self.active = True
            self.depth = 1
            return
        if not self.active:
            return
        if tag in ('script', 'style', 'iframe'):
            self.skip += 1
        if self.skip:
            return
        if tag == 'div':
            self.depth += 1
        allowed = {'href', 'src', 'alt', 'title', 'id', 'colspan', 'rowspan', 'start'}
        clean = []
        for key, value in attrs:
            if key not in allowed or value is None:
                continue
            if key == 'src' and value.startswith('data:'):
                embedded = re.fullmatch(r'data:image/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/=]+)', value)
                if not embedded:
                    continue
                image = b64decode(embedded.group(2), validate=True)
                extension = 'jpg' if embedded.group(1) == 'jpeg' else embedded.group(1)
                filename = f'embedded-{sha256(image).hexdigest()[:16]}.{extension}'
                (target.parent / filename).write_bytes(image)
                value = './' + filename
            if key in ('href', 'src') and not (value.startswith(('./Учебный материал - master_files/', 'https://', 'http://', '#'))):
                if key != 'src' or not value.startswith('./embedded-'):
                    continue
            clean.append(f' {key}="{escape(value, quote=True)}"')
        if tag == 'span':
            style = attributes.get('style', '')
            output_tag = 'strong' if re.search(r'font-weight\s*:\s*(700|bold)', style) else 'em' if 'font-style:italic' in style else 'span'
            self.span_tags.append(output_tag)
            tag = output_tag
        if tag in ('p', 'h1', 'h2', 'h3', 'h4', 'span', 'div', 'ol', 'ul', 'li', 'a', 'img', 'br', 'table', 'tbody', 'thead', 'tr', 'td', 'th', 'strong', 'em', 'sup', 'sub', 'hr'):
            self.parts.append(f'<{tag}{"".join(clean)}>')

    def handle_endtag(self, tag):
        if not self.active:
            return
        if self.skip:
            if tag in ('script', 'style', 'iframe'):
                self.skip -= 1
            return
        if tag == 'div':
            self.depth -= 1
            if self.depth == 0:
                self.active = False
                return
        if tag == 'span' and self.span_tags:
            tag = self.span_tags.pop()
        if tag in ('p', 'h1', 'h2', 'h3', 'h4', 'span', 'div', 'ol', 'ul', 'li', 'a', 'table', 'tbody', 'thead', 'tr', 'td', 'th', 'strong', 'em', 'sup', 'sub'):
            self.parts.append(f'</{tag}>')

    def handle_data(self, data):
        if self.active and not self.skip:
            clean = re.sub('[💡😀😃😄]', '', data).replace('⚠️', 'Важно: ').replace('⚠', 'Важно: ').replace('❗', 'Важно: ')
            self.parts.append(escape(clean))

    def handle_entityref(self, name):
        if self.active and not self.skip:
            self.parts.append(f'&{name};')

    def handle_charref(self, name):
        if self.active and not self.skip:
            self.parts.append(f'&#{name};')

parser = Extractor()
parser.feed(source.read_text(encoding='utf-8'))
target.write_text(''.join(parser.parts), encoding='utf-8')
print(f'Extracted {len(parser.parts)} fragments, {target.stat().st_size} bytes')
