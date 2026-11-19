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
css = re.sub(r'@import[^;]+;', '', (root / css_name).read_text())
html = html.replace(f'<link rel="stylesheet" href="./{css_name}">', '<style>' + css + '</style>')
html = html.replace(f'src="./{entry}"', 'src="' + module_uri(entry) + '"')
html = html.replace('href="./" aria-label="Hodu 홈"', 'href="#" onclick="location.reload();return false;" aria-label="Hodu 홈"')
version = '18'
html = html.replace('<title>Hodu · 우리 팀의 첫 경기</title>', '<title>Hodu · Playable demo · v' + version + '</title>')
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(html)
print(f'Packaged v{version}: {len(modules)} modules, {len(html.encode())} bytes → {args.output}')
