"""Build one portable offline document using only the Python standard library."""
import sys, re
from pathlib import Path
root=Path(__file__).resolve().parent
site=root/'dist'
def as_script(m):
    source=(site/m[1]).read_text(encoding='utf-8')
    # HTML parsers treat end tags in JS strings as the end of an inline script.
    return '<script>\n'+re.sub('</script', lambda x:'<\\/script',source,flags=re.I)+'\n</script>'
style=(site/'src/studio.css').read_text(encoding='utf-8')
doc=(site/'index.html').read_text(encoding='utf-8').replace('<link rel="stylesheet" href="src/studio.css">','<style>'+style+'</style>')
# Skip hosted icons in the single-file export.
doc=re.sub(r'<link rel="(?:apple-touch-icon|icon)"[^>]*>\n?', '', doc)
doc=re.sub('<script src="([^"]+)"></script>',as_script,doc)
for file in ['vendor/README.md','vendor/LICENSE-APACHE-2.0.txt']:
    doc=doc.replace('</head>','<script type="text/plain" data-license="'+file+'">\n'+(root/file).read_text(encoding='utf-8')+'\n</script>\n</head>')
out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'HandEcho.html'
if site.resolve() in out.resolve().parents:
    sys.exit('dist/ already contains the site. Choose an export path outside dist/.')
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(doc,encoding='utf-8')
print(out, out.stat().st_size)
