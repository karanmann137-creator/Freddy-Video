#!/usr/bin/env python3
"""Screenshot the real Freddy Fix It site, built from its code, for use inside a video.

The live site (freddyfixit.ca) cannot be reached from the build workspace, and the real
dashboards need a login and show customers' data, so this builds the site from its public
repo, runs it locally with no database, and photographs the pages.

  python3 tools/site_shots.py <slug> name=/path [name=/path#600 ...]
  python3 tools/site_shots.py <slug> --list        # show the pages you can shoot

  /path         a route of the site, e.g. /  /for-contractors  /get-a-quote  /ui-lab
  #600          scroll down 600 px before the shot (phone pixels)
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
        for job in jobs:
            name, target = job.split("=", 1)
            path, _, scroll = target.partition("#")
            url = (f"file://{SITE}/reference/dashboard-concept-v2.html" if path == "concept"
                   else f"http://localhost:{PORT}{path}")
            pg.goto(url, wait_until="networkidle")
            pg.wait_for_timeout(1200)
            pg.evaluate(CLEAN)
            if scroll:
                pg.evaluate(f"window.scrollTo(0, {int(scroll)})")
            pg.wait_for_timeout(600)
            if "/login" in pg.url and path != "/login":
                print(f"WARNING {name}: {path} needs a login and was redirected; "
                      f"use /ui-lab or concept for dashboard screens")
            f = out / f"{name}.png"
            pg.screenshot(path=str(f), full_page=full)
            print(f)
        b.close()


if __name__ == "__main__":
    main()
