"""Controleer het uiteindelijke Mac-installatiepakket voordat GitHub het ontvangt."""
import hashlib
import os
from pathlib import Path
import plistlib
import re
import subprocess
import sys
import tempfile
from contextlib import contextmanager

ROOT = Path(__file__).resolve().parents[1]
LINKS = {"Applications", "Programma’s", "Programma's"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(file):
    with file.open("rb") as stream:
        result = hashlib.sha256()
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            result.update(block)
        return result.hexdigest()


@contextmanager
def installation(package):
    with tempfile.TemporaryDirectory(prefix="werkplaats-installatie-") as temp:
        volume = Path(temp) / "pakket"
        volume.mkdir()
        if package.suffix == ".dmg":
            subprocess.run(["hdiutil", "attach", "-readonly", "-nobrowse", "-mountpoint", volume, package], check=True)
            try:
                yield volume
            finally:
                subprocess.run(["hdiutil", "detach", volume], check=True)
        else:
            subprocess.run(["ditto", "-x", "-k", package, volume], check=True)
            children = list(volume.iterdir())
            if len(children) == 1 and children[0].is_dir() and not children[0].is_symlink():
                volume = children[0]
            yield volume


def check_contents(volume, package):
    entries = {item.name for item in volume.iterdir()}
    if package.suffix == ".dmg":
        entries -= {".fseventsd", ".Trashes", ".Spotlight-V100", ".HFS+ Private Directory Data\r"}
    apps = [name for name in entries if name.endswith(".app")]
    links = entries & LINKS
    require(len(entries) == 3 and len(apps) == 1 and len(links) == 1 and "lees-dit-eerst.txt" in entries,
            f"Onverwachte inhoud van de installatiemap: {sorted(entries)}")
    link = volume / links.pop()
    require(link.is_symlink() and os.readlink(link) == "/Applications", "De Programma’s-link is onjuist.")
    guide = volume / "lees-dit-eerst.txt"
    require(not guide.is_symlink() and guide.is_file() and guide.read_text().strip(), "De installatieuitleg ontbreekt.")
    app = volume / apps[0]
    require(app.is_dir() and not app.is_symlink(), "De app ontbreekt.")
    contents = app / "Contents"
    info = plistlib.loads((contents / "Info.plist").read_bytes())
    version = info["CFBundleShortVersionString"]
    require(re.search(r"(?<![\d.])" + re.escape(version) + r"(?![\d.])", package.name), "Versie van pakket en app verschillen.")
    icon_name = Path(info["CFBundleIconFile"])
    require(icon_name.name == str(icon_name), "Ongeldige icoonnaam.")
    icon = contents / "Resources" / icon_name.with_suffix(".icns")
    require(icon.is_file() and not icon.is_symlink() and icon.read_bytes()[:4] == b"icns", "Het Mac-appicoon ontbreekt.")
    subprocess.run(["codesign", "--verify", "--deep", "--strict", app], check=True)
    signature = subprocess.run(["codesign", "-dv", "--verbose=2", app],
                               check=True, text=True, capture_output=True).stderr
    require("Authority=Developer ID Application:" in signature and
            "TeamIdentifier=62RVUU42HD" in signature.splitlines(),
            "De app mist de Developer ID-handtekening van het juiste team.")
    # A valid ad-hoc signature alone is not sufficient for an Apple release.
    subprocess.run(["xcrun", "stapler", "validate", app], check=True)
    subprocess.run(["spctl", "--assess", "--type", "execute", app], check=True)
    return app, contents / "MacOS" / info["CFBundleExecutable"], version


def verify(package):
    with installation(package) as volume:
        app, executable, version = check_contents(volume, package)
        config = (ROOT / "mac-release" / "werkmap-test.txt").read_text().splitlines()
        module = os.getenv("PLAYWRIGHT_MODULE")
        if not module and os.getenv("RUNNER_TEMP"):
            for name in ("tools", "runtime"):
                candidate = Path(os.environ["RUNNER_TEMP"]) / name / "node_modules/playwright-core"
                if candidate.is_dir():
                    module = str(candidate)
                    break
        args = [{"APP": str(app), "EXE": str(executable), "PLAYWRIGHT": module or "playwright-core"}.get(arg, arg) for arg in config]
        subprocess.run(["node", *args], cwd=ROOT, env=dict(os.environ, PLAYWRIGHT_MODULE=module or "playwright-core"), check=True, timeout=600)
        return version


def main(args):
    require(args and args[0] in ("check", "publiceer"), "Gebruik check PAKKET of publiceer TAG PAKKET [overige releaseargumenten].")
    updates = [Path(arg).resolve() for arg in args[1:] if arg.endswith("-mac-arm64-update.zip") and Path(arg).is_file()]
    files = [Path(arg).resolve() for arg in args[1:] if arg.endswith((".zip", ".dmg")) and not arg.endswith("-mac-arm64-update.zip") and Path(arg).is_file()]
    require(len(files) == 1, "Geef precies één Mac-installatiepakket op.")
    package = files[0]
    before = digest(package)
    version = verify(package)
    require(before == digest(package), "Pakket is tijdens de controle gewijzigd.")
    if args[0] == "publiceer":
        require(len(updates) == 1, "Het afzonderlijke updatepakket ontbreekt.")
        update = updates[0]
        update_hash = digest(update)
        with tempfile.TemporaryDirectory(prefix="werkplaats-update-") as temp:
            subprocess.run(["ditto", "-x", "-k", update, temp], check=True)
            entries = list(Path(temp).iterdir())
            require(len(entries) == 1 and entries[0].name == "Projecten.app" and entries[0].is_dir() and not entries[0].is_symlink(), "Onverwachte update-inhoud.")
            info = plistlib.loads((entries[0] / "Contents/Info.plist").read_bytes())
            require(info.get("CFBundleIdentifier") == "nl.fastmovingtargets.tool.projecten" and info.get("CFBundleShortVersionString") == version and info.get("CFBundleVersion") == version, "Update-app en installatieversie verschillen.")
            subprocess.run(["codesign", "--verify", "--deep", "--strict", entries[0]], check=True)
            subprocess.run(["xcrun", "stapler", "validate", entries[0]], check=True)
            subprocess.run(["spctl", "--assess", "--type", "execute", entries[0]], check=True)
        require(update_hash == digest(update), "Updatepakket is tijdens de controle gewijzigd.")
        require(re.search(r"(?<![\d.])" + re.escape(version) + r"(?![\d.])", args[1]), "Tag en appversie verschillen.")
        subprocess.run(["gh", "release", "create", *args[1:]], check=True)
    print(f"{package.name} gecontroleerd · SHA-256 {before}", flush=True)


if __name__ == "__main__":
    main(sys.argv[1:])
