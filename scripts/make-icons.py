"""Genera los íconos PNG de HablaYa (PWA) a partir del diseño del logo.

Uso: python3 scripts/make-icons.py
Necesita: playwright (chromium) y las fuentes de @fontsource ya instaladas.
"""
import base64
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
FR = ROOT / "node_modules/@fontsource/fraunces/files/fraunces-latin-900-italic.woff2"
PJ = ROOT / "node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2"
OUT = ROOT / "public/icons"


def font_face(name, path, style):
    data = base64.b64encode(path.read_bytes()).decode()
    return (f"@font-face{{font-family:'{name}';font-style:{style};font-weight:800 900;"
            f"src:url(data:font/woff2;base64,{data}) format('woff2');}}")


def icon_svg(maskable: bool) -> str:
    # En la versión "maskable" el contenido se encoge para la zona segura (80%).
    scale = 0.78 if maskable else 1.0
    rx = 0 if maskable else 26
    inner = (
        '<rect x="16" y="20" width="68" height="52" rx="18" fill="#FFFFFF"/>'
        '<path d="M30 66 L26 86 L46 70 Z" fill="#FFFFFF"/>'
        '<text x="50" y="57" text-anchor="middle" font-family="PJ" font-size="30" '
        'font-weight="800" fill="#2F5BEA" letter-spacing="-1">'
        '<tspan font-family="FR" font-style="italic" font-weight="900" font-size="42">Y</tspan>a</text>'
        '<circle cx="80" cy="22" r="9" fill="#F97316" stroke="#2F5BEA" stroke-width="4"/>'
    )
    offset = 50 * (1 - scale)
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">'
        f'<rect width="100" height="100" rx="{rx}" fill="#2F5BEA"/>'
        f'<g transform="translate({offset} {offset}) scale({scale})">{inner}</g></svg>'
    )


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    css = font_face("FR", FR, "italic") + font_face("PJ", PJ, "normal")
    jobs = [
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-maskable-512.png", 512, True),
        ("apple-touch-icon.png", 180, True),
        ("favicon-64.png", 64, False),
    ]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        for name, size, maskable in jobs:
            html = (f"<html><head><style>{css} html,body{{margin:0;background:transparent}}"
                    f"div{{width:{size}px;height:{size}px}}</style></head>"
                    f"<body><div>{icon_svg(maskable)}</div></body></html>")
            page.set_viewport_size({"width": size, "height": size})
            page.set_content(html)
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(150)
            page.locator("div").screenshot(path=str(OUT / name), omit_background=True)
            print("ok", name)
        # SVG del ícono para el favicon (usa fuentes del sistema como respaldo).
        (ROOT / "public/favicon.svg").write_text(icon_svg(False).replace("PJ", "Plus Jakarta Sans, sans-serif").replace("FR", "Fraunces, Georgia, serif"))
        browser.close()


if __name__ == "__main__":
    main()
