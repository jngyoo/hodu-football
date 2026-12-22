"""Package the current playable demo as one HTML file, without an HTTP server."""
import argparse
import base64
import re
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('output', type=Path)
parser.add_argument('--entry', default='team.html', choices=['team.html','practice.html'])
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent / 'dist'
modules = {}

def module_uri(name):
    if name in modules:
        return modules[name]
    source = (root / name).read_text()
    def resolve(match):
        dependency = str(Path(name).parent / match.group(1))
        return 'from ' + repr(module_uri(dependency))
    source = re.sub(r"from\s+['\"](\.[^'\"]+)['\"]", resolve, source)
    modules[name] = 'data:text/javascript;base64,' + base64.b64encode(source.encode()).decode()
    return modules[name]

html = (root / args.entry).read_text()
css_name = re.search(r'<link rel="stylesheet" href="\./([^"]+)">', html).group(1)
entry = re.search(r'<script type="module" src="\./([^"]+)">', html).group(1)
# Both entry stylesheets put their external font import on its own line.
# The URL contains semicolons between font weights.
css = ''.join(line for line in (root / css_name).read_text().splitlines(keepends=True)
              if not line.lstrip().startswith('@import '))
html = html.replace(f'<link rel="stylesheet" href="./{css_name}">', '<style>' + css + '</style>')
html = html.replace(f'src="./{entry}"', 'src="' + module_uri(entry) + '"')
# A standalone scene has no sibling home page. Restart this file from its home links.
html = html.replace('href="./"', 'href=""')
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(html)
print(f'Packaged {args.entry}: {len(modules)} modules, {len(html.encode())} bytes → {args.output}')
