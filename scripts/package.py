import json,shutil,hashlib,subprocess,zipfile,os
from pathlib import Path
r=Path(__file__).resolve().parents[1];out=Path(os.environ.get('PROJECTEN_RELEASE_DIR',str(r/'releases')));v=json.loads((r/'package.json').read_text())['version']
folder=out/'Projecten';folder.mkdir(parents=True,exist_ok=True)
link=folder/"Programma’s"
if not link.is_symlink():link.symlink_to("/Applications",target_is_directory=True)
if (folder/'Projecten.app').exists():shutil.rmtree(folder/'Projecten.app')
subprocess.run(['ditto',str(r/'dist/Projecten.app'),str(folder/'Projecten.app')],check=True)
for name in ['README.md','lees-dit-eerst.txt','LICENSE','MERKEN.md','THIRD-PARTY-NOTICES.md','ELECTRON-LICENSE','CHROMIUM-LICENSES.html','GH-LICENSE']:
 shutil.copy2(r/name,folder/name)
zipname=out/f'projecten-{v}-mac-arm64-proef.zip';zipname.unlink(missing_ok=True)
subprocess.run(['ditto','-c','-k','--sequesterRsrc','--keepParent',str(folder),str(zipname)],check=True)
source=out/'werkplaats-projecten';source.mkdir(exist_ok=True)
allowed=['content','assets','scripts','test','main.cjs','store.cjs','window-preload.cjs','window-controls.cjs','permission.cjs','gh-auth.cjs','privefeedback-server.cjs','tool-updates.cjs','tool-config.json','package.json','README.md','lees-dit-eerst.txt','LICENSE','MERKEN.md','THIRD-PARTY-NOTICES.md','ELECTRON-LICENSE','CHROMIUM-LICENSES.html','GH-LICENSE']
for name in allowed:
 src=r/name;dest=source/name
 if src.is_dir():shutil.copytree(src,dest,dirs_exist_ok=True)
 else:shutil.copy2(src,dest)
(source/'.gitignore').write_text('node_modules/\ndist/\nbin/\n.DS_Store\ncontrole/\n')
sourcezip=out/f'projecten-{v}-bron.zip'
with zipfile.ZipFile(sourcezip,'w',zipfile.ZIP_DEFLATED) as z:
 for p in source.rglob('*'):
  if p.is_file():z.write(p,'werkplaats-projecten/'+str(p.relative_to(source)))
for p in [zipname,sourcezip]:
 digest=hashlib.sha256(p.read_bytes()).hexdigest();p.with_suffix(p.suffix+'.sha256.txt').write_text(digest+'  '+p.name+'\n');print(p.name,p.stat().st_size,digest)
