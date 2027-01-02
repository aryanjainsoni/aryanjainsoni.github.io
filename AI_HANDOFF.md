# AI Handoff — "Ascent" (Aryan Jain's journey site)

**How to use this file:** open a new chat in any AI coding assistant (best: Claude Code / the Claude desktop app's *Code* tab, opened in the folder `~/aryanjainsoni.github.io`) and paste **everything inside the box below**. The assistant will read the repo and continue exactly where the last one stopped.

> Public repo → this file deliberately contains **no private data** (no phone, address, date of birth, medical info). Never add any.

---

````text
You are taking over an existing project as my senior developer + mentor. Read this whole brief, then
inspect the repo yourself before changing anything. Act autonomously like a careful engineer: plan,
build, verify in a browser (desktop AND mobile widths), then commit and push. Ask me only for
decisions that are truly mine.

## WHO I AM
- Aryan Jain — B.Tech CSE (2024–2028), Ajeenkya DY Patil University, Pune (ALTA School of Technology).
- Learning AI/ML + DSA, building in public. GitHub: aryanjainsoni · LeetCode: aryanjainsoni
- Talk to me in simple Hinglish (Hindi in Roman script + English). Explain step by step; I'm still
  learning Git/GitHub. Keep answers clear, not long.

## THE PROJECT
- Live site: https://aryanjainsoni.github.io   (brand name: "Ascent", brand mark: "Circle Summit" — peak breaking out of a circle + climbing trail;
  header logo = inline SVG mark + "Aryan Jain." wordmark in Base.astro, draws itself on the first page of a visit
  (sessionStorage logo:seen → html.logo-intro), trail re-climbs on hover, calm/reduced-motion = static)
- Repo: https://github.com/aryanjainsoni/aryanjainsoni.github.io  (branch: main, public)
- Local path on my Mac: ~/aryanjainsoni.github.io
- Stack: Astro 7 + React islands (@astrojs/react), plain CSS, TypeScript. Node 24 via nvm (.nvmrc = 24).
  If `node -v` shows 22.x, run: `nvm use` (Astro needs >= 22.23.4).
- Hosting: GitHub Pages via GitHub Actions (.github/workflows/deploy.yml). Every push to main deploys
  in ~1 min. A nightly cron (~00:05 IST) rebuilds so LeetCode data refreshes — it makes NO commits.
