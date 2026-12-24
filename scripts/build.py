from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
def read(path):return (root/path).read_text(encoding='utf8')
snapshot=read('data/live.json')
assert any(s.get('items') for s in json.loads(snapshot)['sources'])
page=read('template.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
scripts='<script type="application/json" id="snapshot">'+snapshot.replace('<',r'\u003c')+'</script><script>\n(()=>{\n'+read('app.js')+'\n})()\n</script>'
(root/'index.html').write_text(page.replace('<script src="app.js"></script>',scripts),encoding='utf8')
