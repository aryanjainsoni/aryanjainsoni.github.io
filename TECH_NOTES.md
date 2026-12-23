# Ascent — Tech Notes (sahi naam + kaise bana)

Aryan ki apni padhai ke liye. Jab bhi main (Aryan) kisi cheez ko apne shabdon mein bolu, uska **sahi naam** yahan judta rahega.
Interview prep: har feature ka naam, matlab, aur Ascent mein kahan hai.

---

## 1. Maine kya bola → asli naam kya hai

| Maine bola | Sahi naam | Matlab (ek line) | Ascent mein kahan |
|---|---|---|---|
| "move karti hui beat" | **ECG pulse animation** / **glowing trail** (tech: **SVG stroke animation**) | SVG line ka chhota chamakta tukda `stroke-dashoffset` badal kar daudta hai | Home → Chapters timeline |
| "real time heart beat jesa style" | **Heart-monitor (ECG) motif** | Design ka theme jo ECG monitor jaisa dikhe | Chapters panel |
| "popup type feel" | **Pop-in / entrance animation** | Element aate waqt halka scale + fade | Timeline buttons |
| "clickable button" | **CTA button** (Call To Action), gol wale = **pill buttons** | Wo button jo user se kaam karwaye | Timeline, Hero |
| "button fike lag rahe" | **Low visual weight / low contrast** | Button aankh ko kheench nahi raha | Fix: gradient fill, glow |
| "aankhen ruk jaye, highlight ho" | **Focal point / visual hierarchy** | Page par kya pehle dikhe, uski tartib | Chapters panel glow |
| "patli timeline patti" | **Timeline strip** (phone par **horizontal scroller**) | Ek line mein saal ke points | Home |
| "apne aap aage badhta hai" | **Autoplay** (carousel-style auto-advance) | Har 2.6s agla point khud chunta hai | Timeline |
| "clickable ho, andar details dikhe" | **Tabs + tab panel** / **expandable detail panel** | Dot = tab, neeche wala hissa = panel | Timeline dots |
| "redirect ho jaye" | **Link / navigation** (redirect alag cheez hai) | Redirect = server ya page khud dusre URL par bheje; button click = link | Art → Chitrashala |
| "school ki location dikhe" | **Embedded map** (iframe embed) | Google Maps ko page ke andar dikhana | Golden Era, St. Joseph |
| "map tab hi khule jab dabao" | **Lazy loading / on-demand loading** | Bhaari cheez tab load ho jab zarurat ho | "Show on map" |
| "Google se photos daal do" | **Copyright / image licensing** | Har photo ka maalik hota hai; bina permission public site par nahi | Isliye apni photos |
| "english likha hai, icon bana do" | **Icon buttons** (+ **tooltip**, **aria-label**) | Sirf icon; naam tooltip aur screen reader ke liye | Chitrashala HUD |
| "museum ke upar wale buttons" | **HUD** (Heads-Up Display) | 3D scene ke upar tairte controls | Chitrashala |
| "exit wala icon" | **Exit / back action** | Bahar nikalne ka button | Chitrashala |
| "phone wala gol joystick" | **Virtual joystick** (touch control) | Ungli se chalne ka control | Chitrashala phone |
| "3D museum" | **WebGL 3D scene** (library: **Three.js**) | Browser mein GPU se 3D | /chitrashala/ |
| "ye page ki zarurat nahi" (Work / Story) | **Section** (page nahi) | Page = alag URL; section = page ka hissa | Home |
| "Home cards ki photos" | **Cover images / thumbnails** | Card ke upar ki tasveer | Home topic cards |
| "photo cut ho rahi hai" | **Cropping** (`object-fit: cover` vs `contain`) | cover = bhar do (kat-ti hai), contain = poori dikhao | `fit` in site.ts |
| "theme chuni hai" (Jharokha / modern) | **Art direction / visual style** | Saari tasveeron ka ek jaisa look | Covers |
| "photo se star hatao" | **Watermark removal / inpainting** (patching) | Nishaan hata kar aas-paas se bharna | Gemini covers |
| "phone ka UI UX" | **Responsive design** + **mobile UX** | Har screen size par sahi layout | Poori site |
| "lambe pages chhote karo" | **Progressive disclosure** ("See all" pattern) | Pehle thoda dikhao, baaki click par | SeeAll button |
| "sections band-khul ho" | **Accordion / collapsible sections** | Heading dabao to khule | Log page (phone) |
| "Filters wala button" | **Filter toggle / filter drawer** | Filters chhupe rahe, button se khule | Explore |
| "green/red arrows graph mein" | **Trend indicators / delta badges** | Pichhli value se upar ya neeche | Body charts |
| "scan / report padh le" | **OCR** (Optical Character Recognition, **Tesseract.js**) | Photo se text nikalna | Body report upload |
| "live karo" / "push karo" | **Deploy** (git push → **CI/CD** → **GitHub Pages**) | Code ko live site par bhejna | GitHub Actions |
| "GitHub wala green graph" | **Contribution graph / heatmap** | Roz kitna kaam hua, rangon se | Consistency |
| "split plan" | **Multi-tenant app** vs **personal portfolio** | Ek app jisme bahut users ho, alag se | Plan PDF |
| "Rahasya band rahe" | **Client-side encryption** (lock / vault) | Data browser mein hi taale mein | Bucket list, gym |
| "timeline mein save karte jana" | **Data-driven content** | Content ek data file mein, page usse banta hai | `src/data/profile.ts` |
| "colour theam change kar" | **Theme / color palette (design tokens, CSS variables)** | Site ke saare rang ek jagah variables mein; unhe badlo to poori site ka look badal jaata hai | global.css (Sunset Editorial theme) |
| "site react kare jese jese curser move karu" | **Cursor-follow / magnetic hover effect (micro-interaction)** | Mouse ki position ke hisaab se cheezein halka khiskti ya chamakti hain | Home (Magnet.tsx) |
| "har section thoda eye cathy ho, live effects" | **Motion design / scroll-triggered animations** | Scroll karne par sections animate hokar aate hain | ScrollReveal, SplitText |
| "sections ka frontend ek acha image, text kam" | **Card UI with cover image** | Har section ek card: upar badi image, neeche chhota text | Home topic cards (TopicCard.astro) |
| "insta n all likha hai, logo main convert karde" | **Social icons (brand SVG icons)** | Text link ki jagah brand ka chhota SVG logo | Socials.astro |
| "hover pe logo ka real colour aaye" | **Brand colors + hover state (CSS :hover)** | Normal mein grey, mouse le jaane par asli brand rang | Socials.astro |
| "photo pe click kare to puri photo dikhe" | **Lightbox** | Chhoti image dabao to poori screen par badi khule, peeche dark overlay | Hero photo, Chitrashala |
| "github.io url ka name change" | **Custom domain (DNS)** | Apna naam wala address khareed kar DNS se site se jodna | GitHub Pages settings |
| "phone main site ka shortcut, app jesa" | **PWA install / Add to Home Screen** | Website ko app ki tarah install karna (manifest + service worker) | manifest.webmanifest, pwa.ts |
| "icon main meri photo, aaj ka logo" | **App icon / favicon (maskable icon)** | Browser tab aur home screen par dikhne wala chhota logo | public/favicon.svg, public/icons |
| "icon ka name kaha se edit karu" | **Web app manifest (name / short_name)** | Install hui app ka naam manifest se aata hai | manifest.webmanifest |
| "text ring ke center main nahi hai" | **Alignment / optical centering** | Maths ka center hamesha aankh ko center nahi lagta, thoda adjust karna padta hai | Brand logo |
| "sorting ka option date, month, year" | **Sort and filter** | List ko date se aage-peeche lagana ya sirf ek saal dikhana | Explore / Journal |
| "27 date wala data kaha store ho raha hai" | **localStorage (browser storage)** | Data browser ke andar hi save hota hai, server par nahi | prefs.ts, Goals |
| "date month year wise data store ho" | **Timestamp / ISO date key (YYYY-MM-DD)** | Har entry ke saath poori date, taaki baad mein date se dhoond sako | Goals data |
| "customize form jisme khud Q puchle" | **Dynamic form (data-driven form)** | Form ke sawaal code mein fixed nahi, data se bante hain | Journal daily form |
| "site pe AI chat box" | **Chatbot via LLM API** | Site se AI model ko API se call karna; server aur API key chahiye | Discuss hua, bana nahi |
| "stra likha to strawberry aa gaya" | **Autocomplete / typeahead** | Thoda likho to poora shabd suggest ho jaata hai | smart-type.ts (diet box) |
| "likhu to autocorrect ka option" | **Spellcheck attribute** | Browser ka apna spellcheck input par ON karna | smart-type.ts |
| "bina publish kare band kiya to clear to nahi hoga" | **Autosave / draft persistence** | Likhte-likhte apne aap save, band karne par bhi nahi mitta | Log page drafts |
| "password maange phir open ho" | **Passcode lock (client-side auth)** | Page kholne se pehle passcode; check browser ke andar hota hai | vault.ts (Sādhana, Rahasya, Insights) |
| "password ko fingerprint se connect" | **WebAuthn / passkey (biometric unlock)** | Fingerprint ya Face ID se unlock, password type kiye bina | vault.ts |
| "eye wala option jisse password dikhe" | **Password visibility toggle** | Aankh wala button jo passcode chhupata ya dikhata hai | Sādhana lock screen |
| "koi baar baar password daal ke crack kare" | **Brute-force attack + lockout (rate limiting)** | Kai galat try ke baad badhta hua intezaar, taaki koi guess na kar sake | Sādhana lock (fit-app.ts) |
| "password bhool gaya to" | **Key derivation (PBKDF2) + recovery** | Passcode se hi encryption key banti hai; bhoolne par recovery ka alag raasta chahiye | vault.ts |
| "background instrumental tune, volume 30%" | **Background audio (Web Audio API, gain)** | Site par halka music; volume code se gain se control hota hai | volume.ts, vol.ts |
| "wapas aau tab bhi volume utni hi rahe" | **Persisted user preference** | User ki setting save rehti hai, agli visit par wahi load | prefs.ts |
| "sound on off, chhota music icon line wala" | **Mute toggle (toggle button state)** | Ek icon jo dabane par ON/OFF state badalta hai | Settings → music |
| "settings ka icon, sab waha se control" | **Settings panel (preferences)** | Ek jagah jahan user apni choices badalta hai | settings.ts |
| "dark light mode" | **Theme toggle (prefers-color-scheme)** | Dark/light rang badalne ka switch | Settings |
| "real notebook jesa, page change ka effect" | **Page-flip animation (skeuomorphic design)** | Asli cheez jaisa dikhne wala design; page palatne ka animation | Notebook.astro |
| "long press karke book ghumaye 360" | **Drag-to-rotate (3D transforms + pointer events)** | Mouse ya ungli ghasit kar 3D object ghumana | Rahasya book, Yantra |
| "lake ka paani flow, sunlight, real effect" | **Shader effect (WebGL)** | Background mein chalta paani ya roshni; GPU par shader se | cove-gl.ts (Rahasya) |
| "photo ke alawa video bhi laga sake" | **Media storage in IndexedDB (blobs)** | Badi photo/video browser ke IndexedDB database mein | Rahasya photos |
| "long press karke upar neeche shift" | **Drag-and-drop reordering** | Item ko pakad kar list mein upar-neeche karna | Goals board |
| "experience, travel, dream jese label" | **Tags / categories** | Item par chhota label jisse group ya filter kar sako | Rahasya, Goals |
| "text bada ho to usi ke andar scroll" | **Scrollable container (overflow: auto)** | Box ka size fix, zyada text ho to andar hi scroll | Rahasya pages |
| "header aur bottom pe line divide kare" | **Divider / border** | Sections alag dikhane wali line | Rahasya pages |
| "page pe gada hua likha ho" | **Embossed / engraved text effect (text-shadow)** | Text page mein dabaa ya ubhra hua dikhe | Rahasya, Panchāng |
| "kitne logo ne site visit kari" | **Web analytics (GoatCounter)** | Visitors ginne wala tool: page views aur visitors | Insights page |
| "ek hi phone se bhi count aa raha" | **Page views vs unique visitors** | Page view = har baar page khulna; unique visitor = ek device ek baar | Insights |
| "mere phone laptop ke visit na gine" | **Owner exclusion (ignore self-traffic)** | Apne devices ki visit analytics mein na gini jaye | track.ts |
| "icon pe aaj ke visitors ka number, laal" | **Notification badge** | Icon ke kone par chhota number jo naye items dikhaye | Header Insights icon |
| "keyboard pe I dabao to insights khule" | **Keyboard shortcut (hotkey)** | Ek key dabane se feature khulna | shortcuts.ts |
| "phone header pe 3 tab, baki neeche" | **Bottom navigation bar / hamburger menu** | Chhoti screen par links neeche ki tab bar ya menu button mein | menu.ts |
| "more pe click to box neeche se khule" | **Bottom sheet** | Neeche se upar slide hone wala panel, phone par common | More menu |
| "user ko kitni authority deni chahiye" | **Role-based access (owner vs visitor)** | Owner ko zyada controls, visitor ko sirf public cheezein | settings.ts |
| "help section jisme message kar sake" | **Contact form + database (Supabase)** | Visitor ka message database mein save, sirf owner padhe | help.ts, inbox.ts |
| "koi bahar wala messages padh na sake" | **Row-Level Security (RLS)** | Database ka rule: kaun si row kaun padh sakta hai | Supabase tables |
| "har message pe phone alert" | **Push notification (ntfy) via database trigger** | Naya message aate hi phone par alert | Supabase trigger + ntfy |
| "question karu to turant site pe dikhe" | **API fetching + caching (LeetCode API)** | Site LeetCode se data maangti hai; cache se thodi der lag sakti hai | leetcode.ts, lc-live.ts |
| "github ke commits live update" | **GitHub API integration** | GitHub se contributions API se laakar dikhana | github.ts, gh-live.ts |
| "laptop ke goals phone mein nahi aa rahe" | **Cross-device sync (merge / conflict resolution)** | Dono devices ka data ek encrypted jagah se milana; jo naya ho wo jeete | sync.ts, syncmerge.ts |
| "airplane mode pe bhi chale" | **Offline mode (service worker cache)** | Service worker pages bacha kar rakhta hai, net ke bina bhi khulte hain | pwa.ts, sw.js, offline page |
| "google calendar mein alarm set ho" | **ICS calendar export (iCalendar)** | .ics file jo calendar app mein reminder banati hai | Settings, Exam, Routine tools |
| "aage ke din ka goal pehle likhu" | **Future-dated tasks (scheduling)** | Task ko aage ki date ke saath save karna | Goals board |
| "har wednesday pillow cover, weekly" | **Recurring tasks (recurrence rule)** | Task jo har hafte ek din apne aap aaye | Goals board |
| "aage ki date ka task alag dikhe" | **Status badge / visual state** | Alag rang ya label se batana ki task future ka hai | Goals board |
| "graph ke dots pe hover pe value dikhe" | **Chart tooltip** | Graph ke point par mouse le jao to exact value dikhe | Body charts |
| "hover pe date der se aati hai" | **Native title tooltip delay** | Browser ka title tooltip late aata hai; custom tooltip turant | Heatmap.astro |
| "report upload karke apne aap details bhare" | **Document parsing + auto-fill (OCR + extraction)** | Report ki photo/PDF se numbers padh kar form khud bharna | scan-upload.ts, report-parse.ts |
| "isne weight galat liya, train kar" | **Parsing rules / heuristics (training nahi)** | Ye ML model nahi; padhne ke rules sudhaare jaate hain | scan-parse.ts |
| "routine bana ke PDF download kare" | **Client-side PDF export** | Browser mein hi PDF bana kar download | Routine, Gym tools |
| "user tick kare, data dikhe, baar baar aaye" | **User retention (stateful tool)** | Tool user ka data yaad rakhe taaki wo wapas aaye | Khazānā tools |
| "pehle student, office going option dikhe" | **Onboarding / persona selection** | Shuru mein user ki category poochh kar usi ke tools dikhana | Khazānā entry |
| "phone pe bhool bhulaiya jaisa, easy kar" | **Information architecture (IA) / UX simplification** | Cheezein kahan rakhi hain aur kaise milti hain, uska saaf structure | Phone layout |
| "buttons bade ho, ungli se aaram se" | **Touch target size (min 44px)** | Phone par button itne bade ki ungli se galat na dabe | Poori site |
| "touch kaam nahi kar raha, buttons overlap" | **z-index / overlap bug** | Ek element doosre ke upar aakar click rok deta hai | Rahasya book, notebook |
| "hover pe bada hokar text cut" | **Overflow clipping on scale** | Zoom hone par cheez container se bahar kat jaati hai | Yantra, Sādhana icons |
| "drawing ghuma ke dekho to transparent" | **Backface visibility** | 3D mein palti cheez ka peeche ka hissa dikhna ya chhupna | 3D components |
| "google map ki tarah aage chalu, game jaisa" | **3D walkthrough (first/third-person navigation)** | Keyboard ya joystick se 3D jagah mein chalna | Chitrashala |
| "share karu to purana theme dikhe" | **Open Graph / link preview (og:image)** | Link share karne par dikhne wala card meta tags se aata hai | Base.astro head |
| "Personal Life OS, OS ka matlab" | **OS = Operating System (metaphor)** | Yahan matlab: zindagi ke kaam chalane wala ek central system | GitHub tagline |
| "AI handoff backup, saath saath update" | **Documentation / handoff file (version controlled)** | Project ki halat likhi file jo git mein commit hoti hai | AI_HANDOFF.md |
| "Panchang mein Hindi ank" | **Localization (Devanagari numerals)** | Numbers ko doosri lipi mein dikhana | Panchāng |

