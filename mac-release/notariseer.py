"""Onderteken en notariseer de gebouwde app, en maak pas daarna de installatie-ZIP."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def run(*args, **kwargs):
    return subprocess.run(list(map(str, args)), check=True, **kwargs)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--app', type=Path, required=True)
    parser.add_argument('--zip', type=Path, required=True)
    parser.add_argument('--signer-module', type=Path, required=True)
    parser.add_argument('--keychain', type=Path, required=True)
    parser.add_argument('--profile', required=True)
    args = parser.parse_args()
    app, archive = args.app.resolve(), args.zip.resolve()
    config = json.loads((ROOT / 'tool-config.json').read_text())
    tool, name, version = config['id'], config['name'], config['version']
    if not re.fullmatch(r'[a-z0-9-]+', tool) or not re.fullmatch(r'\d+\.\d+\.\d+', version):
        raise SystemExit('Ongeldige tool of versie; uitgave gestopt.')
    if not name or Path(name).name != name or name in ('.', '..'):
        raise SystemExit('Ongeldige appnaam; uitgave gestopt.')
    expected = f'{tool}-{version}-mac-arm64-proef.zip'
    if app.name != name + '.app' or archive.name != expected or not app.is_dir():
        raise SystemExit('Onverwachte app of bestandsnaam; uitgave gestopt.')
    guide = ROOT / 'lees-dit-eerst.txt'
    if not guide.is_file() or not guide.read_text().strip():
        raise SystemExit('Installatiehandleiding ontbreekt; uitgave gestopt.')

    run('node', ROOT / 'mac-release/onderteken.mjs', app, args.signer_module.resolve(), args.keychain.resolve())
    run('codesign', '--verify', '--deep', '--strict', app)
    run('codesign', '--verify', '--strict', app / 'Contents/Resources/app/bin/gh')
    with tempfile.TemporaryDirectory(prefix='apple-notarisatie-', dir=archive.parent) as temp:
        temp = Path(temp)
        upload = temp / 'notarisatie.zip'
        run('ditto', '-c', '-k', '--sequesterRsrc', '--keepParent', app, upload)
        result = run('xcrun', 'notarytool', 'submit', upload, '--keychain-profile', args.profile,
                     '--keychain', args.keychain.resolve(), '--wait', '--output-format', 'json',
                     capture_output=True, text=True, timeout=1800)
        response = json.loads(result.stdout)
        if response.get('status') != 'Accepted':
            raise SystemExit('Apple heeft de notarisatie niet geaccepteerd; uitgave gestopt.')
        print('Apple-notarisatie geaccepteerd:', response.get('id', 'onbekend'), flush=True)
        run('xcrun', 'stapler', 'staple', app)
        run('xcrun', 'stapler', 'validate', app)
        run('spctl', '--assess', '--type', 'execute', app)
        run('codesign', '--verify', '--deep', '--strict', app)
        update_archive = archive.parent / f'{tool}-{version}-mac-arm64-update.zip'
        update_temp = temp / update_archive.name
        run('ditto', '-c', '-k', '--sequesterRsrc', '--keepParent', app, update_temp)
        install = temp / (name + ' installeren')
        install.mkdir()
        run('ditto', app, install / app.name)
        (install / "Programma's").symlink_to('/Applications', target_is_directory=True)
        shutil.copyfile(guide, install / 'lees-dit-eerst.txt')
        result_zip = temp / expected
        run('ditto', '-c', '-k', '--sequesterRsrc', '--keepParent', install, result_zip)
        # Publish/replace the locally signed ZIP only after the complete Apple path succeeds.
        os.replace(result_zip, archive)
        os.replace(update_temp, update_archive)


if __name__ == '__main__':
    main()
