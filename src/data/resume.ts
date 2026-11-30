// MY RESUME — the single source for /resume/ (owner-only page, prints to a 1-page PDF).
// When a new project, skill, certificate or achievement is added to the site, add it HERE too (newest first).
// Auto parts (filled by the page): tool count (from src/pages/tools), LeetCode solved (live), "last updated".
// PRIVATE details (phone, email) are NOT here — they live only in Aryan's vault on his own devices.
export const resume = {
  name: 'Aryan Jain',
  place: 'Jaipur, Rajasthan',
  links: [
    ['linkedin.com/in/aryan-jain-a39137321', 'https://linkedin.com/in/aryan-jain-a39137321'],
    ['github.com/aryanjainsoni', 'https://github.com/aryanjainsoni'],
    ['aryanjainsoni.github.io', 'https://aryanjainsoni.github.io'],
    ['leetcode.com/u/aryanjainsoni', 'https://leetcode.com/u/aryanjainsoni/'],
  ] as [string, string][],
  education: [
    { school: 'Ajeenkya DY Patil University', where: 'Pune', what: 'B.Tech, Computer Science & Information Technology', when: '2024 – 2028', note: 'CGPA: <b>9.05 / 10</b>' },
    { school: 'St. Joseph Convent School', what: 'Class XII', when: '2023 | 76.4%' },
  ],
  skills: [
    ['Languages', 'C++, Java, Python, TypeScript, JavaScript, SQL, HTML/CSS'],
    ['Web & Backend', 'Astro, React, Node.js, Supabase (PostgreSQL), REST & GraphQL APIs, PWA / Service Workers'],
    ['AI / ML', 'Scikit-learn, Pandas, Plotly, Streamlit, PCA, Decision Trees, CNN, Model Explainability (SHAP)'],
    ['Tools', 'Git, GitHub, GitHub Actions (CI/CD), MySQL, WebAuthn, AI-assisted dev (Claude Code, Lovable)'],
    ['Core CS', 'Data Structures & Algorithms, OOP, DBMS, Time & Space Complexity (Big-O)'],
  ] as [string, string][],
  projects: [
    {
      name: 'Ascent — Personal Platform & Free-Tools PWA', tech: 'Astro, TypeScript, Supabase, PostgreSQL', when: 'Nov 2026 – Present',
      links: [['Live: aryanjainsoni.github.io', 'https://aryanjainsoni.github.io'], ['GitHub', 'https://github.com/aryanjainsoni/aryanjainsoni.github.io']],
      bullets: [
        'Built and shipped a full-stack progressive web app ({pages} pages) with <b>{tools} free tools</b> — gym planner, habit tracker, Pomodoro timer, routine builder, BMI calculator — that also work <b>offline</b> through a custom service worker.',
        'Designed a secure <b>Supabase / PostgreSQL</b> backend using Row-Level Security, SECURITY DEFINER RPCs, SHA-256-hashed secrets and rate limits, powering a two-way help inbox with real-time phone alerts.',
        'Built real-time visitor analytics and a <b>live LeetCode sync</b> (GraphQL fetched in the database, 2-minute cache) that replaced nightly rebuilds; automated builds and deploys with GitHub Actions.',
        'Implemented an <b>AES-256-GCM</b> encrypted private vault (PBKDF2 / HKDF keys) with passkey-fingerprint unlock via WebAuthn and a brute-force lockout.',
        'Created a goal-based workout planner over an <b>873-exercise</b> dataset that turns BMI, BMR and body-fat estimates into a personalised weekly plan.',
      ],
    },
    {
      name: 'Breast Cancer Prediction — ML Web App', tech: 'Python, Scikit-learn, Pandas, Plotly, Streamlit', when: '2026',
      links: [['GitHub', 'https://github.com/aryanjainsoni'], ['Live: breastcancer-gk.streamlit.app', 'https://breastcancer-gk.streamlit.app']],
      bullets: [
        'Built, in a team of 3, an ML web app that classifies breast tumours as benign or malignant, trained on 569 patient records with 30 features.',
        'Achieved <b>96.5% accuracy, 100% precision and a 95.1% F1-score</b> using PCA for dimensionality reduction and a tuned Decision Tree; added SHAP so non-technical users can see what drives each prediction.',
        'Owned the repository and deployment: resolved dependency conflicts and shipped a Streamlit dashboard with live predictions, a ROC curve and a confusion matrix.',
      ],
    },
    {
      name: 'MentorLoop — Smart Campus Web App', tech: 'HTML/CSS, AI-assisted development (Lovable)', when: '2025', links: [] as [string, string][],
      bullets: ['Built a campus web app for teacher–student work — QR attendance, timetables, notes, chat, notifications — owning it end to end: SRS, DFD, use-case and ER diagrams, then the UI.'],
    },
  ],
  achievements: [
    '<b>LeetCode:</b> <span data-lc="all">{leetcode}</span>+ problems solved in C++, practising DSA daily (Apex DSA Series, ALTA School of Technology).',
    'Organised the <b>Treasure Hunt competition at #Tech2025</b> with the Cultural Club, ADYPU — planning, logistics, participants.',
    '<b>Sports:</b> Runner-up, Carrom — IMPETUS (Ablaze), ADYPU, Sep 2024 · Winner, Football Champions League, Bhachau-Kutch, Dec 2018.',
    'Artwork <b>published twice</b> in the <i>Young N’Gage</i> newspaper supplement — Oct 2019 and Feb 2020.',
  ],
  certifications: [
    '<b>Apex DSA Series</b>, ALTA School of Technology — arrays, hashing, sorting, recursion, Big-O (ongoing).',
    '<b>Java Concepts</b> &amp; <b>Java Essentials</b>, Infosys Springboard — Feb 2025 · <b>Art of 3D Printing</b> workshop, #tech2025, ADYPU — Mar 2025.',
  ],
};
