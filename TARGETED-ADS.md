# Freddy targeted ads

The rulebook for the "Freddy targeted ads" scheduled task (owner, 2026-12-22). **Every ad shows both sides of one job:** why a client is better off on Freddy Fix It than calling the first person who comes up in a search, and why a contractor is better off on it than paying to be that first person. Everything in CLAUDE.md and the playbook still applies; this file says only what is different.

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
One job, two people, one meeting point. 35 to 50 seconds before the jingle, 10 to 12 shots, sharing the 150-drawing budget. Sections, in order:
- **[hook], [super hook]** (0 to 6 s): the client's problem already happening in one real place, with a clock.
- **[the old way: client]** (6 to 13 s): they call the first name that comes up, and that angle's problem happens on screen.
- **[the old way: contractor]** (13 to 21 s): cut across town to the contractor, same evening, with the opposite half of the same problem. Open with a wide shot and a line that places him ("Across town, a plumber's paying for ads...") so nobody is lost. `Split` can show both at once for one beat.
- **[the turn]** (21 to 24 s): both open Freddy Fix It. The light turns from cold to warm.
- **[why us]** (24 to 36 s): client side, then contractor side, one claim each, each with a real website or dashboard shot that proves it. This is the longest section, because the reason to choose us IS the story.
- **[payoff/cta]**: the two meet: he is at her door, or his estimate is on her phone and she picks it. Never promise an outcome such as a full calendar. Then the point in one plain line that is true for both, a comment ask either side can answer on `ProCard`, and the jingle.
Two people are the exception to "one character, one place" and nothing more: two places, two looks (hair, clothes, skin tone, colours), never a third character with a role.

## Tone
Soft, like every other video: a neighbour explaining what they do now, not a pitch. No "sign up now". The name is only sung by the jingle and seen on the app screen; the website is never shown or said.

## Fair comparison (never break)
- Never say, show or imitate a search engine, ad platform, lead site or any other company, by name, logo, colours or layout. Say "the first name that comes up" or "the first person you find"; show a plain made-up results list with "Plumber 1", "Plumber 2".
- The usual way is something that *can* happen to people, not what always happens. Never say pros found by searching are bad, dishonest or unqualified, and never say ours are better, vetted, reliable, faster, cheaper or guaranteed.
- No claim beyond the angle table. The only number about the business is the 40%.

## Look
`blender / <place and twist>`: built with "Blender scenes" in CLAUDE.md. Change the places, light and characters from the previous ad row; vary skin tone, hair, clothes, trade and gender across ads. If Blender cannot be installed or fails 3 times, build it with `Stage` instead and say so in the report.

## Script bank tab
Google Sheet 1y_cRvAZ-ZSra-Hz9A6_xnOtXPb6SyvOJ1FnLpthj9VA, tab **Freddy targeted ads** (never the first tab, which belongs to the other tasks). audience is always `both`; angle is B1 to B4. Columns A to X: script_id, written_on, status, audience, angle, hook_type, format, visual_style, length_seconds, hook_line, script, on_screen_text, ad_copy, why_this_test, video_url, posted_on, views, avg_watch_seconds, link_clicks, comments, shares, signups, spend, verdict. Status: building, saved, failed.

## Ad copy (goes in the caption doc and the ad_copy column)
- Primary text: 2 or 3 short lines, first line under 90 characters, ending in the comment ask.
- Headline: 40 characters or fewer, the angle's claim in plain words. Description: 30 characters or fewer.
- Suggested button: "Learn more".
- The same video runs to two audiences, so write the primary text, headline and description twice, once for clients and once for contractors, each with its own link: clients `https://freddyfixit.ca/`, contractors `https://freddyfixit.ca/for-contractors`, plus `?utm_source=<facebook, instagram, tiktok or youtube>&utm_medium=paid&utm_campaign=freddy-targeted-ads&utm_content=<script_id>`. Give the finished links per platform.
- Who to aim it at: Calgary and area, plus two or three interests or job types for each audience in plain words. No promised results, and nothing that says or implies we know something personal about the viewer.
