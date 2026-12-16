"""Controleer dat mislukte Apple-controles nooit de bestaande ZIP vervangen."""
import importlib.util
import json
from pathlib import Path
import plistlib
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

HERE = Path(__file__).resolve().parent


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, HERE / file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


notary = load('notary', 'notariseer.py')
control = load('control', 'controle.py')


class ReleaseGateTest(unittest.TestCase):
    def test_notary_failure_preserves_existing_zip(self):
        for result, reject_gate, tool, name in (('Invalid', False, 'schrijven', 'Schrijven'),
                                                ('Accepted', True, 'schrijven', 'Schrijven'),
                                                ('Accepted', False, 'schrijven', 'Schrijven'),
                                                ('Accepted', False, 'doen', 'DOEN')):
            with self.subTest(result=result, reject_gate=reject_gate, tool=tool), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                (root / 'tool-config.json').write_text(json.dumps({'id': tool, 'name': name, 'version': '1.2.3'}))
                (root / 'lees-dit-eerst.txt').write_text('handleiding')
                app = root / (name + '.app')
                app.mkdir()
                archive = root / (tool + '-1.2.3-mac-arm64-proef.zip')
                archive.write_bytes(b'old')
                calls = []

                def fake_run(*args, **kwargs):
                    calls.append(args)
                    if args[:2] == ('spctl', '--assess') and reject_gate:
                        raise subprocess.CalledProcessError(1, args)
                    if args[:3] == ('xcrun', 'notarytool', 'submit'):
                        return SimpleNamespace(stdout=json.dumps({'status': result, 'id': 'test'}))
                    if args[:3] == ('ditto', '-c', '-k'):
                        Path(args[-1]).write_bytes(b'new')
                    elif args[0] == 'ditto':
                        Path(args[-1]).mkdir()
                    return SimpleNamespace(stdout='')

                argv = ['notariseer.py', '--app', str(app), '--zip', str(archive),
                        '--signer-module', str(root / 'signer.js'), '--keychain', str(root / 'keychain'),
                        '--profile', 'test']
                with patch.object(notary, 'ROOT', root), patch.object(notary, 'run', side_effect=fake_run), patch.object(sys, 'argv', argv):
                    if result == 'Invalid':
                        with self.assertRaises(SystemExit):
                            notary.main()
                        self.assertEqual(archive.read_bytes(), b'old')
                        self.assertFalse(any(c[:3] == ('xcrun', 'stapler', 'staple') for c in calls))
                    elif reject_gate:
                        with self.assertRaises(subprocess.CalledProcessError):
                            notary.main()
                        self.assertEqual(archive.read_bytes(), b'old')
                    else:
                        notary.main()
                        self.assertEqual(archive.read_bytes(), b'new')
                        self.assertTrue(any(c[:3] == ('xcrun', 'stapler', 'validate') for c in calls))
                        self.assertTrue(any(c[:2] == ('spctl', '--assess') for c in calls))

    def test_release_gate_refuses_ad_hoc_or_missing_ticket(self):
        with tempfile.TemporaryDirectory() as tmp:
            volume = Path(tmp) / 'installatie'
            volume.mkdir()
            app = volume / 'Schrijven.app'
            resources = app / 'Contents/Resources'
            resources.mkdir(parents=True)
            (resources / 'icon.icns').write_bytes(b'icns')
            (app / 'Contents/Info.plist').write_bytes(plistlib.dumps({'CFBundleShortVersionString': '1.2.3', 'CFBundleIconFile': 'icon', 'CFBundleExecutable': 'Electron'}))
            (volume / "Programma's").symlink_to('/Applications')
            (volume / 'lees-dit-eerst.txt').write_text('handleiding')
            package = volume / 'schrijven-1.2.3-mac-arm64-proef.zip'
            def invoke(signature, missing_ticket=False):
                def fake_run(args, **kwargs):
                    if args[0] == 'codesign' and '-dv' in args:
                        return SimpleNamespace(stderr=signature)
                    if args[:3] == ['xcrun', 'stapler', 'validate'] and missing_ticket:
                        raise subprocess.CalledProcessError(1, args)
                    return SimpleNamespace(stderr='')
                with patch.object(control.subprocess, 'run', side_effect=fake_run):
                    return control.check_contents(volume, package)
            with self.assertRaises(ValueError):
                invoke('Signature=adhoc\nTeamIdentifier=not set')
            signature = 'Authority=Developer ID Application: Petrus Blom\nTeamIdentifier=62RVUU42HD\n'
            with self.assertRaises(subprocess.CalledProcessError):
                invoke(signature, missing_ticket=True)
            self.assertEqual(invoke(signature)[2], '1.2.3')


if __name__ == '__main__':
    unittest.main()
