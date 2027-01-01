"""Bouwt de Pootografie-website.

Teksten en foto's staan in content/ (aan te passen via Pages CMS),
de opmaak in src/ en static/. Dit script maakt daar de echte website
van in de map _site/. Op GitHub gebeurt dit automatisch na elke wijziging.

Lokaal:  python build.py
"""
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from urllib.parse import quote

import markdown
import yaml
from jinja2 import Environment, FileSystemLoader, ChainableUndefined
from PIL import Image, ImageOps

try:  # foto's van een iPhone (HEIC)
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
CONTENT = os.path.join(ROOT, "content")
STATIC = os.path.join(ROOT, "static")
OUT = os.path.join(ROOT, "_site")
CACHE = os.path.join(ROOT, ".cache", "img")
SITE_URL = "https://pootografie.nl/"
WIDTHS = (800, 1280, 1920)
WEBP_QUALITY = 80  # WebP is ca. 25-35% kleiner dan JPEG bij gelijke kwaliteit
SITEMAP_SKIP = {"404", "bedankt", "privacy", "algemene-voorwaarden", "jouw-foto"}  # jouw-foto: noindex
SITEMAP_ORDER = ["index", "emotionele-hondenfotografie", "artistieke-hondenfotografie", "minishoot",
                 "het-project", "verhalen", "shop", "prints", "cadeaubon", "over-mij", "contact"]

# Pages that can be switched off in Pages CMS (Algemeen). A switch that is
# missing counts as off, so a page only goes online when it is turned on.
SWITCHABLE = {"shop": "toon_shop", "verhalen": "toon_verhalen",
              "prints": "toon_prints", "cadeaubon": "toon_cadeaubon"}

problems = []
notes = []  # warnings that do not stop the build


def strip_links(html, hidden):
    """Remove menu items and links that point to pages that are switched off."""
    for name in hidden:
        target = rf'href="/?{re.escape(name)}\.html(?:[#?][^"]*)?"'
        html = re.sub(rf'[ \t]*<li>\s*<a[^>]*{target}[^>]*>.*?</a>\s*</li>[ \t]*\n?', "", html, flags=re.S)
        html = re.sub(rf'[ \t]*<a[^>]*{target}[^>]*>.*?</a>[ \t]*\n?', "", html, flags=re.S)
    return html


def _norm(text):
    text = str(text or "").replace("’", "'").replace("‘", "'")
    return re.sub(r"\s+", " ", text).strip()


def load_yaml(path):
    with open(path, encoding="utf-8") as fh:
        return yaml.safe_load(fh) or {}


# ---------- text filters ----------
TAG = re.compile(r"</?[a-zA-Z][^>]*>")


def rich(value):
    """Text from the editor -> HTML. HTML stays as it is; plain text with
    blank lines becomes paragraphs, single line breaks become <br>."""
    if value is None:
        return ""
    s = str(value).strip()
    if not s or TAG.search(s):
        return s
    if "\n" not in s:
        return s
    paras = [p.strip() for p in re.split(r"\n\s*\n", s) if p.strip()]
    return "\n".join("<p>" + p.replace("\n", "<br>\n") + "</p>" for p in paras)


def para(value, opentag="<p>"):
    s = rich(value)
    if not s:
        return ""
    if re.match(r"\s*<p[\s>]", s):
        return re.sub(r"<p(\s[^>]*)?>", opentag, s)
    return opentag + s + "</p>"


def inline(value):
    s = rich(value)
    if re.match(r"\s*<p[\s>]", s):
        parts = re.findall(r"<p(?:\s[^>]*)?>(.*?)</p>", s, flags=re.S)
        s = "<br>".join(p.strip() for p in parts)
    return s


def lines(value):
    s = "" if value is None else str(value).strip()
    return "<p>" + s.replace("\r\n", "\n").replace("\n", "<br>\n") + "</p>"


def story_body(value):
    s = "" if value is None else str(value).strip()
    if TAG.search(s):
        return s
    return markdown.markdown(s)


# ---------- images ----------
_img_cache = {}


