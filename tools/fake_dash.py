"""Run the real dashboards offline on an invented account, so they can be filmed without a login or anyone's data.

Every request the site makes to its database is answered here, inside the workspace. Nothing is sent anywhere and nothing real is read,
so tapping "send estimate" or "pick" is fine on these pages (and only these).
Used through site_shots.py and site_record.py: put client: or pro: in front of a tab instead of a path (see CAST for what is on them).
Match the screen to the video's story with a file of changes, --story story.json:
  {"job": "Kitchen sink drains slow", "details": "...", "service": "Plumbing", "area": "Bridgeland", "photo": null}
"""
import base64, json, re, time
from datetime import datetime, timedelta, timezone

NOW = datetime.now(timezone.utc)
ago = lambda **k: (NOW - timedelta(**k)).isoformat()
uid = lambda n: f"00000000-0000-4000-8000-{n:012d}"
CLIENT, PRO = uid(1), uid(2)
STORY = {"job": "Kitchen sink drains slow", "details": "Kitchen sink in a basement suite drains slow and gurgles when the washer runs. Tenant is home after four.", "service": "Plumbing", "area": "Bridgeland, Calgary"}
# Invented people. First names and initials only; never swap in a real person.
CAST = {"client": ("Jordan", "M."), "pros": [("Sam", "T.", 185, "Can come Thursday after four. Price covers clearing the drain and checking the washer line."),
        ("Priya", "N.", 210, "I'd check the shared drain first. Free Friday morning."), ("Eli", "R.", 240, "Available this week. Includes a camera look if it needs one.")]}


