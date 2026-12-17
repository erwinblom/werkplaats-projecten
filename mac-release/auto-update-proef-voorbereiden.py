"""Maak twee geïsoleerde, nog te ondertekenen appkopieën voor de echte Mac-updateproef."""
from pathlib import Path
import json, plistlib, shutil, sys
source, root = map(Path, sys.argv[1:])
old, new = root/'oud'/'Projecten.app', root/'nieuw'/'Projecten.app'
old.parent.mkdir(parents=True); new.parent.mkdir(parents=True)
shutil.copytree(source, old, symlinks=True)
config_old = json.loads((old/'Contents/Resources/app/tool-config.json').read_text())
parts = config_old['version'].split('.')
assert len(parts) == 3 and all(part.isdigit() for part in parts)
next_version = '.'.join(parts[:2] + [str(int(parts[2]) + 1)])
server = old/'Contents/Resources/app/privefeedback-server.cjs'
text = server.read_text()
marker = 'const updates=options.updates();'
injection = '''const updates=options.updates();if(process.env.FMT_PROEF_UPDATE_ZIP&&process.argv.some(x=>x.startsWith('--test-profile='))){updates.run=async()=>({state:'available',version:'vNEXT_VERSION-proef'});updates.prepare=async()=>{const file=process.env.FMT_PROEF_UPDATE_ZIP;const size=(await require('node:fs/promises').stat(file)).size;return {file,size,cleanup:async()=>{}}}}'''
injection = injection.replace('NEXT_VERSION', next_version)
assert text.count(marker)==1
server.write_text(text.replace(marker,injection))
shutil.copytree(old,new,symlinks=True)
plist=new/'Contents/Info.plist'; info=plistlib.loads(plist.read_bytes());info['CFBundleVersion']=next_version;info['CFBundleShortVersionString']=next_version;plist.write_bytes(plistlib.dumps(info))
config=new/'Contents/Resources/app/tool-config.json'; obj=json.loads(config.read_text());obj['version']=next_version;config.write_text(json.dumps(obj)+'\n')
