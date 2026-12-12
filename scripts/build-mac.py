#!/usr/bin/env python3
import os,subprocess,shutil,plistlib,json,hashlib,struct
from pathlib import Path
root=Path(__file__).resolve().parents[1];version=json.loads((root/'package.json').read_text())['version'];dist=root/'dist';dist.mkdir(exist_ok=True)
runtime=Path(os.environ.get('ELECTRON_APP',str(root/'node_modules/electron/dist/Electron.app')))
if not runtime.is_dir():raise SystemExit('Electron ontbreekt. Voer eerst npm install uit. Zie README.md.')
app=dist/'Projecten.app'
if app.exists():shutil.rmtree(app)
subprocess.run(['ditto',str(runtime),str(app)],check=True)
resources=app/'Contents/Resources';shutil.rmtree(resources/'app',ignore_errors=True)
(resources/'default_app.asar').unlink(missing_ok=True)
explicit=['main.cjs','store.cjs','window-preload.cjs','window-controls.cjs','permission.cjs','gh-auth.cjs','privefeedback-server.cjs','tool-updates.cjs','tool-config.json','package.json','content','LICENSE','MERKEN.md','THIRD-PARTY-NOTICES.md','ELECTRON-LICENSE','CHROMIUM-LICENSES.html','GH-LICENSE']
for name in explicit:
 src=root/name;dest=resources/'app'/name
 if name=='CHROMIUM-LICENSES.html' and not src.exists():src=runtime.parent/name.replace('CHROMIUM-LICENSES.html','LICENSES.chromium.html')
 if not src.exists():raise SystemExit('Ontbrekend distributiebestand: '+name)
 dest.parent.mkdir(parents=True,exist_ok=True)
 if src.is_dir():shutil.copytree(src,dest)
 else:shutil.copy2(src,dest)
# GitHub CLI is alleen nodig voor optionele Feedback en Updates.
gh=Path(os.environ.get('GH_BINARY',str(root/'bin/gh')))
if not gh.is_file():raise SystemExit('GitHub CLI ontbreekt: zet de officiële arm64-uitgave in bin/gh of stel GH_BINARY in.')
(resources/'app/bin').mkdir(exist_ok=True);shutil.copy2(gh,resources/'app/bin/gh')
iconset=root/'assets/projecten.iconset';iconset.mkdir(exist_ok=True)
for size in [16,32,128,256,512]:
 for scale in [1,2]:
  out=iconset/('icon_'+str(size)+'x'+str(size)+('@2x' if scale==2 else '')+'.png')
  subprocess.run(['sips','-z',str(size*scale),str(size*scale),str(root/'assets/projecten.png'),'--out',str(out)],check=True,stdout=subprocess.DEVNULL)
chunks=[]
for tag,name in [('icp4','icon_16x16.png'),('icp5','icon_32x32.png'),('icp6','icon_32x32@2x.png'),('ic07','icon_128x128.png'),('ic08','icon_256x256.png'),('ic09','icon_512x512.png'),('ic10','icon_512x512@2x.png')]:
 data=(iconset/name).read_bytes();chunks.append(tag.encode()+struct.pack('>I',len(data)+8)+data)
data=b''.join(chunks);(resources/'projecten.icns').write_bytes(b'icns'+struct.pack('>I',len(data)+8)+data)
p=app/'Contents/Info.plist';data=plistlib.loads(p.read_bytes());data.update(CFBundleName='Projecten',CFBundleDisplayName='Projecten',CFBundleIdentifier='nl.fastmovingtargets.tool.projecten',CFBundleVersion=version,CFBundleShortVersionString=version,CFBundleIconFile='projecten.icns');p.write_bytes(plistlib.dumps(data))
for p in (app/'Contents/Frameworks').glob('*.app/Contents/Info.plist'):
 data=plistlib.loads(p.read_bytes());data['CFBundleIdentifier']='nl.fastmovingtargets.tool.projecten.'+p.parents[1].stem.lower().replace(' ','-').replace('(','').replace(')','');p.write_bytes(plistlib.dumps(data))
subprocess.run(['codesign','--force','--deep','--sign','-',str(app)],check=True)
subprocess.run(['codesign','--verify','--deep','--strict',str(app)],check=True)
print(app)
