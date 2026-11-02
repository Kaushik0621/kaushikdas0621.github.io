"""Offline social QR assets. Requires qrcode 8.2; no browser dependency.

Run from the repository root. Existing GitHub assets remain unchanged.
Every asset includes a four-module white quiet zone and correction level Q.
"""
from pathlib import Path
import struct
import zlib
import qrcode

profiles = {
    "linkedin": "https://www.linkedin.com/in/kaushikdas-connections",
    "instagram": "https://www.instagram.com/kaushikstagram/",
    "x": "https://x.com/Kaushik_AI_X",
    "whatsapp": "https://wa.me/kaushikdas0621",
}
directory = Path("assets/img/profile")


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


for key, url in profiles.items():
    code = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=4)
    code.add_data(url)
    code.make(fit=True)
    matrix = code.get_matrix()
    size = len(matrix)
    squares = "".join(
        f'<rect x="{x}" y="{y}" width="1" height="1"/>'
        for y, row in enumerate(matrix) for x, dark in enumerate(row) if dark
    )
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="crispEdges"><rect width="{size}" height="{size}" fill="#fff"/><g fill="#000">{squares}</g></svg>\n'
    (directory / f"{key}-qr.svg").write_text(svg)
    scale = 10
    pixels = b"".join(
        (b"\0" + b"".join(bytes([0 if dark else 255]) * scale for dark in row)) * scale
        for row in matrix
    )
    header = struct.pack(">IIBBBBB", size * scale, size * scale, 8, 0, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(pixels)) + chunk(b"IEND", b"")
    (directory / f"{key}-qr.png").write_bytes(png)
    print(f"Prepared {key}: {url} ({size} modules including quiet zone)")