- Commands: `npm run dev` (localhost:4321) · `npm run build` · `npm run new` (creates today's journal file)
- Deploy check: `gh run list -R aryanjainsoni/aryanjainsoni.github.io --limit 1`

## WHERE THINGS LIVE
- src/data/site.ts      → name, brand ("Ascent"), links/socials, topic cards, nav, trackerUrl (Google Sheet)
- src/data/profile.ts   → ALL personal content: education, experience, skills, certificates, achievements
                          ("beyond", "campus"), chapters, projects, default daily/weekly goals.
                          Every item can have dates: date 'YYYY'|'YYYY-MM'|'YYYY-MM-DD', dateEnd ('now'),
                          approx: true (shows "c. 2015"). Helpers formatWhen() / sortKey().
- src/data/dailyLog.ts  → questions of the Daily Log form (/log/). Edit here to evolve the form.
- src/content/journal/YYYY-MM-DD.md → journal entries (frontmatter: title, date, tags). One per day.
- src/lib/journal.ts    → streaks / heatmap stats (IST-aware). src/lib/leetcode.ts → LeetCode GraphQL
                          fetch at build time (unofficial endpoint; fails gracefully to null).
- src/components/       → Consistency (journal + LeetCode boxes, used on Home & Journal), Heatmap, Stats,
                          Socials (brand-colour hover), TopicCard, IndexRow; bits/ = React Bits components.
- Pages: / (home) · /journal/ · /journal/[date]/ · /log/ (Daily Log form) · /post/ (weekly LinkedIn post
  generator) · /goals/ (habits) · /gym/ (Steps · Today · Plan · Diet · Body) · /explore/ (searchable Index + timeline) · /about/
  · /projects/ (project folders → documents; linked from the Home "Projects" card, NOT in the header)
- src/data/projects.ts → project FOLDERS for /projects/ (name, line, kind, status live|building|archived, since, tags, links, tone).
  src/content/projects/<folder>/NN-name.md → one readable document each (front-matter: title, kind, order, summary,
  status ready|draft|planned, version, updated). Pages: src/pages/projects/index.astro, [folder]/index.astro, [folder]/[doc].astro.
- src/lib/steps.ts → steps stats for /gym/ (goal = site.stepGoal, 10,000).
- src/lib/vault.ts → encryption for the private Gym tabs: passcode / recovery key / fingerprint (auto-lock time is a Setting, default 5 min).
- src/lib/prefs.ts → ALL Settings preferences in one localStorage JSON "pref:settings" (only non-default values stored):
  targets (steps 10000, sleep 7.5 h, water 4 L, protein g/kg 0 = auto, weigh-in 07:00), privacy, autolock (min, 0 = never),
  units (kg|lb, km|mi, 12|24 h clock, week start mon|sun), calm, text s|m|l, lastBackup. setPrefs() fires 'ascent:prefs';
  pages listen and redraw. Inline scripts (gym/goals/log/Base head) read the same key directly.
- src/scripts/shortcuts.ts → keyboard shortcuts + "?" cheat sheet. src/scripts/pwa.ts + public/sw.js → install button + offline.
- src/lib/fit.ts → fitness engine (BMR, burn, goals + safety checks, daily targets, adaptive ledger, diet
  builder). src/data/meals.ts → veg+dairy meal options (5 per slot) + micronutrient notes.
  src/data/foods.ts → ~150 Indian veg foods (per unit + grams) for "Ate something else?"; WhatsApp-style
  suggestions while typing; foods not in the list → "＋ New food" saved privately in the vault ("fit:foods").
  src/scripts/fit-app.ts renders Today/Plan/Diet/Body; src/styles/fit.css styles them.
- Brand: public/brand/ (ascent-mark.svg, ascent-mark-ink.svg, og.png share image), public/favicon.svg/.ico,
  public/icons/* — ALL generated by tools/brand-icons.mjs (edit the mark there, re-run).
- public/images/ (me-big.jpg, me-full.jpg, me.jpg), public/icons/ + manifest.webmanifest (installable app),
  design/ (icon options, not built). Topic card photos: drop public/images/covers/<slug>.jpg.

## HOW THINGS WORK (don't break these)
- SITE MAP: header = Home · Journal · Basecamp · About (+ search, bucket, SOUND, theme, settings icons). Home hides on
  phones (logo = home). Index = the search icon. The sound button (#gym-sound, Base.astro) is ONE site-wide switch
  (localStorage gym:sound): on Basecamp its music engine owns it ([data-music-host]); elsewhere settings.ts toggles the
  pref + fires 'ascent:music' (bucket cove ambience listens). "Gym" is now BASECAMP at /basecamp/ (src/pages/basecamp.astro);
  /gym/ and /goals/ are tiny redirect pages that keep the #hash (old links still work). Goals were MERGED into
  Basecamp → Today: src/components/GoalsBoard.astro (the old goals page, same localStorage keys goals:*) sits
  above the private fitness "Body today" card. The Body tab is labelled "BMI" (id/hash still "body").
  Wherever older notes below say /gym/, read /basecamp/.
- Basecamp tabs: Steps · Today · Plan · Diet · BMI · GYM · Notebook. GYM = public Mon–Sat V-shape plan
  (src/data/workout.ts → src/components/WorkoutPlan.astro): warm-up → strength (sets × reps, rest, key point,
  muscle) → incline walk 30 min (incline 15, speed 4) → cool-down per day; Sunday rest. Form photos (start/end,
  auto-looping) in public/images/workout/*.webp from free-exercise-db (public domain, Unlicense). The Gym orb
  reuses the "body" video + music until a new one is chosen. Music button moved to the HEADER (Basecamp only,
  via Base.astro <slot name="navtool">).
- Daily Log GitHub box auto-fills from my public commits for that date (GitHub search API, IST day,
  grouped by repo) and stays LIVE (refetch every 5 min + when the tab is reopened) until I edit it
  (badge "your words ✓"); ⟳ Fetch replaces with the latest.
- Daily Log reflection auto-drafts "Biggest win", "What was hard", "Tomorrow top 3" from the day's data
  (GitHub commits, LeetCode build data, Goals ticks, form answers). Each keeps updating until I edit it
  (then badge = "your words ✓"); ⟳ Re-draft resets. "Anything else" = my own words. Drafts save on every
  keystroke per date ("Saved ✓ time"), survive closing the site; unpublished older drafts are listed on top.
- Daily Log (/log/): answers → markdown entry → "Publish to GitHub" opens github.com/.../new/main/... with
  the file prefilled; I press Commit. Drafts in localStorage ("log:draft:DATE"). "Grateful" is private.
- Goals (/goals/): ticks + my edited goal list live in the BROWSER only (localStorage "goals:YYYY-MM-DD",
  "goals:YYYY-Www" with "<id>@mon".., "goals:config"). Export/Import JSON to move devices. Default goal
  list is public in profile.ts — private items (e.g. medicine) are added only via the in-browser editor.
- Index (/explore/): search + category view + Timeline view, sort newest/oldest, year/month filters,
  share links (?q=&view=time&year=). New content in profile.ts / journal appears automatically.
- Steps (/gym/): no automatic phone sync (Google Fit web API is shutting down; Health Connect is Android-only).
  I type "Steps today" in the Daily Log → saved as `steps:` in the entry's frontmatter → ring, chart
  (7D/30D/90D/1Y), streaks, weekday rhythm, lifetime km and heatmap on /gym/.
- Fitness (/gym/ Today·Plan·Diet·Body): scans → validated goal (recomp/cut/bulk, 30-day phases) → daily
  kcal/macros/steps/incline-walk targets → check-in → 7-day ledger rebalances next 3–7 days within caps.
  Diet tab (today): tick meals (checklist + diet streak), "Ate something else?" food search with auto
  macros, live calorie calculator (food in vs rest + steps + strength + incline + digestion) that raises
  today's food allowance when the logged workout beats the plan. Diet tab is DATE-based (week strip
  with dates, ‹ › weeks, date picker, History list); every log lives at fit:log:YYYY-MM-DD and keeps a
  `plan` snapshot so past days never change when the weekly template does.
- Gym lock: body scans, goal and daily logs live ONLY in the browser, encrypted with a random data key
  (src/lib/vault.ts, "fit:vault" v2). The key is wrapped 3 ways: passcode (PBKDF2), one-time recovery
  key, fingerprint/Touch ID (WebAuthn passkey PRF → HKDF). Body tab → Security: fingerprint devices, new
  recovery key, change passcode, lock off ("fit:plain") / on. public/owner.json = one-way PBKDF2 check
  value of my passcode (published by ME) → new devices show only "enter passcode"; visitors can't set
  one. Wrong tries ("fit:guard", survives refresh): 5 → 30s, 10 → 1m, 15 → 5m, 20 → 15m, 25+ → 1h pause;
  each wrong try is logged on that device (time · passcode/recovery · browser + OS, no location) and shown
  as a ⚠ alert after the next unlock + Body → Security → Unlock activity. No server = no remote alerts.
  Nobody (not even the AI) can reset a lost passcode. NEVER commit my data.
- Settings drawer (gear icon top-RIGHT next to the theme toggle; slides in from the right; every page; Base.astro + src/scripts/settings.ts): theme (light/dark/auto),
  background music, live video icons (pref:motion), cursor glow (pref:glow), smart typing on/off (smart:off) +
  clear learned words, and Security & data on EVERY page: settings.ts lazy-loads fit-app.ts on non-Gym pages
  so you can unlock (passcode / fingerprint / owner gate / recovery) right inside the drawer, then export /
  import, manage security, or "Lock now" (fit-app renders gates + controls into [data-sd-gym]). Phones: theme toggle + Index link hidden in the header (Settings / search cover them).
  Settings v2 sections: Appearance (theme, text size S/M/L, Calm mode = html.calm kills every animation, freezes
  the home Aurora, pauses Gym videos) · My targets (steps, sleep, water, protein g/kg, weigh-in time → used by the
  Steps tab ring/streak/goal line, Today rings, Diet water+protein, Daily Log "Hard" draft) · Reminders (tick goals
  that have a time → downloads ascent-reminders.ics, daily/weekly RRULE, Asia/Kolkata, alarm at the time; ticks in
  "pref:reminders") · Units (weight kg/lb converts display + daily weigh inputs, stored in kg; scan & goal forms stay
  kg; km/mi on Steps; 12/24 h in Diet, Goals, reminders; Sunday week start reorders Diet strip, Goals weekly table
  (still stored per ISO week) and Steps rhythm) · Privacy (html.privacy blurs numbers in the private Gym tabs,
  hover/tap to peek, shortcut P; Auto-lock 1/5/15/30 min/never) · Backup (one JSON: goals:*, log:draft:*, pref:*,
  smart:*, theme, gym:sound, fit:vault (still encrypted) / fit:plain; restore asks first; orange dot on the gear
  when data exists and the last backup is 7+ days old) · App (Install via beforeinstallprompt, iPhone steps; offline
  status) · Keyboard shortcuts.
- Offline/PWA: public/sw.js — HTML + owner.json network-first (cached copy offline), /_astro/ + images + Google
  Fonts cache-first, videos/audio + GitHub/LeetCode APIs never cached. Not registered on localhost. Bump VERSION
  in sw.js if caching ever looks stale.
- Shortcuts (never while typing): / search · G then H/J/G/O/I/A = Home/Journal/Gym/Goals/Index/About · L Daily Log ·
  , Settings · P privacy · 1–6 Gym tabs · ? cheat sheet.
- Smart typing (every text box, loaded in Base.astro → src/scripts/smart-type.ts + src/data/words.ts):
  word suggestions while typing (tap / Tab), autocorrect of common typos on space (Backspace = undo),
  spelling chip for unknown words, proper-name casing, learns my words locally ("smart:vocab").
  Skips passwords, numbers, the food search and anything with data-nosmart.
- Gym tabs are round live-video icons: "ancient + modern tech" 3D loops (MotionSites free backgrounds: Steps Energy Ring,
  Today Sunset Portal stone gate, Plan Orbit Ball astrolabe, Diet Glowing Lotus, Body Golden Crag, Notebook
  White Doorway) + glass + white SVG glyph, each with its
  own tint (orbs array in gym.astro). All loop while visible; hover = bigger, brighter, 1.6× speed. Files:
  public/videos/gym/*.mp4 (+ .jpg posters), compressed with macOS avconvert PresetMediumQuality.
- Sādhana has NO background music (removed 2 Dec 2026, Aryan doesn't want it; something else may replace it — ask).
  `gym:sound` now only controls the notebook page-flip and the Rahasya cove.
- Gym page layout: Steps tab keeps the big hero; other tabs add `.head.compact` (smaller title, no lead) so the
  tab fits one laptop screen with only the footer below. Keep new Gym UI compact.
- Gym Notebook (/gym/#guide): evidence-based guideline chapters. ONE FILE PER CHAPTER in src/content/guide/
  (frontmatter: n, title, icon, summary, updated, visual, caption, sources[]). Charts/diagrams live in
  src/components/GuideVisual.astro (energy, rate, protein, macros, phases, matador, sleep, incline, vshape,
  checkin, protein-foods). To add/update: edit or add a .md file, bump `updated`, cite sources.
  Shown as a REAL spiral notebook "Altitude — The rules I train by" by Aryan Jain (src/components/Notebook.astro +
  src/scripts/notebook.ts): closed bottle-green cover every time the tab opens → tap → 3D page turns. JS cuts the
  chapters into ruled pages that fit the screen (page numbers + index change with screen size): p1 name page,
  p2 index (clickable), chapters, last page Notes. Desktop = two-page spread, phone = one page. Arrows, ← →,
  swipe, page corners, Index/Search tabs (sticky-note search → jumps + yellow highlighter), chart tap = zoom.
  Deep links #guide/p-5 and #nb-<chapter-file>; last page remembered (nb:last) → "Continue · p. N" on the cover.
  Paper-flip sound only when Gym sound is on. Calm mode / reduced motion = no 3D turn.
  3D CLOSED JOURNAL (29 Nov, later): the closed state is no longer the flat journal-scene photo. It is a real CSS-3D
  book like Rahasya: nb-front / nb-back / nb-edge.webp are perspective-straightened from Aryan's Gemini 4-angle render
  (homography warp, corners hand-measured), nb-spine.webp = the leather strip of the front. .nbk-solid in notebook.ts
  adds back, spine, fore-edge, top, bottom + a frayed red ribbon. Hover tilts, press + drag turns it, tap opens; when
  closed again it stays a 3D book. .nbk-photo is hidden (kept in the markup only as a no-JS fallback).
  THEME (29 Nov): "Explorer's field journal". Closed = a REAL photo of the journal on slate (Aryan's Gemini image,
  public/images/notebook/journal-scene*.webp, slow breathing + brass glint); tap → photo lifts, the flat cover
  (leather texture tinted olive, leather spine strip, strap + buckle, brass corners, compass cut from the photo:
  compass.webp) swings open. Pages: cream aged paper (paper.jpg lightened), sepia graph grid, faint contour lines,
  brown-black ink; stitched leather spine replaces the spiral. Theme CSS = the "FIELD JOURNAL THEME" block at the
  end of Notebook.astro's <style>.
  Cover colours are SAMPLED from the photo: olive suede rgb(76,72,59) (CSS mottling + grain + dust specks), tan
  spine rgb(126,101,78). Opening animates the book from where it lies in the photo (same size + tilt) to straight
  on screen while the cover opens (notebook.ts openBook). Backdrop = slate cut from the photo (slate.webp).
- Bucket list (/bucket/, noindex): header icon = small burgundy book next to Search. PRIVATE: wishes live ONLY in the
  encrypted Gym vault (key "fit:bucket") — never in the repo/HTML. fit-app.ts shows its lock inside [data-fit="bucket"]
  (styled as a brass plate) and, once unlocked, hands src/scripts/bucket.ts a get/set bridge via the 'ascent:vault'
  event (null on lock/auto-lock). Page: src/pages/bucket.astro = original SVG treasure cove (lake, boat + lantern,
  open chest, gold, gems, god-rays, canvas dust/fireflies, parallax, optional ambient sound if Gym sound is on) + the
  book. Book = old burgundy hardcover "Rahasya — The Sealed Pages" (title in src/data/bucket.ts, one place): torn
  aged pages, page turns, p1 owner page, Contents (clickable, progress per year), one page per wish (sorted by
  target month/date), Fulfilled gallery. Wishes: add/edit/delete (editor dialog), steps checklist + gold progress,
  tick = red wax seal + gold dust + chime. Search + filters (year, kind, status). Deep links #p-N after unlock.
  Included automatically in Settings → Full backup (fit:vault) and Gym export.
  Real textures (Pexels, free licence): public/images/bucket/leather.jpg (#18786378, tinted burgundy via
  multiply) and paper.jpg (#235985, toned dark golden-brown, shifted per page). Cover says "Ascent · Vol. II"
  (Gym notebook "Altitude" = Vol. I). The cove is now a PHOTOREAL still made by Aryan in Gemini
  (public/images/bucket/cove-wide*.webp 16:9, cove-tall.webp 9:16) brought to life by src/scripts/cove-gl.ts
  (one WebGL shader: lake ripples + glints, breathing sunbeam + dust motes, wall caustics wobble, lantern
  flicker, gold specular glints, slow push-in, parallax). Masks + book hotspot are polygons in image space
  (SCENES in cove-gl.ts) — if the photo changes, redraw those numbers. Calm mode / no WebGL = still photo.
  COVE BOOK (29 Nov): the closed cove photos (cove-wide, cove-wide-1000, cove-tall) have the Rahasya book PAINTED IN
  (its cover / page edge / strap warped onto the photo book's three visible faces, photo light & shade carried over).
  The book moves with the shader for free. The *-open photos still show the original open book (only seen glowing
  after unlock). Text selection inside both books = old gold / sepia (global.css), not the site pink.
  BOOK COVER (29 Nov) = Aryan's Gemini photos, not CSS: cover-front.webp (front), cover-inside.webp (inside board,
  "Ex Libris" bookplate), cover-spine.webp + cover-edge.webp (cropped from his 3-angle render), cover-back.webp (plain
  leather built from the inside photo). Closed book = a real CSS-3D solid (.bk-solid in bucket.ts: back, spine,
  fore-edge, top, bottom at depth --T): mouse hover tilts it, press + drag (mouse or finger) turns it all the way
  round, release springs it home; a plain click/tap still opens it. The old CSS text/seal layers stay in the DOM but
  are hidden (.bk-cover > :not(.bkc-open)). Header bucket icon = cover-icon.webp; on hover only the book pops out of
  the ring in 3D (ring size unchanged).
  The Gemini ✦ corner mark was removed from the front + inside photos (at Aryan's request) by reversing its 30% white
  overlay, so the frame/leather under it is the real pixels, not a smudge.
  Second photo set = same scene with the book OPEN & glowing (cove-*-open.webp). Locked = the plain photo + an
  antique cast-brass PADLOCK (shackle, keyhole escutcheon, rivets, verdigris) that wraps the vault form: engraved
  passcode slot, wax-seal fingerprint button, plate shakes + slot flashes red on a wrong passcode (watches .f-err).
  Unlock = keyhole turns, shackle springs, plate sinks, then the shader cross-fades ONLY the book area to the open
  photo with a light bloom + rising gold dust. Hidden key D toggles all effects (before/after compare).
  Effects are deliberately visible: flowing lake + reflections, shore lapping line, boat rocking (mask warp),
  breathing beam + streaks + dust + flare, rippling wall caustics, lantern flame, travelling gold glints.
  GOTCHA: masks are read from the canvas ALPHA channel (blurred white-on-transparent keeps red = 255).
  Each wish page ends with a date ledger (Inscribed = created, Fulfilled = done, "N months later") and an old
  sepia MEMORY PHOTO (album corners; empty = undeveloped daguerreotype "A memory waits here"). Photos are shrunk
  to ~1100px JPEG, ENCRYPTED with the vault key (bridge seal/open) and stored in IndexedDB "ascent"/"bucket-photos"
  (src/lib/photos.ts) — localStorage is too small. Settings → Full backup includes them as "idb:bucket-photos".
  Editor has "Written on" + "Fulfilled on" date fields.
- Weekly post (/post/): builds a LinkedIn draft from the last 7 days of journal + LeetCode submissions.
- Projects (/projects/): each project = a CSS "folder" (tab + paper sheets + stitched front cover, sheets lift on hover).
  Folder page = list of documents; document page = sticky Contents (h2s, highlights while reading; collapsible on phones)
  + prose + prev/next. status 'planned' docs still get a page with a "Coming soon" notice. Folders now: Ascent (SRS IEEE 830,
  System Design, Tech Stack & Deployment, Security & Privacy, Test Plan, Changelog & Roadmap — written from the real code;
  UPDATE THEM when behaviour changes) and Parkinson's Disease Detection (Overview ready; SRS, Dataset, Model, Results planned).
  "Also built" list under the folders reuses `projects` from profile.ts. Never put private data in these documents.

## MY PREFERENCES (follow these)
- Everything FREE (no paid domain/services). URL stays aryanjainsoni.github.io for now.
- Design: "quiet luxury" — warm espresso/ivory, Fraunces serif + Inter, one ember accent, lots of space,
  minimal motion (no magnetic/tilt/scroll-marquee effects). Subtle cursor glow is wanted on every page.
  Real brand colours on social logos on hover. Light + dark mode must both work.
- Before adding ANY new memory/achievement/detail: ASK ME THE DATE (year / month / day) — the site is a
  date-sorted timeline.
- Privacy: never publish phone, home address, date of birth, medical info, or private emails.
- No fake or automated commits — GitHub green dots must come from real work.
- Always verify in a real browser at ~1280px and 375px wide, check no horizontal overflow, then push.
- KEEP THIS FILE CURRENT: every change to the site updates this file (brief + CHANGELOG + OPEN TO-DOS) in
  the SAME commit. It's my backup if the AI account disappears.

## KNOWN GOTCHAS (learned the hard way)
- Astro dev server sometimes serves stale CSS after edits → restart it before judging a visual bug.
- Grid children with wide content (heatmaps, tables) need `min-width: 0` / `minmax(0,1fr)` or mobile
  pages overflow. Absolutely-positioned hidden inputs need a `position: relative` parent.
- SplitText (hero name) masks clip descenders — keep `.split-parent { overflow: visible }` + taller
  line-height on `.split-char`.
- Inline <script is:inline> blocks share global scope — wrap in an IIFE to avoid duplicate `const`s.
- Fraunces italic "J" needs extra horizontal padding when using background-clip:text.

## OPEN TO-DOS
1. Dates I still owe (ask me): school sports years; volunteer at #Tech; abacus exact years (I'll send the
   certificate). Drawing: I'll send photos of my drawing books / sketches / paintings (many are dated) → build an
   art timeline/gallery from them. Items still marked `// TODO` in src/data/profile.ts.
2. Roadmap: Week 1 project case studies (start with Breast Cancer Prediction) → Week 2 Notes Library
   (PDFs, searchable) → Week 3 Achievements gallery (certificate/newspaper photos) → Week 4 GitHub README
   polish + SEO/OG share image + sitemap.
3. Gym — status: built and live. Notebook: keep adding chapters as I learn (ask me what to add).
   Smart gym DONE (2026-12-05, logic in src/lib/smart.ts): workout log + progressive overload, recovery score,
   sleep chart, gym-day carbs, phase engine, Sunday coach, weekly volume. Lock/encryption details are under "HOW THINGS WORK → Gym lock".
   Still to add: my personalised diet plan (old chart already merged into src/data/meals.ts; ask me for my vitamin report first); my exact supplements; my workout
   plan as a new Workout section (aesthetic V-shape, 60-min strength + incline walk); fingerprint on my
   Android phone failed (NotReadableError from Android credential manager, Chrome 158) — added a retry
   that registers without PRF eval and reads PRF at sign-in; ask me if it works now;
4. Settings v2 is live — ask me if the phone install / offline / calendar reminders work on my phone.
5. Projects → Parkinson's Disease Detection: code is in ~/parkinson-detection (not in this repo). After real training,
   fill 02-srs / 03-dataset / 04-model / 05-results (status → ready), add results table + Grad-CAM image, Hugging Face
   demo link + GitHub code link in src/data/projects.ts. ASK ME the project's start date (and team/college course if any).
6. Insights: in GoatCounter click "disable for this browser" on each of my devices; make an API token (Settings → API, Read statistics) and paste it in /insights/ for referrers/devices.
7. New Google Sheet (Habit_Tracker_v2 with times + weekday weekly tab) → when I share its link, update
   site.trackerUrl.

## CHANGELOG (newest first — add one line per change)
- 2027-01-02: The Home letter is OPEN: its opening day (1 Jan 2027) has passed and Aryan asked for it, so the approved text is now in src/data/letter.json. Visitors tap the envelope to read it.
- 2026-12-28: Consistency (Home + Yantra): the LeetCode and GitHub streak cards now show a small 'Highest 🏆 N' line inside the same card (still 3 columns). Stats.astro item `best`; live scripts raise it via data-lc/data-gh="best".
- 2026-12-28: Chitrashala: Crimson Moon (14 July 2024) and Quiet in Red (10 February 2024) got their dates from Aryan, so both now hang in the 2024 hall, and stay on the two entrance easels (those are never empty now). New optional `date` on a drawing: shown on the plaque instead of the year.
- 2026-12-26: Interview Prep notebook: added "Top 200 questions" in 9 topics (`src/data/interview200.ts`, one line per question). Each answer shows a Hinglish meaning first (`h`), then the English answer. Contents has two parts (My notes / Top 200 questions); Practice cards come from the part that is open.
- 2026-12-24: DSA Checklist card removed from Yantra (it already opens from two places on Home); /dsa/ itself is unchanged, DSA Revision stays in Yantra.
- 2026-12-23: Chitrashala 'Plan of the halls' redrawn as a real floor map (old paper, raised walls, golden doors, dotted ways, red pin); `plan()` in src/scripts/gallery-props.ts, grows by itself with new years (4 per row).
- 2026-12-23: Chitrashala peacock is now Aryan's own image in real relief: `tools/peacock_layers.py` cuts it into tail + body (gallery/peacock-{tail,body}{,-n,-h}.webp: colour, normal, height), `peacock()` in src/scripts/gallery-props.ts pushes them out in 3D on the marble stand.
- 2026-12-23: Chitrashala walls beside the door filled: 'The artist' (half pencil-sketch effect, half photo; made by tools/artist-sketch.mjs from images/me-full.jpg → gallery/artist.webp; slim black frame, no royal styling) and a modelled bronze + enamel peacock; entrance also has 'How a drawing is made' (4 frames, put 4 photo paths in FRONT.steps) and a clickable 'Plan of the halls' (night palace, one doorway per year) (also in every year hall). All are `prop` entries in src/data/gallery.ts, drawn by src/scripts/gallery-props.ts (peacock, portrait, plan) and `prop()` in chitrashala.ts.
- 2026-12-23: Chitrashala music back to 5% (was 3%), his choice.
- 2026-12-22: Chitrashala is now an entrance hall + one hall per year. src/data/gallery.ts: a drawing with `year` gets its own year gate and hall automatically; without one it stays on the entrance easels. FRONT = first/latest/best/newspaper picks (empty until Aryan tells). Next year's gate stays locked until 1 January. The page rebuilds the scene for each hall (one at a time). Never guess a year.
- 2026-12-22: Home letter now opens 1 Jan 2027 (was 1 Jan 2028), his choice.
- 2026-12-22: Home end: 'Latest entries' replaced by src/components/Letter.astro, a sealed envelope that turns over + countdown to 1 Jan 2028 (src/data/letter.json). Owner-only 'Write my letter' dialog saves to localStorage goals:letter (synced encrypted). NEVER put the text in the repo before the opening day; on that day fill letter.json `text` and everyone can open it. Unused ideas (night mountain with lamps, 3 demos) are in ~/Documents/Ascent_Drafts.
- 2026-12-22: Chitrashala gate: icon buttons in one row (man, woman, eye, door, Exit). Exit inside the hall now walks you back out of the door (museum.leave(), sound fades via hush()); Exit at the gate leaves to the previous page. Fixed: clicking a person at the gate selects them (hook was commented out). Install card no longer shows on /chitrashala/.
- 2026-12-22: Chitrashala outer gate: elephant (x=±1 bay, facing the door) and tree-of-life (±2 bays) bas-relief walls, displaced planes with height maps (gallery/gate-elephant*.webp, gate-tree*.webp), plus brass kalash with lotus. Preview at 1440×800: gate view about 48 → 38 fps; real phone not checked.
- 2026-12-22: Chitrashala ceiling and lights: carved walnut panel in every coffer (gallery/ceiling.webp), modelled brass/black swivel spotlights (side ones aim at the paintings), soft-edged light beams (shader, side beams laptop only), floor light pools baked into the floor lightmap from gallery/lightpool.webp.
- 2026-12-22: /story/: soft music toggle (off by default, localStorage pref:story-music, follows site volume, fades with play/pause). Track: Inspiring Documentary by AtlasAudio (Pixabay 613503, Pixabay Content License) → public/audio/story.m4a.
- 2026-12-22: /story/ "The Making of Ascent": cinematic player (Ken Burns, typed titles, day/commit counters, chapter bar, keys + swipe, ?play autostart) + scroll mode. Chapters in src/data/story.json; counts from git + this changelog via src/lib/story.ts at build (deploy now fetch-depth 0); public changelog lines after the last chapter become an auto 'Still climbing' scene. scripts/story-shots.mjs = time machine (builds past commits, Playwright shots of allow-listed PUBLIC pages only, makes og.jpg). .github/workflows/story-shots.yml shoots on '#milestone' commits. Watch buttons on Home hero + Projects/Ascent; Base now takes image/imageAlt for OG. Habit-sheet image has names blurred.
- 2026-12-22: Timeline: 5 school photos (cropped + colour graded, public/images/school/) on St. Joseph (4) and Sport (1); tl-pics now print-style cards with hover captions.
- 2026-12-22: Chitrashala: removed the brass wall panel in niches (it overlapped the painting frame and plaque).
- 2026-12-22: Chitrashala realism: diya on a brass wall plate + curved arm (terracotta cup, small shadow under it), baked ambient occlusion where niche side walls / floor meet the back wall, darker niche sides toward back and floor, real raised brass panel frames (painted rectangle removed), walnut skirting in every niche, plaster bump map (lighter on phones). Uses three/examples BufferGeometryUtils.mergeGeometries.
- 2026-12-22: Chitrashala sound: files preload + decode on page load (suspended AudioContext) so music, hall and footsteps fade in right as the door opens and the character walks you in; footsteps lowered to 0.28 and also play during the door walk-in.
- 2026-12-22: Journal (/days/): List | Calendar switch (month grid, written days link to the parchment sheet, ‹ › limited to first/latest month) + Newest/Oldest order; both remembered in localStorage days:view / days:order.
- 2026-12-22: Diary sheet: Sleep shows "7 hr" (not "7h"); removed the curled-corner triangle.
- 2026-12-22: Chitrashala mix + pace: music 3%, hall whisper 14%, footsteps 0.5 with gentler EQ so they blend; walking slowed (1.7 / 1.3 m/s with a companion, wheel 0.7).
- 2026-12-22: Diary sheet 3D: CSS perspective stage (tilted back, mouse parallax tilt + moving candle highlight), blurred cast shadow on the desk, letter folds, curled corner, 3D unfurl; stage has a real height so the sheet always fits.
- 2026-12-22: Chitrashala: Exit goes back to the page you came from (Home only on a direct visit); sound starts when you walk through the door and fades in over ~4 s; music capped at 5% (hall 30%, footsteps louder) so steps stand out.
- 2026-12-22: Journal split from Yantra: new /days/ page lists the days (Home Journal card, 'Read the journal', key j, entry back-link point there); Yantra (/journal/) shows tools only. Diary popup redone as ONE Rahasya-parchment sheet: no scroll (text auto-fits via --fs), no day-to-day arrows/swipe, ✕/Esc/outside click closes.
- 2026-12-22: Chitrashala sound (src/scripts/museum-sound.ts): Modern Ambient music (Pixabay 601074, AvelineMusic), MET museum hall ambience (Pixabay 48359), marble footsteps only while walking with EQ+compressor (Pixabay 107845); all Pixabay Content License, AAC m4a in public/audio/museum/. 🔊 HUD button saved as pref:museum-sound; follows master volume.
- 2026-12-22: Journal entries open as a paper-diary modal (src/scripts/diary.ts + styles/diary.css; cover opens, stamp date, washi tags, stats ticket, ←/→/swipe turn pages, URL updates). Cover images get ?v=<content hash> (TopicCard) so a replaced cover never shows stale from the SW cache; SW v27.
- 2026-12-22: Interview Prep notebook: new topic '📘 Ascent words' (109 cards: his loose words → real tech names). TECH_NOTES.md table now has all 109. Add new words to both.
- 2026-12-21: Added TECH_NOTES.md: Aryan's loose words → real tech terms, Ascent stack in interview language, how he builds with AI. Append new terms to section 4 whenever he uses a loose name.
- 2026-12-21: Timeline ECG pulse slowed again (14s per loop).
- 2026-12-21: Timeline panel buttons restyled to pop: first one sunset-filled with shine sweep, others glowing gradient border, staggered pop-in; address shown as a chip.
- 2026-12-21: Timeline dots clickable: map on demand (q = short map search), Google Maps + school website links, page buttons (Art→Chitrashala, Code→DSA, AI→Projects, Body→Sādhana). `photos` field ready for his own photos.
- 2026-12-21: Timeline pulse slower (6s). Chitrashala HUD buttons are icons now (eyes, tour play/stop, all works) plus a new Exit icon to Home.
- 2026-12-21: Home Chapters timeline now starts at 2005 (Born, Golden Era c.2008, St. Joseph c.2012; school years counted back from Class X 2021). 10 milestone dots.
- 2026-12-21 — Chapters timeline looks like a heart monitor: its own glowing panel with an ECG grid and a blinking “Live” dot, a heartbeat line (one beat between two chapters) with a light pulse running along it, and the chapters light up one by one until the visitor taps one. Calm mode / reduced motion stop the animation.
- 2026-12-21 — Home: the big “story so far” paragraph is gone and Chapters is now one thin timeline strip (dots in time order, tap one to read its line; scrolls sideways on phones). Data still `chapters` in src/data/profile.ts.
- 2026-12-21 — Home “Work” section (sticky project cards) removed, on his wish; those projects (`projects` in src/data/profile.ts) now show as full cards with stats and links under “Also built” on /projects/ (`#also`). Explore links them there.
- 2026-12-21 — Chitrashala card cover is now a museum scene in the same modern style (easel with a framed painting, velvet rope, gallery wall); the old 3D-hall photo is kept outside the repo.
- 2026-12-21 — Goals card cover (copper target with arrow, checklist, progress ring, streak flame) at `public/images/covers/progress.webp`, shown whole with `fit`.
- 2026-12-21 — Projects card cover (rocket lifting off a blueprint platform with website, ML chart and health cards) at `public/images/covers/projects.webp`, shown whole with `fit`.
- 2026-12-21 — DSA card cover (laptop with code turning into a glowing tree and array, modern style like Journal) at `public/images/covers/dsa.webp`, shown whole with `fit`.
- 2026-12-21 — Journal cover replaced by a modern one (open journal + copper pen on dark, his pick), shown whole with `fit: '#17130e'` (object-fit: contain on the photo's edge colour) so the wide card never cuts it.
- 2026-12-21 — Home Journal card has a cover photo (“Jharokha” theme: carved Rajasthani window, open diary and diya) at `public/images/covers/journal.webp`; new optional `focus` in `topics` (src/data/site.ts) picks which part of a cover stays visible. Master copies stay outside the repo.
- 2026-12-20 — Long pages are short on phones (phone UI plan, step 6 of 6, the last): shared `src/components/SeeAll.astro` + `src/scripts/see-all.ts` (Home, Yantra, Log preview), Explore shows 3 rows per group until “See all” (a search or filter shows everything) with the filters behind one button, Yantra tools are compact rows, Log sections fold with an answered count. Laptops are unchanged.
- 2026-12-20 — Gym → Body graphs show progress: each step of the line and its dot is green (better) or red (worse), with an ↑/↓ “Improving / Getting worse” remark and the change since the last scan (`trendOf` in `src/lib/body-fields.ts`; weight and BMI are judged by the goal, else the healthy BMI range). Dots now sit exactly on the line. Same colours and remark on `/tools/bmi/` → My reports.
- 2026-12-20 — Finger-sized controls (phone UI plan, step 5 of 6): Exam countdown chapters are 44px, removing a chapter or exam now needs the card's Edit button, “Add” button for chapters; Log page has a short heading and bigger buttons on phones.
- 2026-12-20 — Khazānā always opens on the “Who are you?” cards (never straight into the last choice); picking one opens `/tools/?for=<who>` with that person's tools, Back returns to the cards. `tools:persona` is no longer used.
- 2026-12-20 — Khazānā hub rebuilt (phone UI plan, step 4 of 6): search on top, “Who are you?” as chips (Everyone by default), working tools in 4 groups (Study, Plan your day, Fitness & health, Career), each tool once, “Coming soon” folded at the end. New tools: add to `G` in `src/pages/tools/index.astro`.
- 2026-12-20 — Tool pages: shared top `src/components/ToolHead.astro` (name, short heading, explanation behind “How it works” on phones) on all 11 tools, so the tool starts right away (phone UI plan, step 3 of 6). New tools must use it.
- 2026-12-20 — /tools/routine/ rebuilt like his own planner (phone UI plan, step 2 of 6): one numbered list (plan · time · tag · tick) with a % ring, no tabs or week strip; ✎ Edit opens a full-screen editor (save for My routine or Only this day, days, ready routines); month history, PDF / calendar / image and backup fold away below. Same storage keys, old data works; changing the routine no longer changes past days.
- 2026-12-20 — Khazānā: removed the separate Gym Plan Builder card on top; the tool is now only under Fitness & sports and Just exploring (phone UI plan, step 1 of 6).
- 2026-12-20 — Body reports: new reader that works by position (`src/lib/scan-geo.ts`: read the page, zoom in on each name, readings vote, and numbers must agree with each other) for any layout (InBody sheets, app cards, tiles, tables, pounds, tilted photos). Used by Gym → Body and /tools/bmi/. Field list in `src/lib/body-fields.ts`; only numbers a report has are shown, also in graphs and history. /tools/bmi/ got “Your body report” + saved reports (localStorage `tools:bmi-reports`). Plan / Today use only scans with body fat and skeletal muscle.
- 2026-12-20 — Add a scan reads Aryan's own smart-scale layout (name, small second name, number at the right). A picture is now read up to five ways and the readings vote (`mergeScans` in `src/lib/scan-parse.ts`): BMI must fit height + weight, fat % must fit fat mass, muscle / lean / bone must be a possible share of the weight. A weight far from the last scan is left empty instead of filled.
- 2026-12-20 — Gym → Body → Add a scan: upload photos / screenshots / PDF of a smart-scale or InBody report (several at once) or take a photo; date + all 11 numbers fill in, he checks and saves. Read on the device only. `src/scripts/scan-upload.ts` (UI) → `readScan` in `src/lib/report-read.ts` → `src/lib/scan-parse.ts` (text → numbers).
- 2026-12-20 — Chitrashala picture quality: each drawing now has `<id>.webp` (hall) and `<id>-full.webp` (every pixel, loaded for close-up; `full` in gallery.ts), made by `tools/gallery-art.mjs`. Close-up always renders at the full screen sharpness; walking lowers it by itself to stay smooth. New frame bevel, mount with a cut edge, wall shadow, and a "Full size" viewer with zoom.
- 2026-12-20 — BMI tool: upload a report (photo, PDF, drag, paste) or take a photo on phones, and sex/age/height/weight fill in by themselves; manual form unchanged. Read ON THE DEVICE, never uploaded: `src/lib/report-read.ts` (Tesseract files in `public/vendor/ocr`, pdf.js; both load only when a file is picked) → `src/lib/report-parse.ts` (text → numbers, English reports). Chitrashala: easel paintings have a solid wooden back, so they are no longer see-through from behind.
- 2026-12-19 — Chitrashala step 3: first two real drawings (Crimson Moon, Quiet in Red) on the easels, empty frames say "Coming soon" (tour and arrows skip them), four visitors (two on phones) who think at the drawings, step aside and stroll. The Home "Art" card is now Chitrashala (`topics` in site.ts, cover `public/images/covers/chitrashala.webp`), link in the ☰ menu, in the sitemap, no longer noindex. New drawing: master → `~/Documents/Ascent_Gallery/drawings`, line in `tools/gallery-art.mjs`, entry in `src/data/gallery.ts`. Year, medium and date: ask Aryan, pending for all drawings.
- 2026-12-19 — Chitrashala step 2: realistic man/woman to walk with. Pick at the door (Man / Woman / Just me, saved in `cs:who`), camera follows from behind, "My eyes" button, character hides in a painting close-up and turns to the nearest painting when standing. `src/scripts/gallery-people.ts`, files `public/images/gallery/people/` made by `tools/gallery-people.mjs` from Microsoft Rocketbox models (MIT, keep LICENSE.txt; masters in ~/Documents/Ascent_Gallery/characters). Next: other visitors.
- 2026-12-19 — Chitrashala (चित्रशाला) step 1: new page `/chitrashala/`, a walkable 3D royal museum for Aryan's drawings (Three.js). Gold door, carved arches, diyas, walking (click/tap floor, drag, keys, phone joystick), painting close-up, guided tour, "All works" list. Scene `src/scripts/chitrashala.ts`, pictures `src/data/gallery.ts` (`ART` is empty, sample pictures fill the frames), textures `public/images/gallery/` made by `tools/gallery-textures.mjs`. noindex and not in the menu until real drawings are in. Next: his character, then other visitors.
- 2026-12-17 — Today goals: goals added only for one day (in its own list, not in the normal list) get an accent bar, soft tint and a "✦ Planned" badge (`li.planned`).
- 2026-12-16 — Today goals: each daily goal can repeat on chosen weekdays (Edit goals → "↻ Every day" → pick Mo–Su, `g.days`). Sheet, %, streak, best/weakest habit, Yantra review, Daily Log and reminders count it only on those days.
- 2026-12-15: Sādhana Body charts — hover (laptop) or tap (phone) a dot to see a bubble with value + date (e.g. "64.9 kg weight · 18 Nov"); edge dots flip the bubble so it stays inside the card. fit-app.ts spark() + fit.css .f-spark .tip.
- 2026-12-14: Panchāng Hindi dates — header plaque, phone bar and the open panel show the date in Hindi (window.pcDate/pcPaint in Base.astro). Settings → Panchāng → "Hindi dates": हिंदी (१४ दिसंबर, default) · १२३ (१४ DEC) · Off; stored in localStorage pref:hindi (per device).
- 2026-12-10: Rahasya — tapping the book in the sand now brings it up CLOSED (cover, "Touch the cover"); pages open only on a second tap on the cover.
- 2026-12-10: Rahasya — the book no longer opens by itself after unlock (a leftover #p-N in the URL used to reopen it); it opens only when tapped. Stale #p-N is cleared on load.
- 2026-12-10: Sync now writes to branch `sync` of the private repo (created from the default branch on first run, so old data carries over) — auto-sync commits no longer inflate the GitHub contribution graph. Deploy cron is now hourly so the Home GitHub graph stays close to github.com.
- 2026-12-08 Sync form: token + passphrase are now text inputs drawn as dots (.sync-secret, -webkit-text-security) with autocomplete off — Chrome kept offering to OVERWRITE the saved vault passcode with the sync passphrase. sw.js → v26.
- 2026-12-08 SYNC v3: storage moved from a gist to a PRIVATE repo (default <login>/ascent-sync) via the Contents API; token = fine-grained, only that repo, Contents read/write (setup refuses a public repo). sync.json = {app, v:2, salt, iv, ct}; Rahasya photos/videos now sync too: 'p|<id>' = {at, caption, kind} in the data map, media = m/<id>.json (decrypted with the vault, re-encrypted with the sync key; >70 MB skipped); deletes remove the file. Two-way like a chat app: ETag poll every 20 s while visible (304 = free), 2 s after any change ('ascent:goals-changed' / 'ascent:data-changed' / new 'ascent:photos-changed' from photos.ts), on focus/online; PUT with sha → 409 = rerun. Tested end-to-end in the preview against an in-memory GitHub mock (main upload, copy join, wish/photo/video add + delete). sw.js → v25.
- 2026-12-08 SYNC v2: syncs EVERYTHING private — goals:*, log:draft:*, dsa:*, pref:settings, smart:vocab + every vault key (as 'v|<key>', via new vaultApi.dump()/apply(); sync:cfg stays per device). Rahasya photos/videos (IndexedDB) are NOT synced. Setup asks the device role: Main (laptop: first sync replaces the cloud) or Copy (phone: takes the main copy exactly, old phone data dropped; refuses if no sync / cloud empty). merge(..., mode 'normal'|'local'|'remote'); 'sync:first' holds the role until the first success. fit-app persist() fires 'ascent:data-changed'; Rahasya re-renders on 'ascent:vault-synced' when the book is closed. sw.js → v24.
- 2026-12-08 SYNC laptop ↔ phone for Today habits (all localStorage goals:* keys). src/scripts/sync.ts (loaded by settings.ts on owner devices) + pure merge src/lib/syncmerge.ts (3-way merge vs per-device base 'sync:base'; tick maps combined; first join = cloud lists win; 60-day tombstones). Storage: ONE secret gist on Aryan's GitHub, file ascent-sync.json = {salt, iv, ct} AES-GCM (key = PBKDF2 310k of his sync passphrase). Token (gist scope only) + derived key live in the vault ('sync:cfg'); sync runs only while the vault is open: on unlock, 2 s after 'ascent:goals-changed', on tab focus, every ~60 s. Pulls fire 'ascent:goals-synced' → GoalsBoard redraws. Settings → 'Sync · laptop ↔ phone' (setup / Sync now / Turn off); GoalsBoard backup panel shows [data-sync-note]. sw.js → v23.
- 2026-12-07 Home → Explore ("in chapters") tidied: only LIVE topics as big cards (Journal wide · DSA · Projects · Goals wide; Sādhana left out — it already has its own section above); every ready:false topic moved to a compact "Coming soon" chip shelf below. A topic flips from chip to card by setting ready:true in src/data/site.ts.
- 2026-12-06 Today habits (GoalsBoard): future days open (up to 1 year ahead) to plan a goal list for that ONE day (goals:only:<day>); ticking stays locked until the day; Today shows "Planned ahead" links for the next 30 days.
- 2026-12-06 Projects: Parkinson's Disease Detection folder now shows its date (since 28 Nov 2026, confirmed by Aryan).
- 2026-12-05 · Yantra coin: new BACK face (brass back-plate with visible clockwork, 'ASCENT · ARYAN JAIN · MMXXVI' medallion, यन्त्र, No. 001 · THE TOOLS). public/brand/yantra/yantra-back.webp = disc [70,70,884] of the 1024 Gemini image → 404 + 8 px pad = 420, circular mask, white keyed out. Original: ~/Documents/Ascent_Icons/yantra-2-back.webp. sw.js v22.
- 2026-12-05 · Consistency (Home + Journal page): the whole Journal card is clickable → /log/ (Daily Log, publish to GitHub), plus a 'Write today’s log →' button; same data-go pattern as the LeetCode card.
- 2026-12-05 · Rahasya back button goes one step at a time: open pages → 'Close the book' shows the closed book (long-press/drag to turn it) → then 'Back to the cove'. Esc does the same. Label switches automatically (after() in bucket.ts).
- 2026-12-05 · Rahasya memory VIDEOS: the memory slot takes a photo or a video (accept image/*,video/*). Video → shrinkVideo() in src/lib/photos.ts re-records it at ≤720p ~2.5 Mbps in real time (progress card .mem-busy, max 60 s, longer = first 60 s kept); sound only when WebAudio really runs; output is checked (plays + not cut short) else the original is kept (≤40 MB). Stored encrypted like photos (PhotoRec.kind 'video', data-URL) → shown as a silent looping <video> with ▶, tap = big view with sound. Tested in real Chrome: 13 MB → 1.3 MB, full length.
- 2026-12-05 · Rahasya: new wish kind 'Wish' (shooting-star icon), listed just before Dream in src/data/bucket.ts CATS.
- 2026-12-05 · Rahasya: darker ink everywhere on the pages (--ink #241205, --ink2 #3f2309, running header no longer faded, kind label + icons heavier) and stronger sepia emoji — small labels were too light to read.
- 2026-12-05 · Rahasya pages: paper texture no longer tiles (bg-size auto 150% no-repeat) → no seam lines at the top/bottom of a page. 'Pressed ink' look: crisp 1px paper highlight + hair shadow (no blur), darker/heavier wish title, darker 'why'; emoji wrapped in .emo (ink() in bucket.ts) and printed in sepia ink so they sit in the paper.
- 2026-12-05 · Rahasya wish page: fixed layout — the memory-photo slot is always the same size (5.4r) at the bottom; the story (why / notes / steps) fills the space above at full size and scrolls inside when long (no more shrinking ink or 'tight' smaller photo). Emoji in wishes render fine (system emoji font).
- 2026-12-05 · Rahasya wish kinds: added Dream, Moments, Family, Love, Creative, Spiritual, Giving back, Food, Self (src/data/bucket.ts CATS, with icons; 'Other' stays last). Old wishes unchanged.
- 2026-12-05 · **Smart gym (Sādhana)**: new `src/lib/smart.ts` (pure logic) wired into fit-app.ts. Today: workout card on the real Mon–Sat plan (src/data/workout.ts; day picker, kg × reps per set saved in DayLog.lift, double-progression hint from the last session, 🏆 PR via e1RM, ⏱ rest timer, light mode = 2 sets −10%), recovery score (sleep + soreness `sore` + yesterday's sets + deload week). plan(): phase engine (habit ×0.75 → main ≤×1.2 → 7-day diet break at day 56 for cut/recomp ≥63 days → finish), gym-day carbs (rest −250 kcal, lifting days share it), Sunday coach changes (fit:coach, ±300 kcal / +3000 steps cap, fit:coachSeen). Plan tab: phase timeline, Sunday coach card (Apply / Keep), weekly volume per muscle (10–20 sets zone), 14-night sleep chart. All data stays in the encrypted vault.
- 2026-12-05 · **3 new Khazānā tools**: `/tools/cgpa/` (SGPA/CGPA on the 10-point scale, quick SGPA mode, % ×9.5/×10/(−0.75)×10, target SGPA, chart; tools:cgpa), `/tools/exam/` (countdown cards, chapter checklist, today's plan = chapters left ÷ days left, .ics with alarms 1 day + 2 h before; tools:exam), `/tools/dsa-revision/` (spaced repetition 1·3·7·14·30·60 days, easy/ok/forgot, weak topics; tools:dsa-rev). Wired into tools/index (Student), Explore search (new "Tools" group), sitemap, offline page, sw.js (v21) and Insights events (tool-cgpa, tool-exam, tool-exam-ics, tool-dsa).
- 2026-12-04 · **Sādhana kund: real side + back**: `public/brand/sadhana/side.webp` (brass ring handle, paisley) replaces the stand-in, new `back.webp` (Surya mandala) used for the back face (Kund3D `.bk`, Base `.kn` --t-back); same crop as the front [206,237,1806,1355] of 2000px. Originals: ~/Documents/Ascent_Icons/sadhana-2-side, sadhana-3-back.
- 2026-12-04 · **Khazānā chest = "Kuber ka Khazana"** (aged black ebony, gold filigree, navratna gems, peacock lock): new textures in `public/brand/pitara/` (front/back/side cut so the lid seam is at 32.5%, top, inside, new `floor.webp` coins and `wall.webp` velvet; *-s small icons regenerated). Originals in ~/Documents/Ascent_Icons/khazana-1..5. Chest3D colours darkened to ebony.
- 2026-12-03 · **Pitārā renamed KHAZĀNĀ (ख़ज़ाना)** everywhere visitors see it; URL `/tools/` and the image folder `public/brand/pitara/` keep their names (older lines below say Pitārā). `magic.ts`: fountain of 16 gold coins, jewelled crown instead of the compass. `vol.ts`: the Explore grid no longer pauses when the page has no focus (it froze on screen while the lid kept moving).
- 2026-12-03 · Home: "Try it now. Free." section removed (`TryTools.astro` deleted); the tools live in Pitārā.
- 2026-12-03 · 3D effects lighter (`vol.ts`): paused while the window is not focused, ~12 fps for the small header icon, ~30 fps in the Explore grid.
- 2026-12-02 · **GitHub card in "Showing up, daily"** (`Consistency.astro`, so Home + Yantra): commits, streak, contributions, heatmap, 3 latest commits. Build: `src/lib/gh-activity.ts` (public contributions page + API, skipped if GitHub is down; `lib/github.ts` is a different file, for Prompt Studio). Live: `src/scripts/gh-live.ts` asks GitHub's public API from the browser on load and every 2 min, no key, no SQL. TO-DO next session: the new Pitārā design "Kuber ka Khazana" (5 photos from Aryan).
- 2026-12-02 · **Pitārā rebuilt + Explore on laptop**: `Chest3D.astro` now has a round lid (10 bent strips), a deep lit pit and a rattle-then-swing opening; `src/scripts/magic.ts` (WebGL SDF objects: gem, key, hourglass, compass, dumbbell, coins, light shafts, stardust) flies out when the lid opens, driven only by the lid's real angle. Shared engine for fire + magic = `src/scripts/vol.ts`. `<ExploreGrid desk />` = laptop section under the Home hero (3×2, CSS zoom 2.1 + `--zm`). Sādhana hover kund is smaller (scale .66). TO-DO: new Pitārā textures (prompts sent to Aryan: front, back, side, lid panel, inside).
- 2026-12-02 · **Sādhana is a 3D agni kund with real live 3D fire**: `src/components/Kund3D.astro` (photos in `public/brand/sadhana/`, pit = 6 stepped layers) + `src/scripts/fire.ts` (WebGL ray-marched flame volume that reads the kund's CSS rotation; sparks, halo, `--fl` flicker light; pauses off-screen, drops resolution on slow GPUs, one still frame for reduced-motion/calm). Header: `.nav-sad > .kn` (NOT `.sd`, that is the Settings drawer); phone: Explore grid `.kd`. TO-DO: `side.webp` is a stand-in made from the front (used for sides and back); swap in Aryan's own side + back photos when they come.
- 2026-12-02 · **Pitārā is a real 3D chest** (`src/components/Chest3D.astro`, photos in `public/brand/pitara/`): header icon beside "Pitārā" pops out on hover, lid opens on glowing tools, drag = 360°, click = /tools/; phone Explore tile opens by itself. `*-s.webp` = soft small photos for the resting icon. Next: Sādhana icon the same way (front · back · edge).
- 2026-12-02: Panchāng date is chiselled into the copper / palm leaf (Cinzel + SVG filters #carve, #carve-s, #carve-leaf at the top of <body> in Base.astro). Aryan rejected the flat, modern, printed-on look: keep text on the 3D objects engraved.
- 2026-12-02: PANCHĀNG 3D plaque from Aryan's Gemini photos (public/brand/panchang: front · back · edge · open, backgrounds cut out). Header #cal-open = .pc in Base.astro (hover flips out, drag spins via spin3d in menu.ts, click opens the panel); panel top = .pc-hero (cover lifts, today's date on the palm-leaf page); phone Explore tile uses the same photos. spin3d now swallows the click after a drag. BMI/Gym orbs stay as they are. Next: Pitārā chest, then Sādhana mudgars (no 3/4 views needed).
- 2026-12-02: dsaSheet.known now holds all 40 of Aryan's LeetCode solves with dates (read from his progress page); 9 more of them are outside the list (knownExtra).
- 2026-12-02: /dsa/ has a 'Last solved' card (newest accepted LeetCode question with time, topic, difficulty + the two before it); live from leetcode_live().recent, last build's list as fallback.
- 2026-12-02: DSA CHECKLIST at /dsa/ (src/pages/dsa.astro + src/data/dsaSheet.ts: 25 topics, 166 entries, 148 unique, from Aryan's sheet, order kept). Auto-ticks from leetcode_live(); solves outside the list become '+' rows in the matching topic (FILE_UNDER) and never change the sheet %. Owner-only manual ticks `dsa:sheet`, added questions `dsa:extra`, also merges `dsa:bank`. Opened from the Home LeetCode card, DSA topic card and Yantra. supabase/leetcode.sql is now v3 (lc_q keeps num/title/solved_at; RPC returns `solved`) — run in Supabase on 2026-12-02.
- 2026-12-02: Sādhana per-tab background music removed (engine + public/audio/gym/*, ~9 MB). Settings switch renamed 'Book sounds'.
- 2026-12-02: Default goal 'Protein & creatine' moved 18:30 → 19:30 (after the evening gym).
- 2026-12-02: Diet slot times for an evening gym session of about 2 h — post-workout 19:30 (was 18:30), dinner 21:00 (was 20:45).
- 2026-12-02: Diet library (meals.ts) — old-chart meals merged (overnight oats, soya fried rice; full + light), 4 new dinners and 2 more lunches, whey in water, banana pre-workout. Slots and times unchanged. The full personalised plan (vitamin report, supplements) is still to do.
- 2026-12-02: Rahasya wish form — clearer labels: 'Target month (blank = Someday)', 'Exact target date (only if you know the day)'.
- 2026-12-02: Rahasya — REPLACES the continuation pages below: one wish = one page, always (story + dates + photo together). `fitWish()` shrinks the ink, then the photo; an extra-long story scrolls inside the page. Wish pages have no running header (text starts at the top); wax seal moved to the photo corner so it never covers text.
- 2026-12-02: Rahasya book — long wishes are never cut: why/notes/steps flow onto '· continued' pages (`wishPages()` in bucket.ts; date ledger + memory photo sit on the last one). Old 3-line notes / 4-step limits removed.
- 2026-12-02: profile.ts dates — football 2016–20 + Champions League Dec 2018, drawing published Oct 2019/Feb 2020, carrom Sep 2024, 3D printing 8–9 Mar 2025; gym lifelong; Aletheia AI removed.
- 2026-12-01 · LIVE LEETCODE v2 (supabase/leetcode.sql — run in Supabase; adds lc_cache.recent/qreq_*, lc_q cache): leetcode_live() now also returns the last 20 accepted problems with difficulty + topic tags. Daily Log auto-fills 'DSA / LeetCode' (Title (Easy) — Pattern: idea, for today's IST date) and 'One thing I learned' (top pattern of the day) — auto: 'dsa' / 'til' in dailyLog.ts; PATTERN map in log.astro.
- 2026-11-30 · Daily Log: headline is auto-suggested (auto: 'headline' in dailyLog.ts) from the day — latest GitHub commit idea, LeetCode count (now LIVE via leetcode_live), gym / PR, TIL, LinkedIn post, goals %, steps — and keeps updating until edited; 4 alternative ideas as tap-chips (#hl-sug).
- 2026-11-30 · /resume/ (owner-only, vault-gated): A4 one-page resume from src/data/resume.ts + auto counts (tool pages + Panchāng, all pages) + live LeetCode (data-lc); phone/email only in the vault (key resume:contact); ⬇ Download PDF = print CSS. Yantra card 'My Resume'; Pitārā 'Resume builder' stays coming soon. RULE: when a project/skill/cert/achievement is added to the site, add it to src/data/resume.ts too.
- 2026-11-30 · Sādhana → Notebook is now a SHELF: Altitude (gym) ⇄ new 'Interview Prep' notebook (components/InterviewNotebook.astro, data src/data/interview.ts: 8 topics, ~85 Q&A in Aryan's words; ready ticks in localStorage prep:ready; flashcard Practice; search; #prep deep link). Tabs, or swipe on a closed notebook.
- 2026-11-30 · LIVE LEETCODE: supabase/leetcode.sql (lc_cache + leetcode_live() via pg_net, refreshed ≤ every 2 min when the site is opened) + scripts/lc-live.ts updates every [data-lc] (Home 'LeetCode solved', Consistency stats, easy/medium/hard, streak, active days, 'live · updated X min ago') and the LeetCode heatmap cells (Heatmap cells now carry data-k). Nightly build stays as fallback.
- 2026-11-30 · PHONE: ASCENT wordmark back in the header (hidden only <340px); ☰ menu is a bottom sheet rising from 'More' (moved to <body> on phones — the header's backdrop-filter traps position:fixed); Home hero compact (96px photo + socials grid, lead hidden) + NEW components/ExploreGrid.astro: 3×N square tiles with live CSS-3D objects (Pitārā chest with opening lid + sparks, Sādhana dumbbell, Yantra disc w/ rim, Rahasya book3d, Panchāng desk calendar with today's date, Help/Insights coins), idle turntable + touch-drag 360° with momentum; phones only for now.
- 2026-11-30 · Panchāng: 'Add your own' reminders now shown to everyone (owner too) with repeat-day toggles (M–S, 'every day' / 'weekdays'), exported as weekly RRULE; owner's personal list stays owner-only.
- 2026-11-30 · Phone header: ☰ removed (it lives in the bottom bar's More), ⚙️ Settings shown instead; Settings item removed from the ☰ menu (no duplicates).
- 2026-11-30 · Offline v20 (public/sw.js): precaches every tool page + /data/exercises.json, caches exercise photos (jsDelivr), unknown pages offline → new /offline/ page (not Home). Smart install card (pwa.ts: phones, 2nd visit, 8 s, snooze 14 d; iOS shows Share → Add to Home Screen). SEO: canonical links, /sitemap.xml (src/pages/sitemap.xml.ts), public/robots.txt. Gym: '📤 Share my week' 1080×1350 image via share sheet (event tool-gym-share).
- 2026-11-30 · PHONE UI (≤560px): header = logo · Pitārā FREE · ☰ only; new fixed bottom bar (.bnav: Home · Pitārā · Search · Panchāng · More→☰, safe-area aware, dot mirrors ☰ dot); ☰ menu gains ⚙️ Settings; ↑ back-to-top after 1400px; smaller hero portrait; Home Try-it strip swipes sideways.
- 2026-11-30 · Sādhana → Gym: each day has a 'My extras' block — ➕ Add muscle group → shared picker (scripts/ex-picker.ts: real-photo muscle tiles → 873-exercise library), per-muscle boxes, sets × reps, saved in localStorage fit:extras.
- 2026-11-30 · 5 new Pitārā tools: /tools/focus/ (Pomodoro, tools:focus), /tools/habits/ (heatmap + streaks, tools:habits), /tools/attendance/ (can-miss / must-attend, tools:attendance), /tools/water/ (water + sleep, tools:water), /tools/bmi/ (BMI w/ South-Asian cut-offs, BMR, calories, protein, tools:bmi). Marked live in the hub (live tools listed first); Insights tool labels added.
- 2026-11-30 · Gym tool: 🎯 My goal tab (sex/age/height/weight/waist/neck → BMI with WHO + South-Asian cut-offs, body fat (US Navy or estimate), BMR/TDEE, calories + macros, target weight + timeline, split by days/experience/goal → 'Use this workout plan'; weekly weight check-in; tools:gym-profile). Muscle picker tiles = real exercise photos. Week + Today grouped into one box per muscle with per-muscle progress.
- 2026-11-30 · Pitārā hub rebuilt (tools/index.astro): featured Gym Plan Builder + 'Who are you?' picker (Student / Working / Homemaker / Healthcare / Fitness / Everyone, remembered in tools:persona, ?for=student) → live tools + 'Coming soon · I want this' (opens Help as an Idea).
- 2026-11-30 · NEW tool /tools/gym/ — Gym Plan Builder: 17 muscle groups, 873 exercises (public/data/exercises.json built from free-exercise-db, Unlicense; photos via jsDelivr CDN, start/end frames loop), 6 templates, sets × reps, ✅ Today checklist + streak, PDF. localStorage tools:gym; events tool-gym-plan/-tick/-pdf.
- 2026-11-30 · Supabase connected (project 'ascent'): help.sql + live.sql run; public URL + publishable key in src/lib/help.ts → Help messages and live visits are LIVE. Owner inbox key + phone alerts still to set.
- 2026-11-30 · LIVE visits (supabase/live.sql + scripts/live-track.ts + scripts/live-card.ts): every visit counts (new visit after 30 min away), page views + people, 'X sec ago' feed and online-now in Insights → Live; header badge uses live visits today when set up (GoatCounter fallback). Owner devices skipped (skipgc). Needs Supabase setup.
- 2026-11-30 · HELP system: ☰ menu + footer → Help drawer (searchable FAQ, message form Bug/Help/Idea/Connect, optional page+device details, draft autosave, honeypot) → Supabase (supabase/help.sql: RLS, SECURITY DEFINER rpc only, hashed secrets, ntfy + CallMeBot WhatsApp alerts via pg_net). Visitors read replies in Help → My messages (tools:help-threads). Owner: Insights → Inbox (scripts/inbox.ts; key in localStorage ascent:help-key) + red ✉ badge and hover card on the Insights icon. Not live until src/lib/help.ts SB_URL/SB_KEY are filled (see HELP SETUP below).
- 2026-11-30 · Rahasya/vault lock: 5 wrong tries → 30s pause; 10 → SEALED for 24 h on that device (wax-seal + chains 3D card, no passcode box; fit-app.ts sealedCard).
- 2026-11-30 · Insights fix: GoatCounter counter returns 0 for ranges ending today → count() now sends end=today+2 (past ranges end+1); hourly buckets read in site time zone (IST), not UTC; counting starts 29 Nov (SINCE); cards say 'visitors'.
- 2026-11-30 · Renamed: free tools → Pitārā (पिटारा; nav label, hub/page titles, back links, Home strip, footer, Insights) and the calendar/reminders panel → Panchāng (पंचांग; header icon label, panel title, Settings section). URLs unchanged (/tools/).
- 2026-11-30 · Rahasya header icon → real 3D book (front/back/spine/page-edge/top/bottom from public/images/bucket/book3d/), flips out on hover, hold-drag 360° with momentum; menu.ts spin3d() now drives both Yantra and the book.
- 2026-11-30 App icon cache-bust: manifest link + every icon URL now ?v=3 (and manifest id '/'), so installed apps / Chrome re-fetch the new emblem icons (the files were already new; Aryan's installed Mac app still showed the old 'A' from install time). If an installed app still shows the old icon: uninstall it and install again. sw.js → v19.
- 2026-11-30 Heatmap tooltip swatch renamed .sw → .ht-sw: the global .sw (Settings toggle switch) drew its black knob inside the tooltip. (Gotcha again: never use .sw for anything new.)
- 2026-11-30 (a) HEATMAP dots: the browser title tooltip (≈1 s delay, unstyled) replaced by one shared instant bubble (.heat-tip on <body>, Heatmap.astro inline script): date bold + status in the dot's own colour + swatch; hovered dot scales + outline; tap on phones. Cells carry data-d/data-t/data-l. (b) Yantra: the overlaid 'यन्त्र' text was removed (looked fake); instead yantra-glow.webp itself was re-lit — only the engraved यन्त्र letters (box 160–262 × 36–82 px, r≥222) are brightened + a soft screen-blended bloom. sw.js → v18.
- 2026-11-30 Yantra open disc: a bigger glowing 'यन्त्र' (.yt-hi, 25px Devanagari, gold text-shadow glow + dark halo, slow pulse) now sits on the front face over the small engraved one — turns with the disc, shows only when open.
- 2026-11-30 BASECAMP RENAMED → SĀDHANA (साधना = daily disciplined practice) everywhere people see it: nav label (site.ts), page title + kicker 'Sādhana · साधना', ☰ menu, G-G shortcut, Insights label, Settings music line, redirect pages, project changelog. URL stays /basecamp/ (all old links + #today etc. work). Old journal entries keep the old word (history). Name set so far: Ascent · Rahasya · Yantra · Sādhana. sw.js → v17.
- 2026-11-30 Yantra back face = public/brand/yantra/yantra-back.webp, made with sharp (Gemini's free daily image limit was hit): the front's outer gear rim mirrored + a lathe-turned copper plate with rivets + the Ascent emblem struck in gold. Swap in a real Gemini back image later if Aryan makes one (same file name). sw.js → v16.
- 2026-11-30 Yantra open size reduced: hover = translateY(96px) scale(.66) (~100px disc, was 150px and covered page headings); removed the title tooltip. Back face still CSS copper — Aryan is making a back-side image in Gemini (→ public/brand/yantra/yantra-back.webp, then use it on .yt-face.back).
- 2026-11-30 YANTRA = REAL 3D DISC, now next to the Rahasya book (removed from the nav text loop; ☰ keeps the Yantra link on phones). Front face (plain ⇄ glow image), copper back (CSS lathe rings), rim of 40 slices (.yt-e) wrapped in public/brand/yantra/yantra-edge.webp (cut from Aryan's side-view image). No CSS filter on the 3D chain (it flattens preserve-3d) — glow = box-shadow, shadow = .yt-shadow. Hover opens it with a 3D coin-flip (ytopen) + mouse tilt; HOLD (180 ms) or press-and-move → drag to spin 360° any way (--ax/--ay), release → momentum, a drag never navigates (click is cancelled), plain click opens /journal/, leaving eases back to the front. Code: src/scripts/menu.ts (Yantra block) + Base.astro CSS 'YANTRA — a real 3D disc'. sw.js → v15.
- 2026-11-30 Yantra icon: no text on hover any more (Aryan's ask) — removed the name label under the disc and the rotating SVG text ring; disc + 2 turning rings + glow + sparks only.
- 2026-11-30 YANTRA 3D HEADER ICON (desktop; phone keeps Yantra in ☰). Images from Aryan's Gemini set → public/brand/yantra/yantra.webp (plain) + yantra-glow.webp (lit), 420px, black background keyed out (ellipse + luminance), Gemini mark removed; -96 versions spare. Base.astro renders the /journal/ nav item as a.toggle.yantrabtn: .yt is drawn at 150px and scaled to .2 at rest (crisp on hover). Hover: spins open (ytopen), drops below the header, tilts with the mouse (--rx/--ry set in menu.ts), crossfades to the glow image + flicker, two rings + a rotating SVG text ring 'यन्त्र · YANTRA · THE TOOLS', rising sparks, name label. The open disc keeps the hover (pointer-events on hover + an invisible ::after bridge). Reduced motion / calm = no animation. sw.js → v14. Still to come: Basecamp (new Indian-roots name being chosen), Tools·FREE letters, red-white calendar icon.
- 2026-11-30 ROUTINE → DAILY TRACKER for visitors (/tools/routine/): tabs ✅ My day (default) and 📝 Plan routine (?t=Template opens Plan). My day: any date via ‹ › / Today / date picker / week strip / month grid; tick blocks (future days view-only), '✏ Edit this day' = override for that date only (localStorage tools:routine-days {date: {done:[s|t keys], blocks?}}), '↺ Back to my routine', 'Use as my routine for every day'; % per day, 🔥 streak (days ≥70%, days without a routine skipped), month heat-map, Backup/Restore JSON (app:'ascent-routine'). blocksFor() always returns a CLONE (editing a day must not touch the routine). Event tool-routine-tick (once per visit) → Insights + 'used N×'. Plan block rows: name now on its own full-width line (was cut off). sw.js → v13.
- 2026-11-30 Standup tool removed (page + Yantra card). 'Clean it' renamed '✦ Humanize' everywhere (Post Studio, Post Checker, Home strip; event id tool-post-clean kept). Header CALENDAR ICON (#cal-open, shows today's month + date, set by an inline script before paint) opens the new REMINDERS PANEL #cal (same drawer style as Settings): 3 clear steps (Pick · Add · Open it), owner's goal reminders or visitors' editable example reminders, help for Android/iPhone/laptop import. The reminder sections moved out of Settings (Settings → Reminders → Open). settings.ts scopes reminder code to `cal`.
- 2026-11-30 Header: music button hidden everywhere (kept in the DOM — Basecamp's engine reads #gym-sound; on/off + volume = Settings → Sound, renamed 'Music & sounds'). ☰ menu now on EVERY screen: desktop shows Home + About (removed from the desktop nav), phone shows all pages + owner's Rahasya/Insights; no theme/music buttons in it. Menu links for Yantra/Tools/Basecamp carry .mn-ph (phone only). sw.js → v12. NEXT: Aryan is making 3D live icons in Gemini for Yantra, Basecamp and the Tools/FREE label (like the Rahasya book) → swap into the header when the images arrive.
- 2026-11-30 Theme: DEFAULT IS DARK for every new visitor (nothing saved = dark; 'system' is now saved explicitly when Auto is picked). Light/dark only in Settings → Appearance — the header ☀/🌙 button and the phone-menu theme button are gone. sw.js → v11.
- 2026-11-30 OWNER vs VISITOR + analytics v2. Owner device = localStorage fit:vault / fit:plain / ascent:owner → an inline script in Base <head> sets skipgc=t (GoatCounter's own skip flag: Aryan's visits are never counted) and html.is-owner before paint. track.ts SINCE='2026-11-30' (earlier counts were his testing). Insights: 👤 people (public counter, unique) vs 📄 page visits (API, one person × 3 pages = 3) clearly labelled; device ids mapped to names (phone/largephone/tablet/desktop/desktophd); 'Last visit ~X h ago' + busiest hour from stats/total hourly (UTC → local). PHONE HEADER (≤560px): only Tools(FREE) · search · settings · ☰; ☰ opens #mnav (src/scripts/menu.ts): Dark/Light + Music (they click the hidden header buttons), owner-only Rahasya + Insights (with today's count; dot on ☰), and Home · Yantra · Tools · Basecamp · About. SETTINGS for visitors: owner-only sections carry data-owner-sec (My targets, Reminders, Units, Privacy, Backup, Security & data) and are hidden; visitors get a privacy note + 'Daily reminders' (data-visitor-sec: editable example reminders in localStorage tools:reminders → my-reminders.ics) and fit-app never loads for them. sw.js → v10.
- 2026-11-29 FREE TOOLS made visible (A+B+C): (A) nav item "Tools" with a glowing copper FREE pill (site.ts nav has optional badge; on phones ≤560px the pill becomes a glowing dot). (B) Home hero primary button = `.btn.hot` (global.css: copper 3D edge, glow, shine sweep, spinning ✦; reduced-motion safe) → /tools/. (C) src/components/TryTools.astro right under the hero (#try): mini Post Checker (live Human Score while typing; Clean it → full checker with the text, localStorage tools:post-checker) + Routine Builder template links (/tools/routine/?t=Student | Student + Gym | Exam week — routine.astro reads ?t=), "used N×" counts loaded when the strip scrolls into view. .try has 80px bottom padding because #consistency overlaps by -56px. Phone header space: visitors' phones hide the private book icon; the owner's phone (html.is-owner) hides About. sw.js → v9.
- 2026-11-29 Insights icon now shows straight away on Aryan's devices: owner = localStorage has fit:vault / fit:plain (the passcode vault already set up there) or ascent:owner — no unlock needed to SEE it; /insights/ still asks the passcode.
- 2026-11-29 Insights moved out of Yantra (card removed) → OWNER-ONLY header icon (bar chart, copper) with a badge = visitors today (public counter, cached 5 min in sessionStorage ins:today). Owner device = localStorage ascent:owner, set by fit-app the first time the passcode vault opens there; visitors never see it, /insights/ stays locked. src/scripts/owner-ins.ts. Shortcut I → Insights (owner devices only; listed in the ? sheet). Phones ≤480px: on owner devices the search icon hides to make room (html.is-owner). sw.js → v8.
- 2026-11-29 Insights: API token works (needed the JSON headers). Deep-stats lists styled (scoped CSS didn't reach JS-made lists → .ins :global(...)); /insights hidden from the Pages list.
- 2026-11-29 Insights fix 2: GoatCounter counter `end` date is EXCLUSIVE (start=d&end=d → 0) — count() now sends end+1 day (fixes today + 30-day chart). API calls now send Content-Type/Accept: application/json (without it GoatCounter answers with an HTML error page). A failing token now shows the exact reason (endpoint → status + message) on the page.
- 2026-11-29 Insights fix: GoatCounter allows ~4 requests/second (429 = too many, not a bad token). track.ts gcFetch() queues every request 280 ms apart + retries on 429 (X-Rate-Limit-Reset). With a token, Insights now uses the API (stats/total for totals + 30-day chart, stats/hits for pages + tools, toprefs/sizes/systems/locations) ≈7 calls; without a token it falls back to the queued public counter. count() now always sends start=2026-11-01 (no start date → GoatCounter returns 0) and treats 404 as zero.
- 2026-11-29 VISITOR ANALYTICS + FREE TOOLS. GoatCounter (free, no cookies, no personal data; account code `aryanjain`, "Allow adding visitor counts" ON) loads in Base.astro, production only. src/lib/track.ts: track(event) sends an anonymous event; count(path) reads the public counter JSON (404 + zeros = no data yet). /insights/ (noindex, locked by the passcode vault like Rahasya, card in Yantra): visitors today/7d/30d, all-time views, 30-day chart, pages, tools used; referrers/devices/places need a GoatCounter API token saved ENCRYPTED in the vault (key insights:token). Public /tools/ hub ("used N×" from event counts; linked from Home hero + footer): /tools/routine/ (Routine Builder: templates, blocks with category colours, canvas preview → PDF via src/lib/pdf.ts (tiny JPEG-in-A4 writer) / PNG / .ics weekly RRULE; saved in localStorage tools:routine) and /tools/post-checker/ (public Human Score + Clean it, localStorage tools:post-checker). Events: tool-routine-pdf/ics/png, tool-post-check (once per visit, ≥20 words), tool-post-clean. Visitor data never leaves their browser and uses `tools:` keys so it never mixes with Aryan's. sw.js → v7. Next tools (not built): exam planner, DSA planner, habit sheet, gym plan PDF.
- 2026-11-29 Rahasya: real photo book (Gemini front/inside/spine/edge), closed book is a 3D solid you can tilt + drag-rotate; header icon = the real book popping out of its ring on hover.
- 2026-11-29 PROMPT STUDIO (/journal/prompts/, card in Yantra): an idea (typed, Hinglish OK) or a suggested one → best visual format (carousel · screen recording · before/after · infographic · quote card · image+text · text+image, keyword rules in guess()) → numbered steps, each with a ready prompt + the free tool to paste it into: Claude (words; mentions the li-post / li-carousel skill), Gemini (visuals in the ASCENT style; never asks it to draw text — text goes in via Canva), Canva (assemble → PDF), Mac Cmd+Shift+5 (video). Every Claude prompt carries Aryan's voice, rules (no invented numbers, no em dashes / AI words, 3 hashtags, no health/private data) and REAL facts from the build (LeetCode via getLeetCode/getRecentSolved, journal streak, GitHub commits via new src/lib/github.ts — free public API). "Give me ideas" = this week's ideas (commits, LeetCode patterns, TIL, Vedantu AI, a mistake — never quoting the journal's Hard line, which can hold health notes) + a 10-idea evergreen bank. Save (localStorage prompt:saved), "Send outline to Post Studio" (post:incoming → /post/ loads it once). Aryan's voice file written at ~/.claude/linkedin/voice.md (beliefs 2–3 still to fill).
- 2026-11-29 Site-wide text selection is now warm copper (global.css ::selection; light theme lighter copper + dark text) instead of the old pink. Rahasya / Notebook keep their own gold/sepia.
- 2026-11-29 YANTRA (यन्त्र) — the Journal section is now a TOOLS HUB (nav label "Yantra", URL still /journal/, every old link works). /journal/ = pulse line (streak · LeetCode · entries → links to Home dashboard) + big "Log today's climb" card (/log/, renamed from "Write today's entry") + tool cards (copper glass, cursor glow + tilt) + the full entry archive. Home: the Consistency dashboard moved right under the hero (#consistency). New tools: /journal/review/ (Weekly Review: week picker, 6 stats, wins/hard/learned/problems, per-goal hit rate, auto "focus for next week", copy as text), /journal/dsa/ (DSA Revision: recent LeetCode solves from the public API at build — src/lib/leetcode.ts getRecentSolved() with difficulty + topics — spaced repetition 1·3·7·14·30·60 days, Got it / Struggled, manual add, old solves spread 5/day; progress in localStorage dsa:bank, in Full backup), /journal/standup/ (yesterday · today · blockers from the latest entry + today's timed goals, WhatsApp/Plain, copy or wa.me link). Post Studio (/post/, renamed from Weekly Post) got a 21-hook picker (src/data/hooks.json, MIT). Shared: src/lib/entries.ts (entries → plain data), src/lib/goalsdata.ts (read-only goals per day), global .ytool/.ycard styles. sw.js → v6. Next ideas (approved list, not built yet): Shipped Log, Resume Bullets, Internship Tracker, Monthly Report Card, Post Tracker, AI Flashcards, Idea Vault, Profile Checklist, Focus Timer.
- 2026-11-29 LinkedIn HUMAN SCORE on /post/: src/lib/humanize.ts = JS port of li-human (humanize.py + detect.py) from github.com/Jakeschincariol/linkedin-agent-skill (MIT, credited on the page); word list in src/data/slop.json (regexes converted for JS). Panel under the draft: 0–100 score + verdict + 5 checks (burstiness, specificity, slop, fingerprint, voice) + flagged sentence shapes; '✦ Clean it' strips em dashes, curly quotes, invisible chars and stock words and shows what changed + score before→after. Draft templates now use straight quotes, no em dashes, 'I log every day here', 3 hashtags. Aryan also has the 11 li-* skills installed in ~/.claude/skills (voice template at ~/.claude/linkedin/voice.md — still to fill).
- 2026-11-29 PHONE BUG SWEEP (375px, every page + Basecamp tabs + Rahasya stage/contents/search/editor + Notebook open/search + goals editor + Settings): an automated tap test (elementFromPoint at each control's centre) found 1 real blocker — Rahasya ← → arrows covered by the bottom bar (same grid cell; same bug the Notebook had) → fixed. Also: closed 3D Notebook had touch-action:none so the page couldn't scroll over it → now pan-y (vertical swipe scrolls, sideways swipe turns it, long-press then any direction); tap targets ≥ ~40px on touch screens (header links, Index suggestions, Settings kg/lb·12h/24h·Mon/Sun, link buttons, date/time inputs, lock-card link); no tap flash / double-tap delay on controls (global.css @media (pointer: coarse)).
- 2026-11-29 Goal tags: 12 categories (Study, Work, Fitness, Nutrition, Health, Skincare, Mind, Spiritual, Sleep, Social, Home, Other), each with its own quiet colour. Smart tag: guessCat() reads the name (English + Hinglish, e.g. B-complex → Nutrition, 108 Jain → Spiritual); a NEW goal's tag follows what you type until you pick one yourself; editor button '✦ Auto-tag my list' fixes every tag at once (draft only, until Save). Public default goals re-tagged in profile.ts.
- 2026-11-29 SITE VOLUME: src/lib/volume.ts (pref:volume 0–100, default 60 = the old loudness; pref:volume:last; 'ascent:volume' event; storage sync across tabs) + src/scripts/volume-ui.ts. Header sound button: hover (desktop) / long-press (phone) / ↑↓ (keyboard) opens a copper glass popover with a vertical slider; the button rim fills to the level; 0% = muted, turning sound on from 0 returns to the last level. Same slider in Settings → Sound & motion (backed up via pref:*). Wired into Basecamp music (master gain, inline siteVol()), notebook page-flip (volumeFactor) and every Rahasya cove sound (one bound GainNode). A site can't read/block the laptop's volume keys — they still change overall loudness, but never the saved %.
- 2026-11-29 Goals (Today tab): lists are now PER DAY. goals:lists = [{from, daily, weekly}] (list in force from that day on), goals:only:<day> = a one-day list, goals:config = copy of the newest list (Settings reminders). Editor saves "this day and after" (default for today) or "only this day" (default for past days); earlier days never change. Editor also has a "+" between every goal, drag-to-reorder (grip; long-press on phones; ↑↓ keys on the grip), and the Today view is ONE numbered list in that order (no category groups): number · name · time · category tag · tick box last, laid out as a table with a # / HABIT / TIME / TAG / DONE header and fixed columns (time and tag pills line up; '—' when no time). Phone: time + tag under the name. NOTE: the list from before the first per-day save was never stored, so days before 29 Nov show the list as it was at that first save.
- 2026-11-29 Wordmark flipped: big ASCENT (brand) on top, small ARYAN JAIN underneath (both Cinzel). Hover magic unchanged.
- 2026-11-29 Share preview: og image renamed to /brand/share-2026.png (+ og:image size/alt, twitter:image) and icon links got ?v=2 — WhatsApp kept showing the old cached brand. Rename again on any future change.
- 2026-11-29 Wordmark magic: a slow ray of old-gold light passes over ARYAN JAIN every ~9 s; on hover each letter kindles in turn (blur→glow), golden dust drifts up, ASCENT spreads and glows, and a thread of light opens under it with the emblem's apex star. Calm / reduced motion = still.
- 2026-11-29 NEW BRAND: copper "rising peaks" emblem (Aryan's Gemini art, masters in brand-src/, ✦ marks removed). Header = live 3D emblem (metal layer + breathing light aura + twinkling apex star + rising sparks, tilts toward the mouse) + Cinzel gold wordmark ARYAN JAIN / ASCENT. favicon (flat version), app icons, maskable, OG image all rebuilt by `node tools/brand-icons.mjs`. sw.js → v5. Notebook inside cover now shows the new emblem too (Notebook.astro mark() = /brand/emblem.webp).
- 2026-11-29 Rahasya: bottom buttons (Back / Lock) were covered by the site footer on a scrolled page (both <main> and <footer> are z-index 1) — html.bq-open now lifts <main> to z-index 400.
- 2026-11-29 Notebook closed = real 3D Altitude journal (tilt + drag, stays closed); cove photos now show the real Rahasya book; old-gold text selection in both books.
- 2026-11-29 Gemini ✦ corner mark removed from every Gemini photo on the site: Rahasya cover (front/inside/back/icon), all 6 cove photos, journal-scene (+600). Method: reverse its 30% white overlay (real pixels come back). sw.js → v4 so phones fetch the clean files.
- 2026-11-29 Notebook (phone): prev/next arrows were covered by the bottom bar (same grid cell) so taps never reached them — arrows now sit above it (z-index) and the bar passes taps through.
- 2026-11-29 Rahasya cover: dark grimy magical burgundy, visible page-block thickness when closed, red wax seal on a leather strap, tarnished raised 3D gold lettering.
- 2026-11-29 Gym orb = Aryan's chosen B&W physique photo split into 2 layers (gym-bg / gym-fg via Apple Vision cut-out) for real parallax depth + rim light on hover. NOTE: photo source/licence unknown (he supplied it) — swap for a licensed one if ever asked.
- 2026-11-29 Header: Home is back; one site-wide sound button on every page.
- 2026-11-29 Basecamp: modern biometric-vault lock (glass, scan ring, AES badge); Today habits hidden until unlocked; BMI orb = Gemini hologram with live scan/heart-pulse + 3D pointer tilt on all orbs.
- 2026-11-29 Basecamp lock = real antique padlock on a cast-brass plate (fit.css, .panel.fit only); Gym day chips no longer clip, live hover glow + today badge.
- 2026-11-29 Notebook cover matches the real photo (olive suede, tan spine), opens from the photo, slate backdrop.
- 2026-11-29 Notebook redesigned as a real explorer's field journal (photo cover, leather, graph paper, stitched spine).
- 2026-11-29 Basecamp GYM tab: Mon–Sat V-shape plan with form photos; music button moved to the header.
- 2026-11-28 Projects section (/projects/): document folders — Ascent (SRS, design, stack, security, tests, roadmap) + Parkinson's Disease Detection (overview + planned docs); Home card now live.
- 2026-11-28 Cleanup: Gym → Basecamp, Goals merged into Today, header = Journal · Basecamp · About, Body → BMI, real padlock photos on the bucket lock.
- 2026-11-28 Bucket book: encrypted vintage memory photo + written/fulfilled date ledger on every wish.
- 2026-11-28 Bucket cove: antique padlock, book-opens-in-photo unlock, stronger water/sun/caustic effects, D debug key.
- 2026-11-28 Bucket cove: photoreal Gemini scene + WebGL cinemagraph (flowing water, sunbeam, dust, gold glints).
- 2026-11-28 Bucket book: real leather cover + real aged-paper pages (Pexels textures), "Ascent · Vol. II".
- 2026-11-28 Private bucket list book "Rahasya" (/bucket/): treasure-cove scene, vault lock, wishes, wax seals, search.
- 2026-11-28 Gym Notebook → real spiral notebook "Altitude": green cover, ruled pages, page flip, index, search.
- 2026-11-28 Header logo: photo badge → animated Circle Summit mark (draw-on-load once per visit, hover re-climb).
- 2026-11-28 New brand mark "Circle Summit": favicon, app icons (incl. maskable), share preview image (og.png).
- 2026-11-28 Settings v2: My targets, calendar reminders (.ics), privacy screen + auto-lock timer, full backup/restore + reminder dot, install app + offline (service worker), calm mode + text size, units (kg/lb, km/mi, 12/24h, week start), keyboard shortcuts.
- 2026-11-28 Settings gear: 3D glass button; hover/open = orange fill + orange ring + glow.
- 2026-11-28 Settings gear moved to the right corner; Security & data usable from any page (unlock inside Settings).
- 2026-11-28 Settings drawer (gear icon): theme, music, motion, glow, typing, Gym backups + security; phone header fixed.
- 2026-11-28 Gym Body: "Add a scan" styled as an orange call-to-action card.
- 2026-11-28 Gym orbs re-themed "ancient + modern tech" (stone gate, astrolabe, lotus, crag, doorway); music toggle is now a note icon.
- 2026-11-28 Gym music: quiet background level per track (measured loudness) + limiter.
- 2026-11-28 Gym orbs redesigned (3D loops + glass + glyphs, always live, hover boost) + per-tab music with crossfade.
- 2026-11-28 Gym tabs → round live 3D video icons (Steps, Today, Plan, Diet, Body, Notebook).
- 2026-11-28 Daily Log GitHub box + reflection stay live all day (5-min refresh, on tab return) until edited.
- 2026-11-28 Gym app tabs (Today…Notebook) use a compact hero + compact lock card so they fit one screen; 6 tabs fit on phones.
- 2026-11-28 Daily Log: auto-drafted win/hard/tomorrow (live until edited), own-words field, saved time, unpublished-draft reminder.
- 2026-11-28 Daily Log: GitHub box auto-fills from that date's public commits (+ ⟳ Fetch button).
- 2026-11-28 Gym Notebook tab: 12 sourced chapters with 11 charts/diagrams (from the 100-day video + research).
- 2026-11-28 Smart typing site-wide: suggestions, autocorrect + undo, spelling chip, learns my words.
- 2026-11-28 Diet: food suggestions while typing, +45 foods (shakes, fruits, sweets, snacks), private "New food"; fingerprint retry for Android.
- 2026-11-28 Gym lock: escalating lockout (survives refresh) + wrong-attempt log & alert after unlock.
- 2026-11-28 Gym Diet tab date-based: week strip with dates, past-day ticks, per-date plan snapshots, History.
- 2026-11-28 Owner-only lock gate (public/owner.json) + "Publish owner key" shortcut; clearer fingerprint errors.
- 2026-11-28 Diet: 12-hour times, meal checklist + diet streak, "Ate something else?" (src/data/foods.ts),
  live calorie calculator linked to logged workout.
- 2026-11-28 Gym lock: recovery key, fingerprint/Touch ID unlock, lock on/off, show/hide passcode eye.
- 2026-11-28 Gym lock: passcode-encrypted private tabs; morning weigh-in card + maintenance calibration.
- 2026-11-28 Gym adaptive fitness system: Today · Plan · Diet · Body (src/lib/fit.ts, fit-app.ts, meals.ts).
- 2026-11-28 Gym page + Steps tab; "Steps today" in Daily Log (frontmatter `steps:`).
- 2026-11-27/28 Site launch: Home, Journal + Daily Log, weekly LinkedIn post, Goals, Index, About, PWA icon.

## FIRST THING TO DO
Read README.md and this file, run `git pull`, `npm install`, `npm run build`. Then greet me in Hinglish,
summarise in 5 bullets what you understood, remind me of open to-do #1, and ask what we're doing today.
````

---

## Quick manual (if no AI is available)
- **Write today's entry:** site → Journal → "✎ Write today's entry" → fill → Publish to GitHub → Commit.
- **Small text change:** GitHub → open the file (e.g. `src/data/profile.ts`) → ✏️ → edit → Commit. Live in ~1 min.
- **New laptop:** install Node 24 + Git → `git clone https://github.com/aryanjainsoni/aryanjainsoni.github.io` → `npm install` → `npm run dev`.
- **Back up goals ticks:** Goals page → Export history (keep the .json file somewhere safe).
- **Back up gym data:** Gym → Body → Security area → Export backup (weekly). Unencrypted file — keep it private, never in the repo.
- **Forgot gym passcode:** lock screen → Use recovery key → set a new passcode.


## HELP SETUP (one time — no secrets in this file)
1. supabase.com → free account → New project. SQL Editor → paste all of supabase/help.sql → Run.
2. Project Settings → API: copy Project URL + publishable/anon key → put them in src/lib/help.ts (SB_URL, SB_KEY). Both are public by design.
3. Alerts (SQL Editor): `select help_set_alerts('<ntfy topic>', '<+91 WhatsApp number>', '<CallMeBot apikey>');` — ntfy: install the ntfy app, subscribe to the same random topic name. CallMeBot: send "I allow callmebot to send me messages" to their WhatsApp number to get the apikey.
4. Live visits: SQL Editor → paste all of supabase/live.sql → Run (after help.sql).
4b. Live LeetCode: SQL Editor → paste all of supabase/leetcode.sql → Run.
5. Owner inbox key: Insights → Inbox → Create inbox key → run the shown `select help_set_owner('…');` line in SQL Editor. Paste the same key on the phone's Insights.
