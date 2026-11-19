"""Package the current playable demo as one HTML file, without an HTTP server."""
import argparse
import base64
import re
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('output', type=Path)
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

html = (root / 'index.html').read_text()
css = re.sub(r'@import[^;]+;', '', (root / 'style.css').read_text())
html = html.replace('<link rel="stylesheet" href="./style.css">', '<style>' + css + '</style>')
html = html.replace('src="./game.js"', 'src="' + module_uri('game.js') + '"')
html = html.replace('href="./" aria-label="Hodu 홈"', 'href="#" onclick="location.reload();return false;" aria-label="Hodu 홈"')
version = re.search(r'FIRST TOUCHDOWN · (\d+)', html).group(1)
html = html.replace('<title>Hodu · First Day</title>', '<title>Hodu · Playable demo · v' + version + '</title>')
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(html)
print(f'Packaged v{version}: {len(modules)} modules, {len(html.encode())} bytes → {args.output}')
