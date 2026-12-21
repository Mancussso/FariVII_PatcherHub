"""Generate the public patch catalog from the dedicated folders, never filenames."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GAMES = {"boundless-black-2": ("INGLESE", "ITALIANO", "DEFINITIVE"),
         "heartfelt-gold": ("INGLESE", "ITALIANO"),
         "platinum-reforged": ("INGLESE", "ITALIANO")}

def scan(root=ROOT):
    catalog = {}
    for game, folders in GAMES.items():
        catalog[game] = {}
        for folder in folders:
            relative = Path(game) / "PATCH" / folder
            directory = root / relative
            candidates = sorted(p for p in directory.iterdir()
                                if p.is_file() and not p.is_symlink() and p.suffix.lower() in (".bps", ".xdelta")) if directory.is_dir() else []
            if len(candidates) != 1:
                reason = "nessuna patch" if not candidates else f"{len(candidates)} patch presenti"
                catalog[game][folder] = {"error": f"{relative}: {reason}. Deve esserci un solo file .bps o .xdelta."}
                continue
            p = candidates[0]
            fmt = p.suffix.lower()[1:]
            with p.open("rb") as file:
                signature = file.read(4)
            if not (signature == b"BPS1" if fmt == "bps" else signature[:3] == b"\xd6\xc3\xc4"):
                catalog[game][folder] = {"error": f"{relative}: formato non valido ({p.name})."}
                continue
            sha = subprocess.check_output(["git", "hash-object", str(p)], cwd=root, text=True).strip()
            catalog[game][folder] = {"path": p.relative_to(root).as_posix(), "name": p.name,
                                     "format": fmt, "size": p.stat().st_size, "sha": sha}
    return catalog

def boundless_version(name):
    """Read only the three-component upstream version, not a translation suffix."""
    match = re.search(r"(?<![A-Za-z0-9.])v?(\d+\.\d+\.\d+)(?!\d|\.\d)", name, re.I)
    return match.group(1) if match else None

def sync_boundless_version(root, catalog):
    english = catalog["boundless-black-2"]["INGLESE"]
    version = boundless_version(english.get("name", ""))
    if not version:
        print("::warning::Versione Boundless non riconosciuta nella patch inglese; mantengo l'ultima versione visualizzata.")
        return
    number = r"\d+\.\d+\.\d+(?: v\d+)?"
    rules = {
        "index.html": [(r'(<a class="game[^"]*" href="boundless-black-2/index\.html">\s*<span class="version">v)' + number, 1)],
        "boundless-black-2/index.html": [(r'(patch v|versione )' + number, 0)],
        "boundless-black-2/applica-patch.html": [(r'(Boundless Black 2 · versione )' + number, 1)],
        "boundless-black-2/applica-patch-ios.html": [(r'(versione |· v)' + number, 0)],
        "patch-update.js": [(r"('boundless-black-2':')" + number + r"(?=')", 1)],
    }
    for path, patterns in rules.items():
        file = root / path
        if not file.is_file():
            continue
        original = file.read_text(encoding="utf-8")
        updated = original
        for pattern, count in patterns:
            updated = re.sub(pattern, lambda m: m.group(1) + version, updated, count=count)
        if updated != original:
            file.write_text(updated, encoding="utf-8")

def generate(root=ROOT):
    catalog = scan(root)
    (root / "patch-index.json").write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    sync_boundless_version(root, catalog)
    for folders in catalog.values():
        for entry in folders.values():
            if "error" in entry:
                print("::warning::" + entry["error"])
    return catalog

if __name__ == "__main__":
    generate()