---

## 2. Ascent kis cheez se bana hai (interview wali language)

- **Framework:** Astro 7 (**static site generator**). Pages build time par HTML ban jaate hain, isliye site fast hai.
- **Language:** TypeScript. Kuch interactive hisse React mein.
- **Hosting:** GitHub Pages. **CI/CD:** GitHub Actions (`.github/workflows/deploy.yml`). Har push par build aur deploy apne aap.
- **Animation:** CSS animations, SVG, GSAP.
- **3D:** Three.js (WebGL), Chitrashala museum.
- **Offline / app jaisa:** **PWA** (Progressive Web App). `manifest.webmanifest` + **service worker** (`public/sw.js`, network-first caching).
- **Data browser mein:** **localStorage** (chhota data), **IndexedDB** (photos jaisa bada data).
- **Privacy:** **AES-GCM encryption** + **PBKDF2** (passcode ko mazboot key banana). Sab **client-side**, server ko kuch nahi dikhta.
- **OCR:** Tesseract.js. **PDF padhna:** pdf.js.
- **Images:** WebP format, `sharp` library se resize aur compress.
- **Accessibility (a11y):** aria-label, keyboard focus, `prefers-reduced-motion` (animation kam karne ka setting).

**Interview line:** "Ascent is a static Astro + TypeScript site on GitHub Pages with CI/CD through GitHub Actions. It's a PWA with a service worker. Private data stays on the device with client-side AES-GCM encryption, and the 3D gallery runs on Three.js."