def _variants(path):
    """Make resized copies of a photo. Returns [(url, w, h), ...] small -> large."""
    if path in _img_cache:
        return _img_cache[path]
    rel = path.lstrip("/")
    src = os.path.join(STATIC, rel.replace("img/", "img" + os.sep, 1)) if rel.startswith("img/") else os.path.join(STATIC, rel)
    if not os.path.isfile(src):
        problems.append(f"Foto niet gevonden: {path}")
        _img_cache[path] = None
        return None
    data = open(src, "rb").read()
    digest = hashlib.sha1(data).hexdigest()[:12]
    stem = os.path.splitext(os.path.basename(src))[0]
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)
        W, H = im.size
        targets = [w for w in WIDTHS if w < W] + ([W] if W <= WIDTHS[-1] else [])
        targets = sorted(set(targets)) or [W]
        out = []
        for w in targets:
            h = round(H * w / W)
            cached = os.path.join(CACHE, f"{digest}-w{w}.jpg")
            cached_webp = os.path.join(CACHE, f"{digest}-w{w}.webp")
            if not os.path.exists(cached) or not os.path.exists(cached_webp):
                os.makedirs(CACHE, exist_ok=True)
                small = im.convert("RGB").resize((w, h), Image.LANCZOS) if w != W else im.convert("RGB")
                small.save(cached, "JPEG", quality=82, optimize=True, progressive=True)
                small.save(cached_webp, "WEBP", quality=WEBP_QUALITY, method=4)
            name = f"{stem}-w{w}.jpg"
            wname = f"{stem}-w{w}.webp"
            dest_dir = os.path.join(OUT, "img", "r")
            os.makedirs(dest_dir, exist_ok=True)
            shutil.copyfile(cached, os.path.join(dest_dir, name))
            shutil.copyfile(cached_webp, os.path.join(dest_dir, wname))
            out.append(("img/r/" + quote(name), w, h, "img/r/" + quote(wname)))
    _img_cache[path] = out
    return out


def img(path):
    if not path:
        return 'src=""'
    v = _variants(path)
    if not v:
        return f'src="{quote(str(path).lstrip("/"))}"'
    url, w, h, _ = v[-1]
    srcset = ", ".join(f"{u} {vw}w" for u, vw, _, _ in v)
    return f'src="{url}" srcset="{srcset}" width="{w}" height="{h}"'


def big(path):
    v = _variants(path) if path else None
    return v[-1][0] if v else quote(str(path or "").lstrip("/"))


def share(path):
    """Foto die WhatsApp en Facebook tonen als iemand de pagina deelt (max 1280 px, anders te zwaar)."""
    v = _variants(path) if path else None
    fit = [x for x in v or [] if x[1] <= 1280] or v
    return SITE_URL + (fit[-1][0] if fit else "img/australian-shepherd-in-heide-bij-zonsondergang-op-de-brunssummerheide.jpg")


# Media queries per apparaat (zelfde grenzen als in de CSS; iPad ook herkend aan het touchscreen)
MQ_PHONE = "(max-width: 760px)"
MQ_IPAD = "(min-width: 761px) and (max-width: 1100px), (min-width: 761px) and (any-pointer: coarse)"


def _srcsets(path):
    """(JPEG-srcset, WebP-srcset) van een foto; ("", "") als er geen foto is."""
    v = _variants(path) if path else None
    if not v:
        return "", ""
    jpg = ", ".join(f"{u} {vw}w" for u, vw, _, _ in v)
    webp = ", ".join(f"{wu} {vw}w" for _, vw, _, wu in v)
    return jpg, webp


def pic(laptop, telefoon=None, ipad=None, alt="", sizes="100vw", lazy=True):
    """<picture> met een eigen foto per apparaat. Lege telefoon/iPad-foto: de laptopfoto wordt gebruikt.
    Per bron eerst WebP, daarna JPEG als reserve."""
    from markupsafe import Markup, escape
    parts = ["<picture>"]
    if telefoon:
        jpg, webp = _srcsets(telefoon)
        if jpg:
            parts.append(f'<source media="{MQ_PHONE}" type="image/webp" srcset="{webp}" sizes="100vw">')
            parts.append(f'<source media="{MQ_PHONE}" srcset="{jpg}" sizes="100vw">')
    if ipad:
        jpg, webp = _srcsets(ipad)
        if jpg:
            parts.append(f'<source media="{MQ_IPAD}" type="image/webp" srcset="{webp}" sizes="50vw">')
            parts.append(f'<source media="{MQ_IPAD}" srcset="{jpg}" sizes="50vw">')
    jpg, webp = _srcsets(laptop)
    if webp:
        parts.append(f'<source type="image/webp" srcset="{webp}" sizes="{sizes}">')
    load = ' loading="lazy"' if lazy else ""
    parts.append(f'<img alt="{escape(alt or "")}"{load} sizes="{sizes}" {img(laptop)}>')
    parts.append("</picture>")
    return Markup("".join(parts))


IMG_TAG = re.compile(r"<img\b[^>]*>")
ATTR_SRCSET = re.compile(r'\ssrcset="([^"]*img/r/[^"]*)"')
ATTR_SIZES = re.compile(r'\ssizes="([^"]*)"')


