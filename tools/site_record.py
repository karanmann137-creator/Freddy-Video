#!/usr/bin/env python3
"""Record a smooth clip of the real Freddy Fix It site being used, for a video. Same local copy of the site as site_shots.py:
no login, no database, no real customer data.

  python3 tools/site_record.py <slug> <name> <path> step [step ...]

Steps, played in order:
  wait:1.2                    hold for 1.2 s
  scroll:900:2                glide to 900 px down the page over 2 s
  tap:TEXT                    tap the visible button, link or field with this text, label or placeholder (a ring shows the touch)
  type:TEXT                   type into the field last tapped, a letter at a time
Example:
  python3 tools/site_record.py sink post / wait:0.6 "tap:css=textarea" "type:Kitchen sink drains slow" wait:1
  (tap: also takes css=SELECTOR)

Writes public/site/<slug>/<name>.mp4 (1080x2338, 30 fps) and prints its length in frames and the time of each step.
Paths client: and pro:Available film the real dashboards on an invented account (fake_dash.py); there, tapping any button is fine.
On every other page never submit a form, and type only a made-up job with no name, address, phone or email.
"""
import math, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from site_shots import brand_fonts, story, CLEAN, PORT, REPO, SITE, ensure_site, start_server

FPS = 30
RING = """([x,y,k]) => { let r=document.getElementById('__tap'); if(!r){r=document.createElement('div');r.id='__tap';document.body.appendChild(r)}
 r.style.cssText=`position:fixed;z-index:2147483647;pointer-events:none;border-radius:50%;left:${x-26}px;top:${y-26}px;width:52px;height:52px;`+
 `background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.9);box-shadow:0 2px 10px rgba(0,0,0,.35);opacity:${k};transform:scale(${1.5-.6*k})` }"""


def main():
    if len(sys.argv) < 5: sys.exit(__doc__)
    st = story(sys.argv)
    if st: i = sys.argv.index("--story"); del sys.argv[i:i + 2]
    slug, name, path, steps = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
    ensure_site(); start_server()
    out = REPO / "public" / "site" / slug; out.mkdir(parents=True, exist_ok=True); f = out / f"{name}.mp4"
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1080 / 390, color_scheme="dark", has_touch=True)
        brand_fonts(pg)
        dash = path.split(":")[0] in ("client", "pro") and ":" in path
        if dash:
            import fake_dash
            role, path, tab = fake_dash.target(path); fake_dash.login(pg, role, st)
        url = f"file://{SITE}/reference/dashboard-concept-v2.html" if path == "concept" else f"http://localhost:{PORT}{path}"
        pg.goto(url, wait_until="networkidle"); pg.wait_for_timeout(1500)
        if dash: fake_dash.settle(pg, tab)
        pg.evaluate(CLEAN)
        pg.add_style_tag(content="html{scroll-behavior:auto!important} ::-webkit-scrollbar{display:none}")
        if "/login" in pg.url and path != "/login": sys.exit(f"{path} needs a login; use /ui-lab or concept")
        n = 0
        def snap(copies=1):
            nonlocal n
            first = f"{tmp}/{n:05d}.jpg"; pg.screenshot(path=first, type="jpeg", quality=92); data = Path(first).read_bytes(); n += 1
            for _ in range(copies - 1): Path(f"{tmp}/{n:05d}.jpg").write_bytes(data); n += 1
        for s in steps:
            kind, _, arg = s.partition(":"); print(f"frame {n:4d}  {s}", flush=True)
            if kind == "wait":
                for _ in range(max(1, round(float(arg) * FPS / 6))): snap(6)
            elif kind == "scroll":
                y1, _, secs = arg.partition(":"); y0 = pg.evaluate("scrollY"); y1 = min(float(y1), pg.evaluate("document.documentElement.scrollHeight-innerHeight"))
                k = max(2, round(float(secs or 1.5) * FPS))
                for i in range(1, k + 1): pg.evaluate("y=>scrollTo(0,y)", y0 + (y1 - y0) * (1 - math.cos(math.pi * i / k)) / 2); snap()
            elif kind == "tap":
                loc = pg.locator(arg[4:]) if arg.startswith("css=") else pg.get_by_text(arg).or_(pg.get_by_placeholder(arg)).or_(pg.get_by_label(arg))
                loc = loc.locator("visible=true").first; loc.scroll_into_view_if_needed(timeout=5000); bx = loc.bounding_box()
                x, y = bx["x"] + min(bx["width"] / 2, 170), bx["y"] + bx["height"] / 2
                for i in range(6): pg.evaluate(RING, [x, y, (i + 1) / 6]); snap()
                before = pg.url; pg.mouse.click(x, y); pg.wait_for_timeout(500)
                if pg.url != before: pg.wait_for_load_state("networkidle"); pg.evaluate(CLEAN)
                for i in range(6): pg.evaluate(RING, [x, y, 1 - (i + 1) / 6]); snap()
            elif kind == "type":
                for ch in arg: pg.keyboard.type(ch); snap(2)
            else: sys.exit(f"unknown step {s}")
        b.close()
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{tmp}/%05d.jpg", "-vf", "scale=1080:-2", "-c:v", "libx264", "-crf", "17",
                        "-pix_fmt", "yuv420p", "-g", "15", str(f)], check=True)
    print(f"{f}  {n} frames ({n / FPS:.1f} s)")


if __name__ == "__main__": main()
