import math,subprocess,tempfile,sys,shutil
from lib import *; import data
from site_record import RING
# Films every screen used in src/videos/HowItWorks.tsx: python3 tools/howitworks/rec.py [clip ...]
VW,VH=700,540; FPS=30; OUT="/home/claude/freddy-video/public/site/howitworks/"
Path(OUT).mkdir(parents=True,exist_ok=True)
HIDE="""()=>{for(const e of document.querySelectorAll('div'))if(e.children.length<4&&/^We saved your progress/.test(e.textContent.trim())){e.style.display='none'}}"""
def film(b,name,open_,steps):
    pg=page(b,1.8,VW,VH); pg.on("pageerror",lambda e:print(name,"ERR",str(e)[:160])); open_(pg); pg.evaluate(CLEAN); pg.evaluate(HIDE)
    tmp=tempfile.mkdtemp(); n=0
    def snap(k=1):
        nonlocal n
        d=pg.screenshot(type="jpeg",quality=94)
        for _ in range(k): Path(f"{tmp}/{n:05d}.jpg").write_bytes(d); n+=1
    def ease(y1,secs):
        y0=pg.evaluate("scrollY"); y1=max(0,min(y1,pg.evaluate("document.documentElement.scrollHeight-innerHeight"))); k=max(2,round(secs*FPS))
        for i in range(1,k+1): pg.evaluate("y=>scrollTo(0,y)",y0+(y1-y0)*(1-math.cos(math.pi*i/k))/2); snap()
    vis=lambda sel: pg.locator(sel).locator("visible=true").first
    for s in steps:
        k,a=s[0],s[1:]
        try:
            if k=="wait":
                for _ in range(max(1,round(a[0]*FPS/5))): snap(5)
            elif k=="jump": y=pg.evaluate("scrollY")+vis(a[0]).bounding_box()["y"]-a[1]; pg.evaluate("y=>scrollTo(0,y)",y); pg.wait_for_timeout(500)
            elif k=="to": ease(pg.evaluate("scrollY")+vis(a[0]).bounding_box()["y"]-a[1],a[2])
            elif k=="tap":
                l=vis(a[0]); bx=l.bounding_box(); x,y=bx["x"]+min(bx["width"]/2,170),bx["y"]+bx["height"]/2
                for i in range(5): pg.evaluate(RING,[x,y,(i+1)/5]); snap()
                pg.mouse.click(x,y); pg.wait_for_timeout(350); pg.evaluate(HIDE)
                for i in range(5): pg.evaluate(RING,[x,y,1-(i+1)/5]); snap()
            elif k=="type":
                for i in range(0,len(a[0]),a[1]): pg.keyboard.type(a[0][i:i+a[1]]); snap(a[2])
            elif k=="fill": vis(a[0]).fill(a[1]); pg.wait_for_timeout(400)
            elif k=="click": vis(a[0]).click(); pg.wait_for_timeout(900); pg.evaluate(HIDE)
            elif k=="file": pg.locator(a[0]).set_input_files(a[1]); pg.wait_for_timeout(700)
        except Exception as e: print(name,s,"FAIL",str(e)[:160])
    subprocess.run(["ffmpeg","-v","error","-y","-framerate","30","-i",tmp+"/%05d.jpg","-c:v","libx264","-crf","16","-preset","fast","-pix_fmt","yuv420p","-g","10",OUT+name+".mp4"],check=True)
    shutil.rmtree(tmp); print(name,n); pg.context.close()
def dash(role,tab="",**k):
    def o(pg):
        r,path,t=fake_dash.target(f"{role}:{tab}"); data.login(pg,r,**k); go(pg,path); fake_dash.settle(pg,t)
    return o
def onb(step,**d):
    def o(pg):
        base=dict(step=step,selectedSpec=[],selectedArea=[],form=dict(workType="handyman")); base.update(d)
        pg.add_init_script("localStorage.setItem('ff_contractor_draft',JSON.stringify("+json.dumps(base)+"))"); go(pg,"/contractor-onboarding")
    return o
url=lambda u:lambda pg:go(pg,u)
JOB="New dishwasher needs hooking up. The old one is already out."
subprocess.run(["ffmpeg","-v","error","-y","-i",data.PUB+"appliance-before.webp","/tmp/dishwasher-spot.jpg"]); subprocess.run(["ffmpeg","-v","error","-y","-i",data.PUB+"appliance-after.webp","/tmp/after.jpg"])
nxt="button:has-text('Next')"
def earn(**k):
    def o(pg):
        pg.set_viewport_size({"width":1120,"height":540}); dash("pro",**k)(pg)
        pg.locator("button:has-text('Earnings')").locator("visible=true").first.click(); pg.wait_for_timeout(900)
        pg.set_viewport_size({"width":VW,"height":VH}); pg.wait_for_timeout(900)
        # the cash-out card and totals need live Stripe data, so leave them out of the picture
        pg.evaluate("""()=>{const all=[...document.querySelectorAll('div')];const leaf=t=>all.filter(e=>e.children.length===0&&e.textContent.trim().toLowerCase()===t).pop();
          const c=leaf('cash out now'); if(c) c.style.display='none';
          let r=all.filter(e=>/ready to cash out/i.test(e.textContent)&&e.offsetWidth>500).pop(); if(r){while(parseFloat(getComputedStyle(r).borderTopLeftRadius)<10)r=r.parentElement; r.style.display='none'}
          const t=leaf('total earned'); if(t){let e=t;while(e.parentElement&&!/active jobs/i.test(e.innerText))e=e.parentElement;e.style.display='none'}}""")
    return o
