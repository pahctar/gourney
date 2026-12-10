# Decisions log

> The app was renamed from **Gather** to **Gourney** on 8 Dec 2026 (new Figma file "Gourney [UI]"). Entries below that mention Gather copy or the old `figma/` / `raster/` asset folders describe the earlier design.

Inconsistencies between the brief (BRIEF.md), the lo-fi wireframes, and the Figma
frames, and how each was resolved. Newest entries at the bottom of each section.

Source priority: **Figma frames** (for the screens built so far) > **lo-fi** > **brief**,
except where the brief sets data, permission, or security rules.

## Scope (session 1)

- Only Log-in, Sign-up and Create profile (light + dark) are built. Home is unfinished
  in design, so after log-in users land on a placeholder "Welcome, <name>" page.

## Auth screens

| # | Inconsistency | Resolution |
|---|---|---|
| 1 | Lo-fi: Sign-up asks Name, Create profile asks Username. Figma: Sign-up asks **Username**, Create profile asks **Name**. Brief only mentions a display name. | Follow Figma. `username` = unique handle (used later for "add friend by username"). `Name` = `display_name` (required). |
| 2 | Create profile asks **Date of birth**; the brief doesn't mention it. | Stored on `profiles.date_of_birth`, **optional** (confirmed by product owner). Leave all three boxes empty, or fill all three with a real past date. Never visible to friends. |
| 3 | Brief requires a visible "At least 8 characters" hint; Figma Sign-up shows none. | Hint added under the Sign-up Password field (lo-fi also shows "password must be…"). |
| 4 | Figma Username placeholder reads "firstname". | Changed to "username". |
| 5 | Log-in link text renders as "Create on account" in the Figma screenshot, while the layer text is "Create an account". | Use "Create an account". |
| 6 | "Continue with Google" appears on all three screens; Google sign-in comes last per brief. | Rendered as a **disabled placeholder** (not clickable, with a "coming soon" title). |
| 7 | Username rules aren't specified anywhere. | 3–20 characters, lowercase letters, numbers and `_`. Unique, case-insensitive. |
| 8 | Checking username availability needs a pre-sign-in call, but "everyone must sign in". | A single `username_available(name)` function returns only true/false. Usernames will be searchable by friends later anyway. No other data is reachable before sign-in. |
| 9 | Welcome placeholder has no design. | Minimal page with "Welcome, <name>" and a Log out button (needed to test the flow). |
| 10 | Lo-fi Log-in shows "Forgot password?"; Figma doesn't. | **Deferred** (not built this session). Revisit when the Home design lands. |
| 11 | Supabase requires email confirmation by default. | Kept **on**. After Sign-up the user sees "Check your inbox"; Create profile opens after their first log-in. |
| 12 | Figma has no error states. | Field errors appear under the field in 12px bold; the field border turns red. Form-level errors (wrong password, timeout) appear as a banner above the button. Error red is not in the palette: `#B3261E` (light) and `#F2A99E` (dark), both WCAG AA on the card colours. |
| 13 | Extra messages beyond the approved draft were needed for edge cases. | "Can't reach the server. Check your connection and try again." (offline), "Too many attempts. Wait a minute and try again." (Supabase rate limit), "Gather isn't connected to Supabase yet…" (missing .env.local), "Something went wrong. Please try again." (anything unexpected). All messages live in `src/lib/messages.ts`. |
| 14 | Welcome needs a name, but profiles (display name) arrive in step 4. | Until then it shows the username saved at sign-up, falling back to the email. |
| 15 | "Create an account" needs a destination before Sign-up exists (step 3). | Temporary placeholder page in step 2; replaced by the real Sign-up page in step 3. |
| 16 | Figma Sign-up has no way back to Log-in. | Added "Already have an account? Log-in" under the Google button, mirroring the Log-in page. Easy to remove if not wanted. |
| 17 | Can a username be changed later? Not specified. | Not for now: the database only lets users change name, date of birth, avatar and availability date. Revisit with the Account page. |
| 18 | Sign-up is designed for 1440px wide only. | From 1280px wide: the Figma layout (hero + scattered feature cards left, card right). Narrower: heading, card, then the three feature cards stacked and unrotated. Below 400px the card text is slightly smaller so it fits (360px cards on a 343px-wide column). |
| 19 | The Sign-up card is taller than in Figma (716px vs 660px). | Because of the "At least 8 characters" hint (#3) and the Log-in link (#16). Everything else keeps the Figma spacing. |
| 20 | What does Sign-up do if "Confirm email" is turned off in Supabase? | It signs the user in straight away and goes to Welcome. With it on (our setting), it shows "Check your inbox". |
| 21 | An existing email: Supabase hides whether an address is registered (it returns a user with no identities, and sends no email). | Detected and shown as "An account with this email already exists." under the email field. |
| 28 | Some sign-up failures came out as the catch-all "Something went wrong" (reported in testing). | Added specific messages: Supabase's default email only delivering to organization members ("Supabase can't send email to this address yet…"), the confirmation email failing to send ("We couldn't send the confirmation email. Try again later."), and missing migrations ("The database isn't set up yet…"). Anything still unrecognised shows its error code, e.g. "Something went wrong. Please try again. (hook_timeout / 500)", and the full error is logged to the browser console. |
| 22 | Sign-up can fail inside the database if someone grabs the same username between our check and the sign-up. | The page re-checks and shows "That username is taken." |
| 23 | Avatar handling isn't specified beyond "optional avatar". | The photo is chosen with the edit badge and previewed at once, but only uploaded when "Let's gather!" is pressed (no stray files if the user leaves). It is centre-cropped to a 512×512 JPEG in the browser, which also strips photo metadata such as location. Accepted: JPG, PNG, WebP up to 5 MB (same limits on the storage bucket). On iPhone, HEIC photos are converted to JPEG by Safari automatically. |
| 24 | Who can see avatars? | The `avatars` bucket is public-read: anyone with the exact URL can view the image (friends will need it later). Only the owner can upload, replace or delete files in their folder. |
| 25 | Date of birth boxes. | Digits only; DD and MM jump to the next box when full; Backspace in an empty box goes back. |
| 26 | What happens if the profile can't be loaded after log-in? Not designed. | A card with the reason ("Couldn't load your profile.", the timeout/offline message, or, for developers, "The profiles table is missing. Run the Supabase migrations (see README).") plus "Try again" and "Log out". |
| 27 | Routing around Create profile. | Signed-in users without a name always land on Create profile. Once it's done, /create-profile redirects to Welcome (editing comes with the Account page). |

## Assets

| # | Issue | Resolution |
|---|---|---|
| A1 | The Figma SVG export of the Google "G" icon included canvas artefacts (a grey 20×20 backdrop, a 1440×1024 white page rect, and the component-set's dashed purple frame). | Those three elements were removed. The icon's own paths and masks are untouched. |
| A2 | The dark-mode "eye open" icon (Password Input [Dark] → enter [open], node 19:680) couldn't be exported: the Figma MCP Starter-plan call limit was reached. | `icon-eye-open-dark.svg` was made from the light icon using the exact rule every other dark icon in the file follows (fill `#2A2725` → `#F6F2F1`, group opacity 0.15). **TODO:** replace with a real export when the limit resets. |
| A5 | Card side padding was 31px, making fields 404px wide instead of Figma's 400px. | Fixed to 33px: fields are 400px wide and centred (as in the dark frames; the light frames have them 2px off-centre). |
| A4 | The "or" divider lines are 182px-wide SVGs in Figma, too wide for phone screens. | Drawn with CSS using the exact values from the SVGs (2px, round caps, Bokara / Whisper White at 25%), so they shrink with the card. |
| A3 | Button hover states (Button → Light/Dark/Primary [Hover]) couldn't be read for the same reason. Google button hover states were read: light hover = `#EAE2D3` fill; dark hover = lime 20% border. | Button hover uses a subtle brightness change until the real values can be read. **TODO.** |

## Tech

| # | Decision | Why |
|---|---|---|
| T1 | Tailwind CSS **v3** (not v4). | v4 needs Safari 16.4+; v3 works back to Safari 14. The brief requires Safari compatibility. |
| T2 | Comfortaa is self-hosted via `@fontsource/comfortaa` (500 + 700). | No third-party font request, works offline, consistent in Safari. |
| T3 | All Supabase requests go through `fetchWithTimeout` (15 s). Built on AbortController + setTimeout, not `AbortSignal.timeout`. | Brief: never hang on "Creating…". `AbortSignal.timeout` is missing in older Safari. |
| T4 | Light/dark uses Tailwind `darkMode: 'media'` (system setting only, no toggle). | Per product owner. |
| T6 | Database tests (pgTAP) run against a small stand-in for Supabase's `auth` schema and roles (`supabase/tests/local/supabase-shim.sql`) so they work on plain Postgres without Docker. The same test file runs with `supabase test db`. | Lets the RLS rules be verified here and in CI. The shim is never applied to a real project. |
| T5 | Figma assets that use SVG filters (logo, wordmarks, hero "gather", feature-card icons, avatar, avatar edit badge) ship as **3× PNGs**, rendered from the exact Figma SVGs by `npm run assets:build` (scripts/build-assets.cjs; was assets:rasterize). Each is rendered at **12× and downscaled to 3×** (supersampling). The source SVGs stay in `src/assets/figma/`. Field icons, dividers, the Google icon and swirl backgrounds stay SVG. | Figma's inner-shadow export builds a hard 0/1 alpha mask (`hardAlpha`) from the shape, which throws away edge anti-aliasing, so the shapes have jagged edges in **every** browser. Safari also renders filters at low resolution. Attempts that didn't fix it: inlining the SVG, and a plain 3× render. Supersampling turns the jagged steps into smooth edges. If the logo is later redrawn without filter effects (e.g. shading as gradient fills), it can go back to plain SVG. `swirl-profile-*` are soft blurs where this doesn't show, so they stay SVG. |

## Gourney redesign (8 Dec 2026)

Source: Figma "Gourney [UI]" (file hpSsvmLQ4HrF7JGPFPUziP).

| # | Inconsistency / gap | Resolution |
|---|---|---|
| G1 | App renamed Gather → Gourney. | All copy, page title, package name, README. The GitHub repo and folder are still `gather` (renaming them is optional and changes nothing in the app). |
| G2 | New design system. | Palette from the CI frame as Tailwind colours (`whiteout`, `nordic`, `feather`, `frog`, `tealkiss`, `darkside`, `ulthuan`, `teal`, `sugar`, `mushroom`, `salmon`, `crimson`, `orchid`, `lavender`, `lilac`). Fonts: Figtree (UI text) + Comfortaa (headings), self-hosted. Card 430px / 35px corners / 3px border; fields and buttons 340×40, 18.4px corners. |
| G3 | Sign-up's second field is labelled "Password" in Figma. | Labelled "Confirm password" (product owner). |
| G4 | The new Sign-up has no "At least 8 characters" hint and no way back to Log-in. | Both kept (product owner; the brief requires the hint). The card is therefore taller than Figma's 577px. |
| G5 | Create profile renames "Name" to "Account name". | Followed; its error is now "Account name is required." The stored field is still `display_name`. |
| G6 | Username placeholder is "@username". | Followed. The field strips a typed "@" (it is not part of the username). |
| G7 | Button text colour differs per frame in dark mode: Nordic Noir on Log-in, Feather on Sign-up, Whiteout on Create profile. In light mode it is Whiteout. | Light: Whiteout. Dark: Nordic Noir on Log-in and Sign-up (Feather is visually identical on Kiss a Frog), Whiteout on Create profile as designed. Note: Whiteout on Kiss a Frog has low contrast (≈1.8:1, below WCAG AA). Worth a design check. |
| G8 | Sign-up [Dark] and Create profile [Dark] couldn't be read through the Figma MCP (Starter-plan call limit). | Read through the Figma REST API with a read-only personal access token instead: exact colours for the dark feature cards, the dark hero wordmark, and the dark avatar / badge / pencil. The REST export of the dark avatar figure is cropped (106×110 at 17,30); it is clipped to the 140px circle like Figma's mask. |
| G9 | The Log-in / Sign-up / Create profile backgrounds are four 200px-blurred shapes plus a blurred swirl. | Composited once per theme by `npm run assets:build` into `auth-bg-light.jpg` / `auth-bg-dark.jpg` (3200×1800, centred like the frame), instead of live SVG blurs, which are slow and low-resolution in Safari. |
| G10 | "Vector 3" (a 1422×527 blob below the visible 1024px frame) exported as an empty SVG. | Dropped; it is outside the visible frame. Reported to Figma. |
| G11 | Browser tab icon and Safari top bar. | Product owner: "Gourney Logo [Dark]" on light browser chrome, "[Light]" on dark. Favicons are PNGs with `media="(prefers-color-scheme: …)"`; `theme-color` is Whiteout / Feather so Safari's bar matches the page. Some Safari versions ignore the media attribute on icons and always show the first (light) one. |
| G12 | "Home BG" frames (1440×2048). | Product owner: the background for every page after Log-in / Sign-up / Create profile; it repeats vertically when scrolling. Exported as JPEG (light and dark); the top and bottom edges match (mean difference ≤ 3/255), so the repeat is seamless. Used from the Home step on. |
| G13 | Heading artwork ("gourney") sat 1.5–2.5px above the "Let's" baseline when placed at Figma's coordinates (Figma and browsers position text differently). | Nudged down; measured from rendered pixels, the baselines now match within 0.5px. |


## Home (8 Dec 2026)

| # | Gap | Resolution |
|---|---|---|
| H1 | Home shows trips, friends and availability, which don't exist yet. | Product owner: real data + empty states. Real name, avatar and greeting. "Your trips": one card in the trip-card shape with the Figma cover art, "No trips yet." / "Start planning your first one!". Friends: "No friends yet" / "Add a friend to see when they're free" on two lines, no full stops (product owner) No sample data is shown. |
| H2 | "This week" needs availability data; Figma shows a Sunday–Saturday week. | Product owner: **today is always the first (left) bar**, followed by the next six days; the labels under the bars are each date's real weekday (e.g. on a Tuesday: TUE WED THU FRI SAT SUN MON). Every day is an outlined "not set" bar until availability exists; today has a Kiss a Frog outline and "TODAY". Screen-reader label per bar, e.g. "Tuesday 8 December, today: not set". |
| H3 | Figma only shows "Morning, Name". | "Morning" 05:00–11:59, "Afternoon" 12:00–17:59, "Evening" otherwise, local time. |
| H4 | Nav items for unbuilt features (Trips, Available, History, Message, Setting), the bell, Create, Start planning, See all and Add friend. | Each opens a "coming soon" page inside the app shell: "<Page> is coming soon", "We're still building this part of Gourney.", "Back to Home". Message is shown, per the product owner, although messaging is out of scope in the brief. |
| H5 | Figma's nav item has an active-state layer at 0% opacity (no visible active/hover state). | Active item: #91A673 at 20%; hover: 10%. |
| H6 | Home is designed at 1440px only. | ≥1280px: Figma layout (left rail, content, pinned 400px right panel). 768–1279px: left rail, the "This week / Friends" panel moves below the trips. <768px: bottom tab bar (Home, Trips, Create, Available, History); Message, Setting and Log out are in the avatar menu. On phones the top bar shows the avatar without the name. |
| H7 | Log out has no place in the Home design. | Avatar + name in the top bar opens a small menu with "Log out". |
| H8 | Home BG loops when scrolling (product owner). | Applied to every page in the app shell: repeated vertically, at least 1440px wide, centred. |
| H9 | The Welcome placeholder. | Removed; signed-in users land on /home. |
| H10 | Product owner: the top bar and side bar feel too big. | Slimmed to common sizes: top bar 72→**56px** (YouTube and GitHub use 56px; Material Design 64px); left rail 100→**72px** wide (Discord and Teams ~72px, Material 3 rail 80px) with 56px items, ≈24px icons (Figma icons scaled ×0.62) and 11px labels; Create button 56→44px. Rail and right panel sit 12px from the edges and below the bar. Logo 32×25, bell 21×22 in a 40px tap target, avatar 32px, name 15px. Page content moved up and left to match (left edge 124px, greeting at 106px). |
| H11 | Product owner: remove the Create button's inner shadow. | Removed the inner-shadow filter from `nav-create.svg` (the drop shadow stays) and rebuilt its PNG. |
| H12 | Product owner: the 72px rail felt too small; Home content too big at normal and narrow window sizes. | Rail widened to **88px** (72×64 items, ≈28px icons, 12px labels, 49px Create button). Home content now scales with the window (CSS `clamp`) instead of fixed 1440px Figma sizes: greeting 28–40px (≈39px at 1440, Figma 52px), section titles 22–28px (Figma 36px), "Start planning" and "Add friend" 48px tall / 18px text (Figma 56px / 22px), trip card 220px (Figma 256px), panel headings 22px (Figma 26px), week bars 64px tall and flexible width. The "This week / Friends" panel stays on the right from **900px** (300px wide, 360px from 1280px) and moves below the trips under 900px. Checked at 1440, 1280, 1100, 1000, 900, 768 and 375px: no overlap or sideways scrolling. Supersedes the sizes in H6 and the rail in H10. |
| H13 | Product owner: when the window is too narrow for the "This week / Friends" panel, don't move it below the trips; leave it out. | The panel shows on the right from 900px wide and is hidden below that (tablets in portrait, phones). Note: "Add friend" is then only reachable on wider screens; the Friends feature will need its own entry point on phones. |
| G14 | Product owner: focused fields looked thicker (2px border + 2px focus ring). | Fields keep their 2px border; on focus only its colour changes to Kiss a Frog. No extra ring. Applies to every field (Log-in, Sign-up, Create profile incl. date boxes). |
| G15 | Product owner: on Sign-up, when the feature cards no longer fit the wide layout, show them as vertical cards beside the form (sketch: two left, one right). | Vertical cards (190×236: icon tile, two-line title, subtitle, same colours) at each window size: ≥1280px the Figma layout; **900–1279px** beside the heading and form, Available Day top-left, Go as a Group bottom-left, Plan Every Stops right-middle, slightly tilted like the wide layout; **640–899px** a row of three under the form; **<640px** (phones) the horizontal cards stacked. Checked at 1279, 1100, 942, 900, 800, 640 and 375px: no overlap with the form, nothing off-screen. |
| G16 | Product owner: the Sign-up feature cards should drift slowly around their spot, "like on water". | CSS animation on every feature-card layout: a slow loop up to ~5px sideways and ~10px up/down with up to ±0.6° extra sway, added on top of each card's own tilt (animates `translate` / `rotate`, Safari 14.1+). Different loop lengths and start points per card (9s, 10s, 11s) so they never move in unison. Turned off when the system "Reduce motion" setting is on. No card ever touches the form. |
| G17 | Product owner: at about 942×739 Sign-up needed scrolling; any size change should apply at every window size. | One more compact vertical rhythm for all three auth pages, at every width: page padding 32→24px; heading-to-card gap 32→20px; card titles ("Get started", "Create profile", "Check your inbox") 40→36px; card top padding 34→28px (Log-in 29→24px), bottom 31→26px; field gaps 13→11px; button gap 23→18px; "or" and Google gaps →12px; footer links 16→12px (Log-in 31→20px); Create profile avatar/field gaps 20→16 and 22→18px. Sign-up heading below 1280px 46→40px, tagline 18→16px. Fields and buttons keep their size. Result: Log-in and Sign-up fit without scrolling from 942×739 up (also 1280×720, 1440×800); where the feature cards sit under the form (<900px wide) the page still scrolls to reach them. Supersedes the exact Figma vertical positions measured earlier. |
| G18 | Product owner: "Let's gourney" sat too close to "go together, journey together" on Sign-up; move only the heading up, not the tagline, and not close to the top. | Below 1280px the heading is shifted up 8px (visual offset; the tagline, card and feature cards don't move), so the heading-to-tagline space is 10px instead of 2px; at 942×739 the heading is 33px from the top and the page still fits. On phones, where the page starts at the top, 8px is added above the group so the heading stays 24px from the edge. ≥1280px unchanged (Figma's 22px gap). |
| G19 | Product owner: the password eye should change on click, using the "Eye Close Icon" from the Component sheet (node 10:230). | Exported via the REST API. The component is drawn in #2A2725; the pages override the eye to 20% Nordic Noir (light) / 20% Ulthuan (dark), so the closed eye uses the same overrides (`icon-eye-close-light/dark.svg`). Password hidden (default, as in the frames): open eye. Password shown: closed eye. Applies to every password field (Log-in, Sign-up ×2). |
| H14 | Product owner tweaks to Home. | Trip-card map artwork 1px lower (the map group in `trip-cover-*.svg` wrapped in `translate(0 1)`, PNGs rebuilt) and "No trip yet" 1px higher; "See all" underlined only on hover/keyboard focus; tagline "Ready to gourney?" → "Ready to plan your journey?"; top-bar logo centred over the left rail (both centres at 56px) on screens with the rail. |


## Planning (10 Dec 2026)

Figma: Planning [Light] 103:3180, Planning [Dark] 99:2666, Create Trip [Light] 99:2469, Create Trip [Dark] 98:999. The sheet below the header follows the approved mock-up (the frames show only the header).

| ID | Issue | Decision |
|---|---|---|
| P1 | The brief asks for an estimated cost per place, a trip total and a per-person cost; the product owner cut cost for now. | No Cost column or totals. `trip_stops.cost` exists (nullable) so the column can come back without a data migration. |
| P2 | The product owner's message said to drop start time and starting point from Create trip, but the Create Trip frame keeps "Start at / starting point". Asked: keep it as in Figma. | Create trip has Trip name, Destination, Start at, First day, Last day. "Start at" becomes day 1's starting point (the first row's "Start at"); start time is set on the Planning page (default 09:00). |
| P3 | "Finish planning" has no defined behaviour. Asked: just save and go Home. | Changes already save as they are made; the button returns to Home. No trip status column. |
| P4 | "Invite" needs a friends list, which doesn't exist yet. | Opens the coming-soon page for now. The database already supports editor/viewer members (owner-only management). |
| P5 | The ✎ pop-up edits name and cover; the cover type wasn't defined. Asked: upload a photo. | Public `trip-covers` bucket, files under `<trip id>/`, JPG/PNG/WebP up to 5 MB, owners and editors only. The green map card is the default cover. |
| P6 | Who can rename a trip or change its cover? The brief says editors can change everything except members. | Owners and editors can rename, change the cover, day settings and stops; only the owner manages members or deletes the trip. |
| P7 | Trip length isn't limited anywhere. | 1–30 days, so the day tabs stay usable. |
| P8 | Travel modes aren't defined. | car, taxi, motorcycle, MRT/BTS, train, bus, boat, bicycle, walk, plane (stored as `mrt_bts` etc.). |
| P9 | Other members' profiles were private (own row only), but the header shows travellers. | `trip_travelers(trip)` returns only username, name, avatar and role for members of that trip, so date of birth stays private. |
| P10 | "Finish planning" sits at x=1044 in the frame, not against the right edge. | Right-aligned in the header so it stays put at every window width; below about 900px it moves under the trip details. It sits outside the title row, so the location/date row stays 8px under the title as in the frame. |
| P11 | The frame's sample day tab reads "Day 1 - 23 Wed" for December 2025, but 23 Dec 2025 is a Tuesday. | Weekdays are worked out from the real date. |
| P12 | Destination and "Start at" show a ▾, so they suggest places. | Suggestions come from Photon (OpenStreetMap; free, no key). Only the typed text is sent. If search fails or is slow, the typed text is used as-is. |
| P13 | The Create Trip frame shows Home behind the pop-up. | `/trips/new` shows Home with the pop-up on top; ✕, Escape or a click on the blurred area returns to Home. The top bar stays sharp, as in the frame. |
| P14 | Cover photo shape. | Cropped to the header cover's shape (185:120) and saved as a JPEG up to 1200px wide, without photo metadata. |
| P15 | Product owner: the ✕ on Create trip was too big. | 16px icon in a 32px button (was 24px in 38px). Applies to every pop-up using the shared Modal. |
| P16 | Product owner: Destination should be an iOS-style drop-down. | Up to 8 Photon suggestions, full card width, with the typed part in bold and province/country in grey. With no match: "No places found. We'll use "X" as typed." Picking a place also saves its map position. |
| P17 | Product owner: Start at should open a Grab-style picker with a map. Map provider chosen by the product owner: OpenStreetMap (free, no key) over Google Maps (needs billing; costs at scale). | Search, "Current location", "Recent" and "Choose on map" (Leaflet, OpenStreetMap tiles, fixed centre pin, "Near …" card). Full screen on phones, 520px card on larger screens. Typing a name without picking a place is still possible ("Use "X"", no map position). |
| P18 | OpenStreetMap's free tile and Photon servers are for light use only. | Fine for building and testing. **Before a public launch, switch to a paid provider** (e.g. MapTiler or Stadia Maps). All map calls live in `src/lib/places.ts`, so it's a one-file change. Credits "© OpenStreetMap contributors" are shown wherever its data appears. |
| P19 | "Current location" needs a secure page. | Works on `localhost` and on the deployed `https://` site. Safari blocks it on `http://192.168…` (phone testing with `--host`), where we show "Location is off for this site…". Distances in search results only appear if location was already allowed, so opening the picker never triggers a permission prompt. |
| P20 | "Recent" starting points. | Kept on this device (browser storage, per signed-in user, last 5), saved when a trip is created. Not synced between devices. |
| P21 | Map positions are stored. | New migration `20261210000003_trip_coordinates.sql` adds `trips.destination_lat/lon` and `trip_days.start_lat/lon` (optional; both or neither). Allowed because OpenStreetMap data may be stored (with credit), unlike Google's. |
| P22 | Product owner: pick dates from a pop-up calendar. | Opens when the date box is clicked; typing DD/MM/YY still works (and is the keyboard/screen-reader route; the calendar's days are mouse/touch only). Picking the first day jumps to the last day; days before the first or more than 30 days after it are greyed out. Today has an outline. |
| P23 | No Figma icons exist for the picker (back arrow, search, clock, locate, map, the large map pin). | Simple line icons drawn in code in the Gourney colours; swap in Figma exports if you design them. |
| P24 | "Samut Prakarn" found nothing (OpenStreetMap spells it "Samut Prakan"), and Safari showed its contact AutoFill button in Destination. | Destination now retries over all places when no city or area matches, and says "Couldn't reach place search. We'll use "X" as typed." when the service can't be reached (instead of "No places found"). The search boxes are named "place-search-…", which Safari leaves alone. |
| P25 | The free public Photon server was too slow to use (searches took 27–30s or never answered). Product owner chose Geoapify. | Search and "Near …" now use Geoapify's autocomplete and reverse lookup when `VITE_GEOAPIFY_KEY` is set (free: 3,000/day; commercial use allowed with "Powered by Geoapify", shown under results). Photon stays as the fallback without a key. Same OpenStreetMap data, so stored places and the map don't change. For Destination, cities/areas are listed first. |
| P26 | Planning sheet times: each row leaves when the previous row's stay ends (day start for row 1) and arrives after its travel minutes. Typing a time on a row overrides its leave time to add a gap; rows below follow it. "Automatic" clears the override. | Matches the user's Google Sheet; no hand-typed time ranges. |
| P27 | Rows reorder by dragging the ⋮⋮ handle on desktop; the ⋯ menu also has Move up / Move down (keyboard and touch) and Move to another day. | Drag-and-drop alone isn't usable on phones or by keyboard. |
| P28 | "Find places from a link" (top right of the sheet) opens a coming-soon page for now; shown to editors only. | Feature agreed for later, after API key and platform decisions. |
| P29 | On phones the sheet scrolls sideways with Destination pinned on the left; Note is a single-line input. Travel-by pill colours come from the CI palette (no Figma frame for them). | No Figma frame for the sheet; built from the approved mock-up. |
| P30 | Cost column left out at the product owner's request; trip_stops keeps its cost field so it can come back without a migration. | Brief asks for cost; deferred. |
| P31 | Product owner: headings were too big. Pop-up titles (Create trip, Edit trip) 40px → 28px; Planning trip name 38px → 28px max; details 19px → 15px; cover 185×120 → 148×96; Finish planning 166×46 → 140×40. | Smaller than Figma on purpose. |
| P32 | "Starts" and row times use a text box shaped as HH:MM (typing 0830 gives 08:30), not `type="time"`: Safari draws its time field top-aligned in a fixed-height box. Bad input shows "Enter a time like 08:30." | Safari alignment bug the product owner reported. |
| P33 | Product owner: a stop's Destination opens the same picker as Start at (search, current location, recent, choose on map; button "Choose this destination"). "+ Add a stop" opens it straight away. Searches near the previous stop. Positions saved in new trip_stops.dest_lat/dest_lon (migration 4); recent places now include destinations. | Same flow as Create trip. |
