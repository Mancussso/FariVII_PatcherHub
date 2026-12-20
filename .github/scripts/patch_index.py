"""Generate the public patch catalog from the dedicated folders, never filenames."""
import json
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

def generate(root=ROOT):
    catalog = scan(root)
    (root / "patch-index.json").write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    for folders in catalog.values():
        for entry in folders.values():
            if "error" in entry:
                print("::warning::" + entry["error"])
    return catalog

if __name__ == "__main__":
    generate()
