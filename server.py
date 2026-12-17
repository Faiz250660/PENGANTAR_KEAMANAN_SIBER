"""Server lokal: menyajikan folder public/ dan API riwayat berbasis SQLite."""
import json, sqlite3
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).parent
DB = ROOT / "database" / "app.db"

def query(sql, args=()):
    with closing(sqlite3.connect(DB)) as con, con:
        con.row_factory = sqlite3.Row
        return [dict(r) for r in con.execute(sql, args)]

class Handler(SimpleHTTPRequestHandler):
    def kirim(self, data, kode=200):
        body = json.dumps(data).encode()
        self.send_response(kode)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def boleh(self):
        if self.path != "/api/riwayat":
            self.kirim({"error": "tidak ditemukan"}, 404)
            return False
        # tolak permintaan tulis dari situs lain
        if self.headers.get("Content-Type") != "application/json":
            self.kirim({"error": "harus JSON"}, 415)
            return False
        return True

    def do_GET(self):
        if self.path != "/api/riwayat":
            return super().do_GET()
        rows = query("SELECT * FROM riwayat ORDER BY id DESC LIMIT 100")
        for r in rows:
            r["detail"] = json.loads(r["detail"])
        self.kirim(rows)

    def do_POST(self):
        if not self.boleh():
            return
        try:
            n = int(self.headers.get("Content-Length", 0))
            if not 0 < n <= 20000:
                raise ValueError
            d = json.loads(self.rfile.read(n))
            if not isinstance(d["detail"], dict):
                raise ValueError
            args = (str(d["alat"]), json.dumps(d["detail"]), str(d.get("kesimpulan", "")))
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.kirim({"error": "data tidak valid"}, 400)
        query("INSERT INTO riwayat (alat, detail, kesimpulan) VALUES (?, ?, ?)", args)
        self.kirim({"ok": True}, 201)

    def do_DELETE(self):
        if self.boleh():
            query("DELETE FROM riwayat")
            self.kirim({"ok": True})

if __name__ == "__main__":
    with closing(sqlite3.connect(DB)) as con:
        con.executescript((ROOT / "database" / "schema.sql").read_text())
    print("Buka http://localhost:8000")
    ThreadingHTTPServer(("127.0.0.1", 8000), partial(Handler, directory=str(ROOT / "public"))).serve_forever()
