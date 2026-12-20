import tempfile
import unittest
from pathlib import Path
from patch_index import scan, generate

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

if __name__ == "__main__":
    unittest.main()
