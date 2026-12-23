# Freddy targeted ads

The rulebook for the weekly ad (owner, 2026-12-22; split into two cuts and moved to the shared builder 2026-12-23). **One story a week, two cuts:** a client cut (why a client is better off on Freddy Fix It than calling the first person who comes up in a search) and a contractor cut (why a contractor is better off on it than paying to be that first person). Paid ads reach one audience at a time, so each cut speaks to one. Everything in CLAUDE.md and the playbook still applies; this file says only what is different.

## Who does what
- The "Freddy targeted ads" task (Sunday 3:40) only WRITES: two rows, one per cut, status `ready`, in the ads tab.
- The "Freddy video generator" task (Sunday 6:11) BUILDS both cuts in one run from one set of scenes. On every other day it builds regular videos and leaves the ads tab alone.

## Who
- **The client:** a busy Calgary-area landlord or property manager with a repair to sort out.
- **The contractor:** a Calgary-area tradesperson or handyman who pays for ads and still has gaps in the calendar.

## Angles
Use the pair used least recently. Each claim must still be in the playbook's WHAT WE CAN CLAIM; if one isn't, skip that pair.

| ID | Client: the old way -> the claim | Contractor: the old way -> the claim |
|---|---|---|
| B1 price | Doesn't know the price until they're at the unit -> you see the price before you choose | Drives out to quote for price shoppers -> you only send an estimate on jobs you want |
| B2 once | Explains the same repair on every call -> you describe the job once | Pays for ads and the calendar still has gaps -> jobs that match your trade come to you |
| B3 choice | One name, one price, take it or leave it -> local Calgary pros send you estimates and you pick | Pays for a lead other pros also got -> you don't pay for leads |
| B4 payment | Pays up front and hopes it gets finished -> 40% to confirm, the rest when the job is done, held until then | Evenings go to chasing callbacks and quotes -> jobs that match your trade come to you |

## Which job the ad is about
The angle says why to choose us; the job itself comes from demand. Read the playbook's THIS WEEK'S TOPICS (clients), filled every Saturday by the Freddy content research task, and use the highest-ranked job not used in any script bank tab that suits the angle. Any search figures there are for choosing only; never put them in the ad.

## The story
One job, two people, one meeting point, told twice. Each cut is 25 to 40 seconds before the jingle and must make complete sense to someone who never sees the other one.
- **Shared shots:** plan ONE list of 10 to 12 shots for the pair, inside a single 150-drawing budget: about 4 of the client's side, 4 of the contractor's, 3 used by both (opening Freddy Fix It, the estimate or job on the phone, the two meeting). Name each shot; both scripts use those names. No shot is drawn twice.
- **Its own words:** each cut has its own hook, spoken lines, captions and closing question. The first frame is that viewer's own problem.

Sections of each cut, in order:
- **[hook], [super hook]** (0 to 6 s): this viewer's problem already happening in one real place, with a clock. Client: the repair. Contractor: the gap in the calendar, the callbacks or the drive to quote, whichever the angle says.
- **[the old way]** (6 to 15 s): client: they call the first name that comes up. Contractor: he pays to be that name. That angle's problem happens on screen.
- **[the turn]** (about 3 s): this person opens Freddy Fix It. The light turns from cold to warm.
- **[why us]** (8 to 12 s): this side's one claim from the angle table, proved by one or two real website or dashboard shots of this side. This is the longest section, because the reason to choose us IS the story.
- **[the other side]** (about 3 s): a short look at the other person, placed by a wide shot and a line ("Across town, a plumber sees the job..."), so the meeting makes sense. No second claim.
- **[payoff/cta]**: the two meet: he is at her door, or his estimate is on her phone and she picks it. Never promise an outcome such as a full calendar. Then the point in one plain line for this viewer, a comment ask on `ProCard`, and the jingle.

Two people are the exception to "one character, one place" and nothing more: two places, two looks (hair, clothes, skin tone, colours), never a third character with a role.

## Building the two cuts
- One scene file, `tools/blender/scenes/<slug>.py`, holds every shot once. Render it once.
- Two compositions, `<Name>Client` and `<Name>Contractor`, in one `src/videos/<Name>.tsx` or two; both registered in `src/Root.tsx`. Narration goes in `<slug>-client` and `<slug>-contractor`.
- Run `tools/jingle.py next` once and use that voice in both cuts.
- Check each cut fully and separately: stills, sound-off test against its own logline, `check_video.py --fix`, contact sheet, second check on the `-fixed.mp4`.
- Files: `published/<YYYY-MM-DD>-ad-<slug>-client.mp4` and `published/<YYYY-MM-DD>-ad-<slug>-contractor.mp4`.
- If one cut fails after 3 attempts, still publish the other, and set only the failed row to `failed`.
- One Google Doc for the pair in the owner's Drive folder, titled `<YYYY-MM-DD> <Short name> — targeted ad`: what it is, then for each cut its download link, ad copy, tagged links and who to aim it at, then one caption for a normal post.

## Tone
Soft, like every other video: a neighbour explaining what they do now, not a pitch. No "sign up now". The name is only sung by the jingle and seen on the app screen; the website is never shown or said.

## Fair comparison (never break)
- Never say, show or imitate a search engine, ad platform, lead site or any other company, by name, logo, colours or layout. Say "the first name that comes up" or "the first person you find"; show a plain made-up results list with "Plumber 1", "Plumber 2".
- The usual way is something that *can* happen to people, not what always happens. Never say pros found by searching are bad, dishonest or unqualified, and never say ours are better, vetted, reliable, faster, cheaper or guaranteed.
- No claim beyond the angle table. The only number about the business is the 40%.

## Look
`blender / <place and twist>`: built with "Blender scenes" in CLAUDE.md. Change the places, light and characters from the previous ad row; vary skin tone, hair, clothes, trade and gender across ads. If Blender cannot be installed or fails 3 times, build it with `Stage` instead and say so in the report.

## Script bank tab
Google Sheet 1y_cRvAZ-ZSra-Hz9A6_xnOtXPb6SyvOJ1FnLpthj9VA, tab **Freddy targeted ads** (never the first tab, which belongs to the regular videos). One row per cut, so each audience's views, clicks, signups and spend are kept apart: script_id `AD-<date>-client` and `AD-<date>-contractor`, audience `client` or `contractor`, the same angle (B1 to B4) in both. Columns A to X: script_id, written_on, status, audience, angle, hook_type, format, visual_style, length_seconds, hook_line, script, on_screen_text, ad_copy, why_this_test, video_url, posted_on, views, avg_watch_seconds, link_clicks, comments, shares, signups, spend, verdict. Status: ready, building, saved, failed.

## Ad copy (goes in the caption doc and the ad_copy column)
- Primary text: 2 or 3 short lines, first line under 90 characters, ending in the comment ask.
- Headline: 40 characters or fewer, the angle's claim in plain words. Description: 30 characters or fewer.
- Suggested button: "Learn more".
- Each cut has its own copy and its own link, for its own audience only: clients `https://freddyfixit.ca/`, contractors `https://freddyfixit.ca/for-contractors`, plus `?utm_source=<facebook, instagram, tiktok or youtube>&utm_medium=paid&utm_campaign=freddy-targeted-ads&utm_content=<script_id>`. Give the finished links per platform.
- Who to aim it at: Calgary and area, plus two or three interests or job types for each audience in plain words. No promised results, and nothing that says or implies we know something personal about the viewer.
