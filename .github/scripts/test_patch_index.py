import tempfile
import unittest
from pathlib import Path
from patch_index import scan, generate, boundless_version, sync_boundless_version

class CatalogTest(unittest.TestCase):
    def test_folder_is_authority(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            folder = root / "boundless-black-2/PATCH/DEFINITIVE"
            folder.mkdir(parents=True)
            self.assertIn("error", scan(root)["boundless-black-2"]["DEFINITIVE"])
            p = folder / "arbitrary name #1.bps"
            p.write_bytes(b"BPS1" + b"\0" * 20)
            data = generate(root)["boundless-black-2"]["DEFINITIVE"]
            self.assertEqual(data["name"], p.name)
            self.assertEqual(data["format"], "bps")
            self.assertEqual(data["size"], 24)
            q = folder / "new name.xdelta"
            q.write_bytes(b"\xd6\xc3\xc4\0" + b"\0" * 20)
            self.assertIn("2 patch", scan(root)["boundless-black-2"]["DEFINITIVE"]["error"])
            p.unlink()
            self.assertEqual(scan(root)["boundless-black-2"]["DEFINITIVE"]["format"], "xdelta")
            q.write_bytes(b"invalid")
            self.assertIn("formato non valido", scan(root)["boundless-black-2"]["DEFINITIVE"]["error"])

    def test_upstream_version_display(self):
        self.assertEqual(boundless_version("boundless-black-2-v1.2.3.xdelta"), "1.2.3")
        self.assertEqual(boundless_version("aabbccddeeff-BB2_2.10.4_v99.bps"), "2.10.4")
        self.assertIsNone(boundless_version("patch-inglese.xdelta"))
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            fixtures = {
                "index.html": '<a class="game blue" href="boundless-black-2/index.html">\n<span class="version">v1.1.0</span>',
                "boundless-black-2/index.html": "patch v1.1.0, versione 1.1.0",
                "boundless-black-2/applica-patch.html": "Boundless Black 2 · versione 1.1.0",
                "boundless-black-2/applica-patch-ios.html": "versione 1.1.0 · v1.1.0",
                "patch-update.js": "{'boundless-black-2':'1.1.0 v15','heartfelt-gold':'1.0.15'}",
            }
            for path, content in fixtures.items():
                target = root / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(content, encoding="utf-8")
            catalog = {"boundless-black-2": {"INGLESE": {"name": "boundless-black-2-v1.2.3.xdelta"}}}
            sync_boundless_version(root, catalog)
            for path in fixtures:
                result = (root / path).read_text(encoding="utf-8")
                self.assertIn("1.2.3", result)
                self.assertNotIn("1.1.0", result)
                self.assertNotIn("v15", result)
            self.assertIn("'heartfelt-gold':'1.0.15'", (root / "patch-update.js").read_text())
            catalog["boundless-black-2"]["INGLESE"] = {"name": "arbitrary.xdelta"}
            sync_boundless_version(root, catalog)
            self.assertIn("1.2.3", (root / "patch-update.js").read_text())

if __name__ == "__main__":
    unittest.main()
