import threading,functools
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True)
 for name in ['starter','reference']:
  h=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root/name/'build/web-desktop')))
  threading.Thread(target=h.serve_forever,daemon=True).start()
  t=b.new_page(viewport={'width':1280,'height':720})
  errors=[];logs=[]
  t.on('pageerror',lambda x:errors.append(str(x)))
  t.on('console',lambda m:(logs.append(m.text),print(m.type,m.text[:200])))
  t.goto('http://127.0.0.1:%d/'%h.server_port)
  t.wait_for_function('()=>!!document.querySelector("canvas")')
  t.wait_for_timeout(3800)
  assert t.evaluate('()=>window.__proof===undefined')
  if name=='starter':assert 'Workshop ready' in logs
  for n in ['open','enter'] if name=='reference' else ['open']:
   if n=='enter':
    t.keyboard.press('Enter');t.wait_for_timeout(600)
   target=root/'tests'/(name+'-'+n+'.png')
   t.screenshot(path=str(target))
   with Image.open(target) as im:
    assert im.size==(1280,720) and max(ImageStat.Stat(im.convert('RGB')).stddev)>3
   print('PASS',name,n,'normal WebGL page',im.size)
  if name=='reference':assert (root/'tests/reference-open.png').read_bytes()!=(root/'tests/reference-enter.png').read_bytes()
  assert not errors,errors
  t.close();h.shutdown()
 b.close()