FACE = "data:image/svg+xml;base64," + base64.b64encode(b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#2b3a55"/><circle cx="40" cy="31" r="14" fill="#ea6b14"/><path d="M12 80a28 28 0 0 1 56 0z" fill="#ea6b14"/></svg>').decode()


def rows(role, st):
    me = CLIENT if role == "client" else PRO
    f, l = CAST["client"] if role == "client" else CAST["pros"][0][:2]
    req = dict(id=uid(100), user_id=CLIENT, service_needed=st["service"], job_description=f"{st['job']}. {st['details']}", preferred_schedule="This week", location=st["area"], status="pending",
               created_at=ago(hours=5), first_name=CAST["client"][0], photo_path=None, photo_paths=[], budget_flexible=True, budget_min=None, budget_max=None, recurring=False, is_recurring=False,
               bid_count=0 if role == "contractor" else 3, assigned_contractor_id=None, estimated_quote=None, quote_notes=None, vehicle_details=None, recurring_frequency=None, my_amount=None, my_bid_id=None, is_preferred=False)
    more = [dict(req, id=uid(101), service_needed=st["service"], job_description="Bathroom tap drips. Hot side, for about three weeks. Rental unit, vacant.", location="Renfrew, Calgary", created_at=ago(hours=9)),
            dict(req, id=uid(102), service_needed=st["service"], job_description="Toilet keeps running after a flush. Main floor bathroom.", location="Killarney, Calgary", created_at=ago(hours=20))]
    con = lambda i, p: dict(id=i, first_name=p[0], last_name=p[1], company_name=f"{p[0]}'s Repairs", status="active", specialties=[st["service"]], availability=["Weekdays"], hourly_rate=95, min_callout=None, gst_number=None,
               stripe_account_id="sample", stripe_payouts_enabled=True, stripe_charges_enabled=True, setup_skipped=["portfolio", "google", "pricing", "goal"], total_earned=0, photo_url=FACE, id_verified=False, work_type="handyman", licensed=True, license_number="SAMPLE", has_liability_insurance=True, has_wcb=True, insurance_provider="Sample", insurance_expiry="2099-01-01",
               insurance_expiry_date="2099-01-01", wcb_issued_date="2026-01-01", operates_alone=True, doc_urls={k: "sample" for k in ("licence", "license", "insurance", "wcb", "id")}, service_area=["NW", "NE", "SW", "SE"], years_of_experience=8,
               review_status="approved", jobs_dispatched=0, total_jobs=0, rating=None, rating_count=0, weekly_goal=None, google_reviews_url=None,
               insurance_on_file=False, wcb_on_file=False, price_grade=None, created_at=ago(days=90), bio="Small plumbing repairs.", service_areas=["Calgary"], years_experience=8)
    bids = [dict(id=uid(200 + i), request_id=req["id"], contractor_id=PRO if i == 0 else uid(20 + i), amount=p[2], message=p[3], status="pending", price_low=None, price_high=None, walkthrough_requested=False,
                 created_at=ago(hours=4 - i), labour_amount=None, parts_amount=None, callout_amount=None, assumptions=None, subject_to_inspection=False) for i, p in enumerate(CAST["pros"])]
    dirs = [con(b["contractor_id"], CAST["pros"][i]) for i, b in enumerate(bids)]
    T = {"profiles": [dict(id=me, role=role, first_name=f, last_name=l, email="sample@example.com", phone="000 000 0000", location=st["area"], created_at=ago(days=90), photo_url=None)],
         "contractors": [con(PRO, CAST["pros"][0])], "client_requests": [req], "bids": bids if role == "client" else [], "jobs": [], "messages": []}
    R = {"list_open_jobs": [req] + more, "get_contractor_directory": dirs, "platform_fee_rate": .03, "platform_deposit_rate": .4, "ensure_profile": role, "get_contractor_earnings_stats": None,
         "get_match_scores": [], "list_my_pros": [], "list_my_recurring_plans": [], "contractor_response_stats": []}
    return me, T, R


def target(t):
    """'client:' or 'pro:Available' -> (role, path, tab to open)."""
    who, _, tab = t.partition(":")
    return {"client": ("client", "/client-dashboard", tab), "pro": ("contractor", "/contractor-dashboard", tab)}[who]


def settle(page, tab):
    """Close the set-up pop-ups and open a tab from the bottom bar (My Jobs, Available, Requests, Messages, Account)."""
    page.wait_for_timeout(1500)
    page.evaluate("""() => { document.querySelectorAll('.ffu-scrim').forEach(e => { const x=[...e.querySelectorAll('button')].find(b=>/later|^×$/i.test(b.textContent.trim())); if(x) x.click() });
      for (const b of document.querySelectorAll('button')) if (/^Ignore/.test(b.textContent.trim())) b.click() }""")
    page.wait_for_timeout(700)
    if tab: page.get_by_role("button", name=re.compile("^" + re.escape(tab))).last.click(); page.wait_for_timeout(900)
    page.evaluate("scrollTo(0,0)"); page.wait_for_timeout(400)


def login(page, role, story=None):
    """role: client or contractor. Call before page.goto()."""
    st = {**STORY, **(story or {})}; me, T, R = rows(role, st)
    b64 = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
    exp = int(time.time()) + 86400
    user = dict(id=me, aud="authenticated", role="authenticated", email="sample@example.com", email_confirmed_at=ago(days=90), confirmed_at=ago(days=90), created_at=ago(days=90), app_metadata={"provider": "email"},
                user_metadata={"role": role, "first_name": T["profiles"][0]["first_name"]}, identities=[])
    tok = ".".join([b64({"alg": "HS256", "typ": "JWT"}), b64({"sub": me, "exp": exp, "role": "authenticated"}), "sample"])
    ses = dict(access_token=tok, refresh_token="sample", token_type="bearer", expires_in=86400, expires_at=exp, user=user)
    page.add_init_script(f"localStorage.setItem('sb-127-auth-token', {json.dumps(json.dumps(ses))}); localStorage.setItem('ff_seen_contractor_guide','1')")
    H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*"}

    def answer(rt):
        r = rt.request; u = r.url
        if r.method == "OPTIONS": return rt.fulfill(status=200, headers=H, body="ok")
        send = lambda d, **h: rt.fulfill(status=200, headers={**H, **h}, content_type="application/json", body=json.dumps(d))
        if "/auth/v1/user" in u: return send(user)
        if "/auth/v1/" in u: return send(ses)
        m = re.search(r"/rest/v1/(rpc/)?(\w+)", u)
        if not m: return send({})
        if m[1]: d = R.get(m[2])
        elif r.method in ("GET", "HEAD"):
            d = T.get(m[2], [])
            for k, v in re.findall(r"[?&](id|request_id|contractor_id|user_id)=eq\.([^&]+)", u): d = [x for x in d if x.get(k) == v]
        else: d = []
        n = len(d) if isinstance(d, list) else 1
        if "vnd.pgrst.object" in (r.headers.get("accept") or "") and isinstance(d, list): d = d[0] if d else None
        return send(d, **{"content-range": f"0-{max(0, n - 1)}/{n}"})
    page.route("http://127.0.0.1:9/**", answer)
