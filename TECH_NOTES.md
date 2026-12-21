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

- 2026-12-21: ECG pulse animation, pop-in animation, CTA/pill buttons (upar table mein).
