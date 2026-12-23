#!/usr/bin/env python3
"""Screenshot the real Freddy Fix It site, built from its code, for use inside a video.

The live site (freddyfixit.ca) cannot be reached from the build workspace, and the real
dashboards need a login and show customers' data, so this builds the site from its public
repo, runs it locally with no database, and photographs the pages.

  python3 tools/site_shots.py <slug> name=/path [name=/path#600 ...]
  python3 tools/site_shots.py <slug> --list        # show the pages you can shoot

  /path         a route of the site, e.g. /  /for-contractors  /get-a-quote  /ui-lab
  #600          scroll down 600 px before the shot (phone pixels)
  /ui-lab@TEXT  only the card that contains TEXT, with rounded corners and no page around it (best for a floating card)
  client:       the real client dashboard on an invented account: the story's job with three estimates in
  pro:Available the real contractor dashboard: jobs in his trade. Other tabs: pro:"My Jobs"  client:Requests  (see fake_dash.py)
                --story story.json puts the video's own job on these screens
  concept       the dashboard design mockup (reference/dashboard-concept-v2.html)
  --full        whole page as one tall image (for slow scrolls in the video)

Writes public/site/<slug>/<name>.png at 1080 px wide (phone 390x844 at 2.77x).
Use them in Remotion with staticFile("site/<slug>/<name>.png").
"""
import os, subprocess, sys, time, urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SITE = REPO.parent / "freddy-fixit-site"
PORT = 5179
PAGES = {
    "/": "client home: describe a problem, get estimates",
    "/for-contractors": "contractor sign-up pitch",
    "/get-a-quote": "client job form",
    "/client-onboarding": "client sign-up",
    "/contractor-onboarding": "contractor sign-up",
    "/services": "services list",
    "/homeowner-protection-promise": "protection promise",
    "/contractor-guide": "how it works for pros",
    "/ui-lab": "DASHBOARD: real dashboard components with sample data (scroll for more screens)",
    "concept": "DASHBOARD: design mockup of the six dashboard screens",
}


def sh(cmd, **kw):
    subprocess.run(cmd, shell=True, check=True, **kw)


def ensure_site():
    if not (SITE / ".git").exists():
        sh(f"GIT_LFS_SKIP_SMUDGE=1 git clone -q --depth 1 "
           f"https://github.com/karanmann137-creator/freddy-fixit {SITE}")
    else:
        sh(f"git -C {SITE} pull -q --ff-only || true")
    if not (SITE / "node_modules").exists():
        sh("npm ci --no-audit --no-fund --silent", cwd=SITE)
    # No database: data calls fail quietly, pages still render. Never put real keys here.
    (SITE / ".env.local").write_text(
        "VITE_SUPABASE_URL=http://127.0.0.1:9\nVITE_SUPABASE_ANON_KEY=offline\n")


def up():
    try:
        urllib.request.urlopen(f"http://localhost:{PORT}/", timeout=2)
        return True
    except Exception:
        return False


def start_server():
    if up():
        return
    subprocess.Popen(f"npx vite --port {PORT} --strictPort", shell=True, cwd=SITE,
                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                     start_new_session=True)
    for _ in range(60):
        if up():
            return
        time.sleep(1)
    sys.exit("site dev server did not start")


CLEAN = """() => {
  for (const b of document.querySelectorAll('button'))
    if (b.textContent.trim() === 'Decline') b.click();          // cookie banner
  for (const el of document.querySelectorAll('body *')) {         // chat bubble etc.
    const s = getComputedStyle(el);
    if (s.position === 'fixed' && el.getBoundingClientRect().top > innerHeight * 0.5)
      el.style.display = 'none';
  }
}"""


def brand_fonts(page):
    """Google Fonts is blocked in the workspace, so serve the site's own fonts from node_modules. Without this the pages fall back to a plain font."""
    import base64
    css = ""
    for pkg, fam, weights in (("bebas-neue", "Bebas Neue", [400]), ("dm-sans", "DM Sans", [300, 400, 500, 600, 700]), ("archivo", "Archivo", [400, 500, 600, 700])):
        for w in weights:
            f = REPO / f"node_modules/@fontsource/{pkg}/files/{pkg}-latin-{w}-normal.woff2"
            if f.exists():
                css += (f"@font-face{{font-family:'{fam}';font-weight:{w};src:url(data:font/woff2;base64,"
                        f"{base64.b64encode(f.read_bytes()).decode()}) format('woff2')}}")
    page.route("**://fonts.googleapis.com/**", lambda rt: rt.fulfill(status=200, content_type="text/css", body=css))


CARD = """t => { const hit=[...document.querySelectorAll('body *')].filter(e=>e.children.length<4&&e.textContent.trim().startsWith(t)&&e.getBoundingClientRect().width>0).pop();
  let e=hit; while(e&&e!==document.body){const s=getComputedStyle(e),b=e.getBoundingClientRect(); if(parseFloat(s.borderTopLeftRadius)>=14&&b.width>270&&b.height>90){e.setAttribute('data-shot','1');return true} e=e.parentElement} return false }"""


def story(args):
    import json
    return json.loads(Path(args[args.index("--story") + 1]).read_text()) if "--story" in args else None


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    if "--list" in args:
        for k, v in PAGES.items():
            print(f"{k:32} {v}")
        return
    slug, full = args[0], "--full" in args
    jobs = [a for a in args[1:] if "=" in a]
    ensure_site()
    start_server()
    out = REPO / "public" / "site" / slug
    out.mkdir(parents=True, exist_ok=True)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = b.new_page(viewport={"width": 390, "height": 844},
                        device_scale_factor=1080 / 390, color_scheme="dark")
        brand_fonts(pg)
        for job in jobs:
            name, target = job.split("=", 1)
            target, _, card = target.partition("@")
            path, _, scroll = target.partition("#")
            dash = path.split(":")[0] in ("client", "pro") and ":" in path
            if dash:
                import fake_dash
                pg.close(); pg = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1080 / 390, color_scheme="dark").new_page(); brand_fonts(pg)
                role, path, tab = fake_dash.target(path); fake_dash.login(pg, role, story(args))
            url = (f"file://{SITE}/reference/dashboard-concept-v2.html" if path == "concept"
                   else f"http://localhost:{PORT}{path}")
            pg.goto(url, wait_until="networkidle")
            pg.wait_for_timeout(1200)
            if dash: fake_dash.settle(pg, tab)
            pg.evaluate(CLEAN)
            if scroll:
                pg.evaluate(f"window.scrollTo(0, {int(scroll)})")
            pg.wait_for_timeout(600)
            if "/login" in pg.url and path != "/login":
                print(f"WARNING {name}: {path} needs a login and was redirected; "
                      f"use /ui-lab or concept for dashboard screens")
            f = out / f"{name}.png"
            if card:
                if not pg.evaluate(CARD, card):
                    print(f"WARNING {name}: no card found with the text {card!r}"); continue
                el = pg.locator("[data-shot]").first
                el.screenshot(path=str(f), omit_background=True)
                pg.evaluate("document.querySelectorAll('[data-shot]').forEach(e=>e.removeAttribute('data-shot'))")
            else: pg.screenshot(path=str(f), full_page=full)
            print(f)
        b.close()


if __name__ == "__main__":
    main()
