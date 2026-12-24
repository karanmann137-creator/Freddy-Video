"""Draws the invented phone screens and calendar pages for the ads-bill video (plain Pillow, no real data)."""
from PIL import Image, ImageDraw, ImageFont
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/art/adsbill"); os.makedirs(OUT, exist_ok=True)
B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"; R = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
F = lambda s, b=True: ImageFont.truetype(B if b else R, s)
W, H = 780, 1650
def screen(bg="#101828"):
    im = Image.new("RGB", (W, H), bg); return im, ImageDraw.Draw(im)
def center(d, y, t, f, fill="#fff", w=W):
    bb = d.textbbox((0, 0), t, font=f); d.text(((w-(bb[2]-bb[0]))/2, y), t, font=f, fill=fill)
def bubble(d, y, who, msg, col, h=250):
    d.rounded_rectangle((40, y, W-40, y+h), 40, fill="#1e293b"); d.ellipse((70, y+40, 170, y+140), fill=col)
    d.text((200, y+36), who, font=F(40), fill="#94a3b8"); d.text((200, y+96), msg, font=F(46), fill="#fff")
# ad payment reminder
im, d = screen(); center(d, 300, "Reminder", F(60), "#94a3b8"); center(d, 560, "Ad payment", F(110)); center(d, 710, "tomorrow", F(110), "#ff8a3c"); im.save(f"{OUT}/adpay.png")
# boost button, then boosted
im, d = screen(); center(d, 260, "Your ad", F(70), "#94a3b8"); d.rounded_rectangle((80, 560, W-80, 1040), 40, fill="#1e293b"); center(d, 760, "Handyman work", F(56), "#e2e8f0")
d.rounded_rectangle((120, 1200, W-120, 1420), 60, fill="#ea6b14"); center(d, 1255, "Boost ad", F(100)); im.save(f"{OUT}/boost.png")
im, d = screen(); center(d, 260, "Your ad", F(70), "#94a3b8"); d.rounded_rectangle((80, 560, W-80, 1040), 40, fill="#1e293b"); center(d, 760, "Handyman work", F(56), "#e2e8f0")
d.rounded_rectangle((120, 1200, W-120, 1420), 60, fill="#16a34a"); center(d, 1255, "Boosted", F(100)); im.save(f"{OUT}/boosted.png")
# three new messages stacking (placeholders, no readable text needed)
cols = ["#f59e0b", "#38bdf8", "#a78bfa"]
for n in (1, 2, 3):
    im, d = screen(); center(d, 150, "New messages", F(64), "#94a3b8")
    for i in range(n): bubble(d, 330+i*330, "New caller", "Calling about your ad", cols[i], 270)
    im.save(f"{OUT}/notif{n}.png")
# thread: three senders, big text
msgs = [("Caller", "Sorry, wrong number!", "#f59e0b"), ("Caller", "Can you come out to Okotoks?", "#38bdf8"), ("Caller", "Thanks! I'll get back to you.", "#a78bfa")]
for n in (1, 2, 3):
    im, d = screen(); center(d, 120, "Messages", F(66), "#94a3b8")
    for i in range(n):
        y = 300+i*430; d.rounded_rectangle((40, y, W-40, y+380), 50, fill="#1e293b"); d.ellipse((70, y+40, 190, y+160), fill=msgs[i][2])
        d.text((230, y+70), msgs[i][0]+" "+str(i+1), font=F(44), fill="#94a3b8")
        words = msgs[i][1].split(); lines = []; cur = ""
        for w in words:
            if d.textlength(cur+" "+w, font=F(58)) > W-140 and cur: lines.append(cur); cur = w
            else: cur = (cur+" "+w).strip()
        lines.append(cur)
        for k, l in enumerate(lines): d.text((70, y+190+k*70), l, font=F(58), fill="#fff")
    im.save(f"{OUT}/th{n}.png")
# phone clock
im, d = screen("#0b1020"); center(d, 520, "6:40", F(300)); center(d, 860, "Wednesday, December 30", F(52), "#94a3b8"); im.save(f"{OUT}/clock.png")
# calendars (square-ish page, 4:5)
def cal(name, month, circle=None, note=None):
    cw, ch = 800, 1000; im = Image.new("RGB", (cw, ch), "#f4f1e8"); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, cw, 170), fill="#b91c1c"); center(d, 40, month, F(100), "#fff", cw)
    left = 20; top = 250; cwid = (cw-2*left)/7; chh = (ch-top-30)/5
    for i, n in enumerate("SMTWTFS"): d.text((left+i*cwid+cwid/2-14, 190), n, font=F(44), fill="#444")
    for r in range(6):
        d.line((left, top+r*chh, cw-left, top+r*chh), fill="#888", width=3)
    for c in range(8): d.line((left+c*cwid, top, left+c*cwid, top+5*chh), fill="#888", width=3)
    first = {"DECEMBER": 2, "JANUARY": 5}[month]; days = 31
    for dd in range(1, days+1):
        k = first+dd-1; r, c = k//7, k % 7
        if r > 4: continue
        d.text((left+c*cwid+10, top+r*chh+6), str(dd), font=F(34), fill="#222")
    if circle:
        k = first+circle-1; r, c = k//7, k % 7; cx, cy = left+c*cwid+cwid/2, top+r*chh+chh/2
        d.ellipse((cx-60, cy-52, cx+60, cy+52), outline="#dc2626", width=9)
    im.save(f"{OUT}/{name}.png")
cal("cal_dec", "DECEMBER", circle=22); cal("cal_jan", "JANUARY")
print("ok")
