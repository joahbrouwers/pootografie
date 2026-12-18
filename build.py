"""Bouwt de Pootografie-website.

Teksten en foto's staan in content/ (aan te passen via Pages CMS),
de opmaak in src/ en static/. Dit script maakt daar de echte website
van in de map _site/. Op GitHub gebeurt dit automatisch na elke wijziging.

Lokaal:  python build.py
"""
import glob
import hashlib
import os
import re
import shutil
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
SITEMAP_SKIP = {"404", "bedankt", "privacy", "algemene-voorwaarden"}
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
            if not os.path.exists(cached):
                os.makedirs(CACHE, exist_ok=True)
                small = im.convert("RGB").resize((w, h), Image.LANCZOS) if w != W else im.convert("RGB")
                small.save(cached, "JPEG", quality=82, optimize=True, progressive=True)
            name = f"{stem}-w{w}.jpg"
            dest = os.path.join(OUT, "img", "r", name)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            shutil.copyfile(cached, dest)
            out.append(("img/r/" + quote(name), w, h))
    _img_cache[path] = out
    return out


def img(path):
    if not path:
        return 'src=""'
    v = _variants(path)
    if not v:
        return f'src="{quote(str(path).lstrip("/"))}"'
    url, w, h = v[-1]
    srcset = ", ".join(f"{u} {vw}w" for u, vw, _ in v)
    return f'src="{url}" srcset="{srcset}" width="{w}" height="{h}"'


def big(path):
    v = _variants(path) if path else None
    return v[-1][0] if v else quote(str(path or "").lstrip("/"))


# Media queries per apparaat (zelfde grenzen als in de CSS; iPad ook herkend aan het touchscreen)
MQ_PHONE = "(max-width: 760px)"
MQ_IPAD = "(min-width: 761px) and (max-width: 1100px), (min-width: 761px) and (any-pointer: coarse)"


def _srcset(path):
    v = _variants(path) if path else None
    return ", ".join(f"{u} {vw}w" for u, vw, _ in v) if v else ""


def pic(laptop, telefoon=None, ipad=None, alt="", sizes="100vw", lazy=True):
    """<picture> met een eigen foto per apparaat. Lege telefoon/iPad-foto: de laptopfoto wordt gebruikt."""
    from markupsafe import Markup, escape
    parts = ["<picture>"]
    if telefoon:
        ss = _srcset(telefoon)
        if ss:
            parts.append(f'<source media="{MQ_PHONE}" srcset="{ss}" sizes="100vw">')
    if ipad:
        ss = _srcset(ipad)
        if ss:
            parts.append(f'<source media="{MQ_IPAD}" srcset="{ss}" sizes="50vw">')
    load = ' loading="lazy"' if lazy else ""
    parts.append(f'<img alt="{escape(alt or "")}"{load} sizes="{sizes}" {img(laptop)}>')
    parts.append("</picture>")
    return Markup("".join(parts))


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
    env.filters.update(rich=rich, para=para, inline=inline, lines=lines, story_body=story_body)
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
    env.globals.update(img=img, big=big, pic=pic, site=site, reviews=reviews, verhalen=stories, v=version)

    pages = []
    for tpl in sorted(glob.glob(os.path.join(SRC, "pages", "*.html"))):
        name = os.path.splitext(os.path.basename(tpl))[0]
        if name in hidden:
            continue
        c = load_yaml(os.path.join(CONTENT, "pages", name + ".yml"))
        html = strip_links(env.get_template("pages/" + name + ".html").render(c=c), hidden)
        open(os.path.join(OUT, name + ".html"), "w", encoding="utf-8", newline="\n").write(html)
        pages.append(name)

    story_tpl = env.get_template("verhaal.html")
    for s in stories:
        html = strip_links(story_tpl.render(s=s), hidden)
        open(os.path.join(OUT, f"verhaal-{s['slug']}.html"), "w", encoding="utf-8", newline="\n").write(html)

    urls = [n for n in SITEMAP_ORDER if n in pages] + [n for n in pages if n not in SITEMAP_ORDER and n not in SITEMAP_SKIP]
    locs = [SITE_URL if n == "index" else f"{SITE_URL}{n}.html" for n in urls]
    locs += [f"{SITE_URL}verhaal-{s['slug']}.html" for s in stories]
    xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    xml += [f"  <url><loc>{u}</loc></url>" for u in locs]
    xml.append("</urlset>")
    open(os.path.join(OUT, "sitemap.xml"), "w", encoding="utf-8", newline="\n").write("\n".join(xml) + "\n")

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
