"""Build one portable offline document using only the Python standard library."""
import sys, re
from pathlib import Path
root=Path(__file__).resolve().parent
def as_script(m):
    source=(root/m[1]).read_text()
    # HTML parsers treat end tags in JS strings as the end of an inline script.
    return '<script>\n'+re.sub('</script', lambda x:'<\\/script',source,flags=re.I)+'\n</script>'
style=(root/'src/studio.css').read_text()
doc=(root/'index.html').read_text().replace('<link rel="stylesheet" href="src/studio.css">','<style>'+style+'</style>')
doc=re.sub('<script src="([^"]+)"></script>',as_script,doc)
for file in ['vendor/README.md','vendor/LICENSE-APACHE-2.0.txt']:
    doc=doc.replace('</head>','<script type="text/plain" data-license="'+file+'">\n'+(root/file).read_text()+'\n</script>\n</head>')
out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'HandEcho.html'
out.write_text(doc,encoding='utf-8')
print(out, out.stat().st_size)