def add_webp(html):
    """Gewone <img>-foto's van de site (niet al in een <picture>) krijgen een WebP-bron ervoor.
    De browser kiest WebP als die kan, anders de JPEG die al in de <img> staat."""
    out, last = [], 0
    for m in IMG_TAG.finditer(html):
        before = html[:m.start()]
        if before.rfind("<picture") > before.rfind("</picture>"):
            continue  # zit al in een <picture>
        tag = m.group(0)
        ss = ATTR_SRCSET.search(tag)
        if not ss:
            continue
        webp = re.sub(r"\.jpg(?=\s)", ".webp", ss.group(1))
        sz = ATTR_SIZES.search(tag)
        attrs = f' srcset="{webp}"' + (f' sizes="{sz.group(1)}"' if sz else "")
        out.append(html[last:m.start()])
        out.append(f'<picture class="pw"><source type="image/webp"{attrs}>{tag}</picture>')
        last = m.end()
    out.append(html[last:])
    return "".join(out)


SLIDE = re.compile(r'<figure\b[^>]*\bclass="slide"[^>]*>.*?</figure>', re.S)


def defer_slides(html):
    """Foto 2 en verder van een slideshow wachten tot de pagina geladen is (main.js zet ze aan).
    Anders laden ze tegelijk met het lettertype en verschijnt de tekst op een telefoon later."""
    return SLIDE.sub(lambda m: re.sub(r"\s(srcset|src)=", r" data-\1=", m.group(0)), html)


def photos_in(html):
    """Foto's (grootste formaat) van een pagina, voor de afbeeldingen in de sitemap."""
    found = re.findall(r'<img\b[^>]*?\ssrc="(img/r/[^"]+\.jpg)"', html)
    return list(dict.fromkeys(found))[:1000]


def prune_unused_originals():
    """Zet alleen foto's online die de site gebruikt. De originelen in static/img/ (tot 14 MB per foto)
    heeft alleen de build nodig; de site gebruikt de formaten in img/r/."""
    blob = []
    for root, dirs, files in os.walk(OUT):
        if os.path.relpath(root, OUT) == "img":
            continue
        for f in files:
            if f.lower().endswith((".html", ".css", ".js", ".xml", ".txt", ".json", ".webmanifest")):
                blob.append(open(os.path.join(root, f), encoding="utf-8", errors="ignore").read())
    text = "\n".join(blob)
    img_dir = os.path.join(OUT, "img")
    removed = 0
    for name in os.listdir(img_dir):
        path = os.path.join(img_dir, name)
        if not os.path.isfile(path) or not name.lower().endswith((".jpg", ".jpeg", ".png", ".tif", ".webp")):
            continue
        pat = r"(?<![\w-])(?:" + re.escape(name) + "|" + re.escape(quote(name)) + r")(?![\w-])"
        if re.search(pat, text):
            continue
        os.remove(path)
        removed += 1
    return removed


