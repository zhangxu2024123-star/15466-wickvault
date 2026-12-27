"""Run from the package root. No game state is set via the driver."""
import subprocess,json,sys,threading,hashlib,functools,os
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
root=Path(__file__).resolve().parents[1]
pid='15466'
shots=root/'renders'
shots.mkdir(exist_ok=True)
log=[]
errors=[]
checklist=[]
def check(name,value):
 print(('PASS' if value else 'FAIL'),name,flush=True)
 checklist.append({'test':name,'ok':bool(value)})
 if not value:raise AssertionError(name)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def run(browser):
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root/'reference/build/web-desktop')))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 t=browser.new_page(viewport=dict(width=1280,height=720),device_scale_factor=1)
 t.on('pageerror',lambda m:errors.append(str(m)))
 def console(m):
  print(m.type,m.text[:360])
  if m.type=='error':errors.append(m.text)
 t.on('console',console)
 t.goto('http://127.0.0.1:%d/?proof'%server.server_port)
 t.wait_for_function('()=>window.__proof?.state().renderCount>0')
 state=lambda:t.evaluate('()=>window.__proof.state()')
 def disp():
  t.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
 def snap():
  s=state()
  name=s['shot']
  path=shots/(str(len(log)+1).zfill(2)+'_'+name+'.png')
  disp()
  t.screenshot(path=str(path))
  with Image.open(path) as im:
   assert im.size==(1280,720) and max(ImageStat.Stat(im.convert('RGB')).stddev)>8
  print(path.name,json.dumps(s,ensure_ascii=False))
  log.append(dict(file=path.name,state=s,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
 def go(n=1,mode='keys',keys=None):
  s=t.evaluate('args=>window.__proof.advance(...args)',[n,mode,[a['state']['shot'] for a in log],keys or []])
  t.wait_for_function('v=>window.__proof.state().renderCount>v',arg=s['renderCount'],timeout=7000)
  return state()
 def key(k):
  t.keyboard.press(k)
  return go()
 check('Main scene opens at title',state()['phase']=='title')
 check('WebGL canvas native 1280x720',t.evaluate('()=>{let c=document.querySelector("canvas");return c.width===1280&&c.height===720&&!!(c.getContext("webgl2")||c.getContext("webgl"))}'))
 print('GPU',t.evaluate('()=>{let c=document.querySelector("canvas"),g=c.getContext("webgl2")||c.getContext("webgl"),x=g.getExtension("WEBGL_debug_renderer_info");return x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):"unavailable"}'))
 snap()
 t.evaluate('()=>window.__proof.live(true)')
 t.keyboard.press('Enter')
 t.wait_for_function('()=>window.__proof.state().phase!=="title"')
 t.evaluate('()=>window.__proof.live(false)')
 check('Live Enter received in Cocos update',state()['phase'] not in ['title','win','lose'])
 if pid=='15453':
  key('Enter')
  go(143)
  check('Fight starts after selection',state()['phase']=='fight')
  initial=state()['x']
  t.keyboard.down('d'); moved=go(8);t.keyboard.up('d')
  check('Advance from left corner',moved['x']>initial)
 elif pid=='15466':
  initial=state()['turn']
  check('Wait consumes one turn',key('f')['turn']==initial+1)
 else:
  initial=state()['x']
  t.keyboard.down('ArrowRight');moved=go(18)
  check('Direction input changes x',moved['x']>initial)
  t.keyboard.up('ArrowRight')
  y=moved['y']
  key('Space');jump=go(6)
  check('Vertical action changes height',jump['y']!=y)
  t.keyboard.down('ArrowRight')
 for _ in range(120):
  s=key('f') if pid=='15466' else go(1200)
  if s['phase'] in ['lose','win']:break
 t.keyboard.up('ArrowRight')
 print('Unsafe route',s)
 check('No defense / unsafe movement loses',s['phase']=='lose')
 snap()
 check('Keyboard R resets defeat',key('r')['phase']=='title')
 go()
 seen={'title','lose'}
 runs=json.loads(subprocess.check_output(['node','--no-warnings','--experimental-strip-types','tools/replay.mjs'],cwd=root))
 held=set()
 events=0
 for run in runs:
  keys=set(run['keys'])
  for k in sorted(held-keys):
   t.keyboard.up(k)
   events+=1
  for k in sorted(keys-held):
   t.keyboard.down(k)
   events+=1
  held=keys
  s=t.evaluate('n=>window.__proof.advance(n,"keys")',run['n'])
  if run['shot']:
   assert run['shot']==s['shot'],(run,s)
   t.wait_for_function('v=>window.__proof.state().renderCount>v',arg=s['renderCount'])
   snap();seen.add(s['shot'])
 for k in sorted(held):t.keyboard.up(k)
 print('Playwright key transitions',events,'batches',len(runs))
 check('Keyboard replay has sustained interaction',events>40)
 check('Automatic input route wins',s['phase']=='win')
 check('Scoring is positive',s['score']>0)
 if pid in ('15442','15443'):check('All five stages and 5 min simulated play',s['stage']==5 and s['ticks']>=18000)
 if pid=='15453':check('Best of three and special',s['wins'][0]==2 and 'special' in seen)
 if pid=='15466':check('Six floors and boss',s['floor']==6 and 'boss' in seen)
 check('Keyboard R resets victory',key('r')['phase']=='title')
 check('Distinct nonempty screenshot set',len({r['sha256'] for r in log})==len(log)>=7)
 check('No browser errors',not errors)
 t.close();server.shutdown()
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True)
 print('Edge',b.version)
 run(b)
 b.close()
(root/'tests/browser.json').write_text(json.dumps(dict(checks=checklist,screens=log,errors=errors),indent=2,ensure_ascii=False),encoding='utf8')
print(json.dumps(dict(passed=sum(x['ok'] for x in checklist),total=len(checklist))))
