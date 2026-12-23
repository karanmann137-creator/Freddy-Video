import sys,json,re
sys.path.insert(0,__import__("os").path.join(__import__("os").path.dirname(__file__),".."))
from site_shots import *; import fake_dash
from playwright.sync_api import sync_playwright
W,H=1120,630
def page(b,scale=1920/1120,w=W,h=H):
    pg=b.new_context(viewport={"width":w,"height":h},device_scale_factor=scale,color_scheme="dark").new_page(); brand_fonts(pg); return pg
def go(pg,path):
    pg.goto(f"http://localhost:{PORT}{path}",wait_until="networkidle"); pg.wait_for_timeout(1200); pg.evaluate(CLEAN)
    pg.add_style_tag(content="html{scroll-behavior:auto!important} ::-webkit-scrollbar{display:none}")