# ---------- stories ----------
def slugify(text):
    text = unicodedata.normalize("NFKD", str(text)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "verhaal"


def load_stories():
    stories = []
    for path in glob.glob(os.path.join(CONTENT, "verhalen", "*.md")):
        raw = open(path, encoding="utf-8").read()
        m = re.match(r"^---\s*\n(.*?)\n---\s*\n?(.*)$", raw, flags=re.S)
        meta = (yaml.safe_load(m.group(1)) or {}) if m else {}
        body = m.group(2) if m else raw
        if meta.get("verbergen"):
            continue
        base = os.path.splitext(os.path.basename(path))[0]
        base = re.sub(r"^\d{4}-\d{2}-\d{2}-", "", base)
        meta["slug"] = slugify(base)
        meta["body"] = body
        meta.setdefault("titel", base)
        meta.setdefault("hond", "")
        meta.setdefault("samenvatting", "")
        meta.setdefault("foto", "")
        meta.setdefault("fotobeschrijving", "")
        meta["fotos"] = meta.get("fotos") or []
        if isinstance(meta["fotos"], str):
            meta["fotos"] = [meta["fotos"]]
        stories.append(meta)
    stories.sort(key=lambda s: str(s.get("datum") or ""), reverse=True)
    return stories


# ---------- bedrijfsgegevens voor Google (JSON-LD) ----------
def _ld(data):
    text = json.dumps(data, ensure_ascii=False, indent=2).replace("</", "<\\/")
    return f'<script type="application/ld+json">\n{text}\n</script>'


def tel(number):
    """06 43 29 38 09 -> tel:+31643293809"""
    d = re.sub(r"[^\d+]", "", str(number or ""))
    d = "+31" + d[1:] if d.startswith("0") and not d.startswith("00") else d
    return "tel:" + d


def business_ld(email, phone):
    return _ld({
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        "@id": SITE_URL + "#business",
        "name": "Pootografie",
        "description": "Hondenfotograaf uit Heerlen voor karakter en fine art fotografie van honden in Limburg.",
        "url": SITE_URL,
        "logo": SITE_URL + "img/logo-pootografie-embleem.png",
        "image": SITE_URL + "img/australian-shepherd-in-heide-bij-zonsondergang-op-de-brunssummerheide.jpg",
        "email": str(email),
        "telephone": tel(phone)[4:],
        "founder": {"@type": "Person", "name": "Joah", "jobTitle": "Hondenfotograaf", "url": SITE_URL + "over-mij.html"},
        "address": {"@type": "PostalAddress", "addressLocality": "Heerlen", "addressRegion": "Limburg", "addressCountry": "NL"},
        "areaServed": [{"@type": "AdministrativeArea", "name": "Limburg"},
                       {"@type": "Country", "name": "Nederland"}, {"@type": "Country", "name": "België"}],
        "sameAs": ["https://www.instagram.com/pootografie_/", "https://www.facebook.com/Joah.hondenarchief"],
    })


def service_ld(name, page, *packages):
    """packages: (naam, prijs) uit Pages CMS. Een prijs die geen gewoon bedrag is, wordt weggelaten."""
    url = f"{SITE_URL}{page}.html"
    offers = []
    for label, price in packages:
        m = re.fullmatch(r"€\s*(\d+)(?:[.,](\d{2})|,-)?", str(price or "").strip())
        if m:
            offers.append({"@type": "Offer", "name": str(label), "price": m[1] + (f".{m[2]}" if m[2] else ""),
                           "priceCurrency": "EUR", "url": url})
    data = {"@context": "https://schema.org", "@type": "Service", "name": name, "serviceType": "Hondenfotografie",
            "url": url, "provider": {"@type": "ProfessionalService", "@id": SITE_URL + "#business", "name": "Pootografie",
                                     "url": SITE_URL},
            "areaServed": {"@type": "AdministrativeArea", "name": "Limburg"}}
    if offers:
        data["offers"] = offers
    return _ld(data)


def website_ld():
    return _ld({"@context": "https://schema.org", "@type": "WebSite", "name": "Pootografie", "url": SITE_URL,
                "inLanguage": "nl-NL", "publisher": {"@id": SITE_URL + "#business"}})


def person_ld():
    return _ld({"@context": "https://schema.org", "@type": "ProfilePage", "url": SITE_URL + "over-mij.html",
                "mainEntity": {"@type": "Person", "name": "Joah", "jobTitle": "Hondenfotograaf",
                               "image": SITE_URL + "img/hondenfotograaf-joah-met-hond-in-bos-in-limburg-5x4.jpg",
                               "worksFor": {"@type": "ProfessionalService", "@id": SITE_URL + "#business",
                                            "name": "Pootografie", "url": SITE_URL}}})


def crumbs_ld(title, page):
    name = str(title or page).split("|")[0].strip()
    return _ld({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Pootografie", "item": SITE_URL},
        {"@type": "ListItem", "position": 2, "name": name, "item": f"{SITE_URL}{page}.html"}]})


# De volgende pagina alvast ophalen als iemand een link aanwijst of aantikt (voelt sneller).
SPECULATION = ('<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},'
               '"eagerness":"moderate"}]}</script>\n</body>')


def last_changed(*paths):
    """Datum van de laatste wijziging volgens Git, voor de sitemap. Leeg als Git het niet weet."""
    try:
        out = subprocess.run(["git", "-c", f"safe.directory={ROOT.replace(os.sep, '/')}", "log", "-1", "--format=%cs", "--", *paths],
                             cwd=ROOT, capture_output=True, text=True, timeout=20).stdout.strip()
        return out if re.fullmatch(r"\d{4}-\d\d-\d\d", out) else ""
    except (OSError, subprocess.SubprocessError):
        return ""


def write_llms(pages, seo):
    """Korte wegwijzer voor AI-assistenten, uit dezelfde titels en omschrijvingen als Google."""
    rows = ["# Pootografie", "", "> " + _norm(seo.get("index", {}).get("beschrijving")), "", "## Pagina's", ""]
    for n in SITEMAP_ORDER:
        if n in pages and n != "index":
            s = seo.get(n, {})
            rows.append(f"- [{str(s.get('titel') or n).split('|')[0].strip()}]({SITE_URL}{n}.html): {_norm(s.get('beschrijving'))}")
    open(os.path.join(OUT, "llms.txt"), "w", encoding="utf-8", newline="\n").write("\n".join(rows) + "\n")


