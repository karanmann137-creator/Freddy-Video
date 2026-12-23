# invented account data for the two walkthroughs: one job (a dishwasher install), start to finish
import fake_dash as F, json, base64
PUB="/home/claude/freddy-video/../freddy-fixit-site/public/before-after/"
STORY={"job":"New dishwasher needs hooking up","details":"Old one is already out. Water line and drain are there.","service":"Appliance Repair / Install","area":"NW Calgary"}
def login(pg,role,state=None,pay="unpaid",contract="none"):
    orig=F.rows
    def rows(r,st):
        me,T,R=orig(r,st)
        F_=lambda n:F.uid(n)
        for t in T["client_requests"]: t["photo_path"]="req/before.jpg"; t["photo_paths"]=["req/before.jpg"]
        for x in R["list_open_jobs"]: x["photo_path"]="req/before.jpg"
        ex=[("Bathroom fan replacement. Old one hums and barely pulls.","Electrical Work","Renfrew"),("Two interior doors stick. Need planing and rehanging.","Carpentry","Killarney")]
        for x,(d,s,a) in zip(R["list_open_jobs"][1:],ex): x.update(job_description=d,service_needed=s,location=a+", Calgary",photo_path=None)
        msgs=["Can come Thursday after four. Includes the hookup and a leak test.","I'd bring a new supply line just in case. Free Friday morning.","Available this week. I can haul away the packaging too."]
        for b,m in zip(T["bids"],msgs): b["message"]=m
        for d in R["get_contractor_directory"]: d["rating"]=None
        if state:
            req=T["client_requests"][0]; req.update(status="matched",assigned_contractor_id=F.PRO); T["bids"]=[]
            tot=round(185*1.03,2)
            j=dict(id=F.uid(300),request_id=req["id"],contractor_id=F.PRO,client_id=F.CLIENT,user_id=F.CLIENT,service_needed=req["service_needed"],service=req["service_needed"],job_description=req["job_description"],location=req["location"],address="",status=state,amount=185,payment_status=pay,
              created_at=F.ago(hours=3),scheduled_at="2027-01-07T23:00:00+00:00",schedule_proposed_at=F.ago(hours=2),client_approved_at=F.ago(hours=1) if state!="assigned" else None,is_milestone=False,deposit_rate=.4,funded_amount=0 if pay=="unpaid" else tot,total_charged=None if pay=="unpaid" else tot,fully_funded=pay!="unpaid",
              before_photo_path=None,completion_photo_path=None,quote_items=[],request=dict(req),client=dict(first_name="Jordan"),estimate_amount=185,profiles=dict(first_name="Jordan",last_name="M."),contractor_payout=None,job_address="Sample address",client_confirmed_visit_at=F.ago(minutes=30),address_confirmed_at=F.ago(minutes=50),service_address="Sample address")
            if state in("in_progress","pending_confirmation","completed"): j.update(before_photo_path="j/before.jpg",started_at=F.ago(hours=2),on_my_way_at=F.ago(hours=3))
            if state in("pending_confirmation","completed"): j.update(completion_photo_path="j/after.jpg",completed_at=F.ago(minutes=20))
            if state=="completed": j.update(client_confirmed_at=F.ago(minutes=5),payment_status="released",contractor_payout=172.05,released_at=F.ago(minutes=5))
            T["jobs"]=[j]
        
        for c in T["contractors"]: c.update(total_earned=172.05 if state else 0,specialties=["Appliance Repair","Carpentry"],setup_skipped=[])
        T["job_contracts"]=[dict(job_id=F.uid(300),status=contract)] if contract!="none" else []
        R["contract_signed"]=contract=="signed"; R["contract_required"]=True; R["contract_ready"]=None
        R["get_job_contract"]=None if contract=="none" else dict(id=F.uid(400),job_id=F.uid(300),status=contract,source="generated",body_md="",signed_at=F.ago(minutes=40))
        R["get_contractor_profile"]=[R["get_contractor_directory"][0]] if isinstance(R.get("get_contractor_directory"),list) else None
        R["build_contract_body"]="# Service Agreement\n\n**Contractor:** Sam's Repairs (Sam T.)\n\n**Client:** Jordan M.\n\n**Service:** Appliance Repair / Install\n\n## Scope of work\n\nNew dishwasher needs hooking up. Old one is already out. Water line and drain are there.\n\n## Price & payment\n\nJob price $185.00 + service fee $5.55 = total $190.55.\n\nYou pay this in two parts:\n\n- $79.55 when you book — a 40% deposit on the job price, plus the service fee.\n- $111.00 once the work is finished."  # same wording as the site's build_contract_body()
        R["platform_commission_rate"]=.07
        return me,T,R
    F.rows=rows
    F.login(pg,role,STORY); F.rows=orig
    H={"access-control-allow-origin":"*","access-control-allow-headers":"*"}
    def storage(rt):
        u=rt.request.url
        if rt.request.method=="OPTIONS": return rt.fulfill(status=200,headers=H,body="ok")
        import re
        m=re.search(r"(before|after)\.jpg",u)
        if "/object/sign/" in u and "token=" not in u:
            p=u.split("/storage/v1")[1]; return rt.fulfill(status=200,headers=H,content_type="application/json",body=json.dumps({"signedURL":p+"?token=x"}))
        if not m and "/object/" in u and rt.request.method=="GET": m=re.search("(after)","after")
        if m and rt.request.method=="GET": return rt.fulfill(status=200,headers=H,content_type="image/webp",body=open(PUB+f"appliance-{m[1]}.webp","rb").read())
        return rt.fulfill(status=200,headers=H,content_type="application/json",body="{}")
    pg.route("http://127.0.0.1:9/storage/**",storage)