S={
"c1-home":(url("/"),[("wait",.5),("tap","textarea"),("type",JOB[:32],1,1),("wait",1)]),
"c2-describe":(url("/client-onboarding"),[("fill","textarea",JOB[:33]),("jump","textarea",150),("click","textarea"),("type",JOB[33:],2,1),("wait",1)]),
"c3-photo":(url("/client-onboarding"),[("fill","textarea",JOB),("fill","input[type=email]","sample@example.com"),("fill","input[autocomplete=postal-code]","T3A 1J9"),("click",nxt),("click",nxt),("wait",.35),("file","#co-photo-upload","/tmp/dishwasher-spot.jpg"),("wait",1.4)]),
"c4-area":(url("/client-onboarding"),[("fill","textarea",JOB),("jump","input[autocomplete=postal-code]",190),("click","input[autocomplete=postal-code]"),("wait",.15),("type","T3A 1J9",1,3),("wait",1.6)]),
"c5-estimates":(dash("client"),[("wait",.5),("to","text=Your estimates",70,.9),("wait",2)]),
"c6-chat":(dash("client"),[("jump","text=Your estimates",70),("wait",.2),("tap","button:has-text('Ask a question')"),("wait",.2),("click","textarea"),("type","Can you take the old one away?",1,1),("wait",1.2)]),
"c7-choose":(dash("client"),[("jump","text=Your estimates",70),("wait",.35),("tap","button:has-text('Choose')"),("wait",1.5)]),
"c8-deposit":(dash("client",state="scheduled",contract="signed"),[("jump","text=You only pay a",130),("wait",.5),("to","text=You only pay a",50,.8),("wait",1.8)]),
"c9-confirm":(dash("client",state="pending_confirmation",pay="held",contract="signed"),[("jump","text=Your contractor marked this complete",60),("wait",1.1),("to","button:has-text('Confirm & release')",330,.8),("wait",.3),("tap","button:has-text('Confirm & release')"),("wait",1.6)]),
"p1-basics":(url("/contractor-onboarding"),[("jump","input[autocomplete=given-name]",112),("wait",.7),("tap","input[autocomplete=given-name]"),("type","Sam",1,3),("tap","input[autocomplete=family-name]"),("type","Taylor",1,2),("wait",1.6)]),
"p2-trades":(onb(2,selectedSpec=["Appliance Repair"]),[("jump","input[placeholder^='Search your trade']",130),("wait",.3),("tap","button:has-text('Carpentry')"),("wait",.2),("tap","button:has-text('Drywall')"),("wait",2)]),
"p3-creds":(onb(4),[("wait",.1),("tap","label:has-text('I carry liability insurance')"),("wait",.15),("tap","label:has-text('I operate alone')"),("wait",1.5)]),
"p4-area":(onb(3),[("jump","text=Where You Work",60),("wait",.1),("tap","button:has-text('NW')"),("tap","button:has-text('SW')"),("wait",1.5)]),
"p5-payouts":(dash("pro"),[("wait",.3),("to","text=Get set up",90,.8),("wait",2.2)]),
"p6-bid":(dash("pro","Available"),[("jump","text=Client is flexible",150),("tap","button:has-text('Place a bid')"),("to","input[placeholder='Price $']",300,.5),("tap","input[placeholder='Price $']"),("type","185",1,4),("wait",1.5)]),
"p7-agreement":(dash("pro",state="scheduled"),[("jump","text=Service agreement — required",50),("wait",1.4),("tap","button:has-text('Upload my own')"),("wait",2.2)]),
"p8-photos":(dash("pro",state="in_progress",pay="held",contract="signed"),[("jump","text=Before & after photos",105),("wait",1.3),("file","input[type=file] >> nth=-1","/tmp/after.jpg"),("jump","text=Before & after photos",105),("wait",3)]),
"p9-feed":(dash("pro","Available"),[("wait",.2),("to","text=Client is flexible",150,1.0),("wait",1)]),
"p10-earn":(earn(state="pending_confirmation",pay="held",contract="signed"),[("wait",6.2)]),
}
if __name__=="__main__":
    start_server(); want=sys.argv[1:]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for k,(o,s) in S.items():
            if want and k not in want: continue
            try: film(b,k,o,s)
            except Exception as e: print(k,"OPEN FAIL",str(e)[:300])