# ---------- build ----------
def main():
    os.makedirs(OUT, exist_ok=True)
    for entry in os.listdir(OUT):  # empty _site but keep the folder (the preview server uses it)
        p = os.path.join(OUT, entry)
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    shutil.copytree(STATIC, OUT, dirs_exist_ok=True)

    h = hashlib.sha1()
    for f in ("css/style.css", "js/main.js"):
        h.update(open(os.path.join(STATIC, f), "rb").read())
    version = h.hexdigest()[:8]

    env = Environment(loader=FileSystemLoader(SRC), autoescape=False, undefined=ChainableUndefined,
                      keep_trailing_newline=True)
    env.filters.update(tel=tel, rich=rich, para=para, inline=inline, lines=lines, story_body=story_body)
    site = load_yaml(os.path.join(CONTENT, "site.yml"))
    reviews = load_yaml(os.path.join(CONTENT, "reviews.yml")).get("reviews") or []
    for r in reviews:  # uitgelichte zin: alleen tonen als hij letterlijk in de review staat
        hl = str(r.get("uitgelicht") or "").strip()
        r["highlight"] = ""
        if hl and _norm(hl) in _norm(r.get("tekst")):
            r["highlight"] = hl
        elif hl:
            notes.append(f"Uitgelichte zin van {r.get('naam')} staat niet letterlijk in de review; "
                         "de site toont daarom het begin van de review.")
    hidden = {name for name, key in SWITCHABLE.items() if site.get(key) is not True}
    stories = load_stories() if "verhalen" not in hidden else []
    env.globals.update(img=img, big=big, share=share, pic=pic, business_ld=business_ld, service_ld=service_ld, website_ld=website_ld, person_ld=person_ld, crumbs_ld=crumbs_ld, site=site, reviews=reviews, verhalen=stories, v=version)

    pages = []
    page_imgs = {}
    seo, changed = {}, {}
    for tpl in sorted(glob.glob(os.path.join(SRC, "pages", "*.html"))):
        name = os.path.splitext(os.path.basename(tpl))[0]
        if name in hidden:
            continue
        c = load_yaml(os.path.join(CONTENT, "pages", name + ".yml"))
        html = add_webp(strip_links(env.get_template("pages/" + name + ".html").render(c=c), hidden))
        loc = SITE_URL if name == "index" else f"{SITE_URL}{name}.html"
        page_imgs[loc] = photos_in(html)
        seo[name] = c.get("seo") or {}
        changed[loc] = last_changed(f"content/pages/{name}.yml", f"src/pages/{name}.html")
        html = html.replace("</body>", SPECULATION)
        open(os.path.join(OUT, name + ".html"), "w", encoding="utf-8", newline="\n").write(defer_slides(html))
        pages.append(name)

    story_tpl = env.get_template("verhaal.html")
    for s in stories:
        html = add_webp(strip_links(story_tpl.render(s=s), hidden))
        page_imgs[f"{SITE_URL}verhaal-{s['slug']}.html"] = photos_in(html)
        open(os.path.join(OUT, f"verhaal-{s['slug']}.html"), "w", encoding="utf-8", newline="\n").write(html)

    urls = [n for n in SITEMAP_ORDER if n in pages] + [n for n in pages if n not in SITEMAP_ORDER and n not in SITEMAP_SKIP]
    locs = [SITE_URL if n == "index" else f"{SITE_URL}{n}.html" for n in urls]
    locs += [f"{SITE_URL}verhaal-{s['slug']}.html" for s in stories]
    xml = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
           'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    for u in locs:
        xml.append(f"  <url>\n    <loc>{u}</loc>" + (f"\n    <lastmod>{changed[u]}</lastmod>" if changed.get(u) else ""))
        xml += [f"    <image:image><image:loc>{SITE_URL}{src}</image:loc></image:image>" for src in page_imgs.get(u, [])]
        xml.append("  </url>")
    xml.append("</urlset>")
    open(os.path.join(OUT, "sitemap.xml"), "w", encoding="utf-8", newline="\n").write("\n".join(xml) + "\n")

    write_llms(pages, seo)
    print(f"Niet gebruikte originelen uit _site/ gehaald: {prune_unused_originals()}")
    print(f"Klaar: {len(pages)} pagina's, {len(stories)} verhalen, {len(_img_cache)} foto's -> _site/")
    for n in notes:
        print("Opmerking:", n)
    if problems:
        print("Let op:")
        for p in sorted(set(problems)):
            print("  -", p)
        sys.exit(1)


if __name__ == "__main__":
    main()