---

## 3. AI ke saath kaise banata hoon

1. **Idea** apne shabdon mein bolta hoon (Hinglish, voice typing).
2. AI (**Claude Code**, ek **AI coding agent**) pehle **plan** deta hai. Bade kaam mein main haan bolta hoon, tab banta hai.
3. AI code likhta hai, phir **local dev server** (`npm run dev`) par **preview** mein laptop aur phone view check karta hai.
4. Main dekh kar haan bolta hoon, tab **commit** aur **push** hota hai, aur GitHub Actions **deploy** karta hai.
5. Har badlaav `AI_HANDOFF.md` ke **changelog** mein likha jaata hai.
6. Photos: **Gemini** ke liye **prompt** milta hai (ye **prompt engineering** hai), phir sharp se editing hoti hai.

**Interview line:** "I direct an AI coding agent: I write the spec, review the plan, check it in preview, and approve the deploy. I own the product decisions and the review."

---

## 4. Naye sahi naam (yahan judte rahenge)

- 2026-12-23: Procedural modelling (code se 3D murti banana, bina file download kiye), Hotspot (3D cheez ka click hone wala hissa, jaise naksha ka saal).
- 2026-12-22: Scene switching (ek 3D hall hata kar doosra banana, taaki phone halka rahe), Data-driven (saal likhte hi gate khud ban jata hai).
- 2026-12-22: Time capsule (tay din par khulne wali chitthi), Countdown timer, 3D flip card.
- 2026-12-22: Icon button (text ki jagah icon), aria-label / tooltip.
- 2026-12-22: Bas-relief (deewar par ubhri nakshi), Displacement / height map.
- 2026-12-21: ECG pulse animation, pop-in animation, CTA/pill buttons (upar table mein).
- 2026-12-22: Accent lighting / spotlight, Coffered ceiling, Volumetric light, SEO / indexing (sitemap, crawling).
- 2026-12-22: Historical screenshots (time machine), Ken Burns effect, Open Graph image.
- 2026-12-22: Colour grading, Build-time generation, Scrollytelling.
- 2026-12-22: Realism / PBR, Ambient occlusion (corner shadows), Floating object → mounting/bracket, Baseboard/skirting, Bump map (plaster relief).
- 2026-12-22: Calendar view (date grid), Sort order ascending/descending (Journal page).
- 2026-12-22: CSS 3D transforms + perspective + parallax tilt ("real 3D touch" on the diary sheet).
- 2026-12-22: Fit-to-page layout (text auto-shrinks to one screen), Separation of concerns (Journal vs Yantra), Fade-in (gain ramp), Ducking / mix levels (music 5% under footsteps), document.referrer + history.back (Exit returns where you came from).
- 2026-12-22: Ambient soundscape, SFX, audio layering/mixing, EQ + compression (Chitrashala ki awaaz), royalty-free/CC0 music.
- 2026-12-22: Modal / overlay (diary popup), skeuomorphic design (asli diary jaisa look), cache busting (?v=hash taaki purani photo na dikhe).
- 2026-12-22: Ascent shuru (27 Nov) se ab tak ke saare purane shabd table mein jode: kul 109. Ye sab site par bhi hain: Sādhana → Notebook → Interview Prep → 📘 Ascent words.
