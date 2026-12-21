"""Integrity checks for the Brizna beta, run after assembling the APK."""
import sys
import re
import struct
import zipfile
from pathlib import Path

app = Path(__file__).resolve().parents[1]


def load_alignments(lib):
    assert lib[:4] == b"\x7fELF" and lib[5] == 1
    if lib[4] == 2:
        offset, = struct.unpack_from("<Q", lib, 32)
        size, count = struct.unpack_from("<HH", lib, 54)
        alignment, width = 48, "<Q"
    else:
        offset, = struct.unpack_from("<I", lib, 28)
        size, count = struct.unpack_from("<HH", lib, 42)
        alignment, width = 28, "<I"
    return [struct.unpack_from(width, lib, pos + alignment)[0]
            for pos in range(offset, offset + size * count, size)
            if struct.unpack_from("<I", lib, pos)[0] == 1]

path=Path(sys.argv[1])
has_router = False
with zipfile.ZipFile(path) as archive:
    assert archive.testzip() is None
    assets = "assets/"
    names = archive.namelist()
    for file in ("index.html", "app.js", "style.css", "album.css", "motion.css","hover.css","hover.webp"):
        assert archive.read(assets + file) == (app / "assets" / file).read_bytes(), file
    assert not any(n.startswith(tuple(assets + p for p in ("trial/", "monte.html", "fur/", "siglip2.tflite"))) for n in names)
    packs = [s.split() for s in archive.read(assets+"packs.txt").decode().splitlines()]
    assert len(packs) == len({row[0] for row in packs}) == 99
    assert sum(n.endswith(".glb") for n in names) == 9
    assert sum(n.endswith(".tflite") for n in names) == 8
    for item in archive.infolist():
        n = item.filename
        if n.endswith(".tflite"):
            assert item.compress_type == zipfile.ZIP_STORED, n
        data = archive.read(n)
        assert not re.search(rb"sk-or-v1-[a-zA-Z0-9_-]{30,}", data), n
        assert not n.endswith((".keystore", ".jks", ".env")), n
        if n.endswith(".dex"):
            assert b"com/google/mlkit/genai" not in data
            has_router |= b"openrouter.ai/api/v1" in data
        if n.endswith(".so") and ("arm64-v8a" in n or "x86_64" in n):
            align = min(load_alignments(data))
            print(n, "PT_LOAD", align)
            assert align>=16384, n
    assert has_router
    # aapt2 shortens resource filenames in a release build.
    packets=[archive.read(item) for item in archive.infolist() if item.filename.startswith("res/") and item.filename.endswith(".bin") and item.file_size==101]
    expected = "--online" in sys.argv
    assert len(packets)==int(expected), "Unexpected Vera resource count"
    if expected:
        staged=app/"android/generated/release/res/raw/vera_access.bin"
        assert staged.read_bytes()==packets[0]
    assert set(archive.read("assets/packs.txt").decode().splitlines()) == set((app/"assets/packs.txt").read_text().splitlines())
    print(path.name,path.stat().st_size,"bytes, integrity and packaged assets OK.")
