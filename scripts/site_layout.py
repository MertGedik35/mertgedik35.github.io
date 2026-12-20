"""Synchronize shared HTML layout without runtime dependencies."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "radar.html", "labs.html", "compare.html")
LINKS = (("./radar.html","Discover"),("./labs.html","Tools"),("./compare.html","Compare"),("./#work","Projects"),("./#about","About"))
FOOTER = '<footer class="shell site-footer"><span>© Mert Gedik</span><div><a href="./radar.xml">RSS</a><a href="https://github.com/MertGedik35">GitHub</a><a href="#main" class="back-top">Back to top ↑</a></div></footer>'

def header(page):
    links = "".join('<a href="'+url+'"'+(' aria-current="page"' if url=="./"+page else '')+'>'+label+'</a>' for url,label in LINKS)
    language = '<button type="button" id="language-toggle" aria-label="Türkçeye geç">TR</button>' if page=="index.html" else ""
    return '<header class="shell site-header"><a class="brand" href="./" aria-label="Mert Gedik home">MG<span>.</span></a><nav aria-label="Main navigation" id="site-nav">'+links+'</nav>'+language+'<button type="button" class="menu-toggle" aria-expanded="false" aria-controls="site-nav" hidden>Menu</button></header>'

def synchronize(page, source):
    for tag, replacement in (("header",header(page)),("footer",FOOTER)):
        source, count = re.subn(r"<"+tag+r"\b[^>]*>[\s\S]*?</"+tag+r">",lambda _:replacement,source)
        if count != 1:
            raise ValueError(f"{page}: expected one {tag}, found {count}")
    return source

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    dirty=[]
    for page in PAGES:
        path=ROOT/page
        source=path.read_text(encoding="utf-8")
        updated=synchronize(page,source)
        if source!=updated:
            dirty.append(page)
            if not args.check: path.write_text(updated,encoding="utf-8")
    if args.check and dirty: raise SystemExit("Layout drift: "+", ".join(dirty))
if __name__=="__main__": main()
