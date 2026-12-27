import subprocess as sp,sys,re,json,os,time,shutil
from pathlib import Path as P
root=P(__file__).resolve().parents[1]
def build(proj,record):
 exe=os.environ.get('CREATOR',r'E:\GPU6Tools\Creator388\CocosCreator.exe')
 args=[exe,'--project',str(proj),'--build','configPath='+str(proj/'web.json')]
 a=sp.run(args,stdout=sp.PIPE,stderr=sp.STDOUT,timeout=360)
 log=a.stdout.decode('utf8','replace')
 result=proj/'build/web-desktop'
 scene=next((s for s in (result/'assets/main/import').glob('*/*.json') if s.stem==json.loads((proj/'assets/Main.scene.meta').read_text())['uuid']),None)
 ident=next(x['__type__'] for x in json.loads((proj/'assets/Main.scene').read_text()) if not x['__type__'].startswith('cc.'))
 ok=any(ident in f.read_text() for f in (result/'assets/main/import').glob('*/*.json')) and a.returncode in [0,36] and 'build Task (web-desktop) Finished' in log
 print(proj.name, a.returncode,'scene script',ident, bool(ok),flush=True)
 record.parent.mkdir(parents=True,exist_ok=True)
 safe=re.sub(r'(?i)[A-Z]:[\\/]+Users[\\/]+[^\\/ \r\n"]+','%USERPROFILE%',log)
 safe=re.sub(r'(?i)^.*(?:access[_-]?token|authorization:|password=|appid:|cookie:|sessionid:|machineid:|uid:|@.+\.com).*$', '[omitted]',safe,flags=re.M)
 record.write_text(safe+'\nexit_code='+str(a.returncode)+'\n',encoding='utf8')
 if not ok: raise RuntimeError('see '+str(record))
if __name__=='__main__':
 for arg in sys.argv[1:]:
  p=(root/arg).resolve()
  build(p,root/'tests'/(p.name+'.log'))



