import json,shutil,hashlib,subprocess,zipfile,os,tempfile,sys,socket
from pathlib import Path
r=Path(__file__).resolve().parents[1];out=Path(os.environ.get('PROJECTEN_RELEASE_DIR',str(r/'releases')));v=json.loads((r/'package.json').read_text())['version']
if sys.platform=='darwin' and socket.gethostname().lower()=='erwins-mac-mini.home':
 sys.path.insert(0,str(Path.home()/'Documents/Codex/2026-07-24/dit-is-de-vaste-chief-taak/scripts/opslagwerkruimte'))
 from build_guard import protect_build
 out=protect_build(out,task='projecten-uitgave',estimated_bytes=2_000_000_000)
out.mkdir(parents=True,exist_ok=True)
zipname=out/f'projecten-{v}-mac-arm64-proef.zip'
with tempfile.TemporaryDirectory(dir=out) as stage:
 folder=Path(stage)/'Projecten'
 folder.mkdir()
 (folder/"Programma's").symlink_to('/Applications',target_is_directory=True)
 subprocess.run(['/bin/cp','-cR',str(Path(os.environ.get('PROJECTEN_DIST_DIR',str(r/'dist')))/'Projecten.app'),str(folder/'Projecten.app')],check=True)
 shutil.copy2(r/'lees-dit-eerst.txt',folder/'lees-dit-eerst.txt')
 candidate=Path(stage)/zipname.name
 subprocess.run(['ditto','-c','-k','--sequesterRsrc','--keepParent',str(folder),str(candidate)],check=True)
 with zipfile.ZipFile(candidate) as z:
  assert {n.split('/')[1] for n in z.namelist() if n.startswith('Projecten/') and n!='Projecten/'}=={'Projecten.app',"Programma's",'lees-dit-eerst.txt'}
  assert z.read("Projecten/Programma's")==b'/Applications'
 candidate.replace(zipname)
source=out/'werkplaats-projecten';source.mkdir(exist_ok=True)
allowed=['content','assets','scripts','test','main.cjs','store.cjs','window-preload.cjs','window-controls.cjs','permission.cjs','gh-auth.cjs','privefeedback-server.cjs','tool-updates.cjs','tool-config.json','package.json','README.md','CHANGELOG.md','lees-dit-eerst.txt','LICENSE','MERKEN.md','THIRD-PARTY-NOTICES.md','ELECTRON-LICENSE','CHROMIUM-LICENSES.html','GH-LICENSE']
for name in allowed:
 src=r/name;dest=source/name
 if name=='CHROMIUM-LICENSES.html' and not src.exists():src=Path(os.environ['ELECTRON_APP']).parent/'LICENSES.chromium.html'
 if src.is_dir():shutil.copytree(src,dest,dirs_exist_ok=True)
 else:shutil.copy2(src,dest)
(source/'.gitignore').write_text('node_modules/\ndist/\nbin/\n.DS_Store\ncontrole/\n')
sourcezip=out/f'projecten-{v}-bron.zip'
with zipfile.ZipFile(sourcezip,'w',zipfile.ZIP_DEFLATED) as z:
 for p in source.rglob('*'):
  if p.is_file():z.write(p,'werkplaats-projecten/'+str(p.relative_to(source)))
for p in [zipname,sourcezip]:
 digest=hashlib.sha256(p.read_bytes()).hexdigest();p.with_suffix(p.suffix+'.sha256.txt').write_text(digest+'  '+p.name+'\n');print(p.name,p.stat().st_size,digest)
