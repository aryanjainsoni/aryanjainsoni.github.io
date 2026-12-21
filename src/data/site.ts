// Poori site ki common jaankari ek jagah. Yahan badlo, har page par update ho jayega.

export const site = {
  name: 'Aryan Jain',
  // Brand naam — browser tab, app icon aur share preview mein dikhta hai
  brand: 'Ascent',
  tagline: 'Learning out loud — one day at a time.',
  role: 'B.Tech CSE @ ADYPU · AI/ML · C++ · Python',
  location: 'Pune, India',
  leetcode: 'aryanjainsoni',
  github: 'aryanjainsoni',
  // Apni Habit Tracker Google Sheet ka link yahan paste karo (Share → Copy link). Khaali ho to button nahi dikhega.
  trackerUrl: 'https://docs.google.com/spreadsheets/d/1Q5VmpzsFNSOjB5v1Y_DjRDtLoPALP2hmfaOsLEB1GLg/edit?gid=1146949084#gid=1146949084',
  // Journey shuru hone ki date — isse "Day X" count hota hai
  startDate: '2026-11-27',
  stepGoal: 10000, // Gym page: daily steps target
};

export const links = [
  { label: 'GitHub', href: 'https://github.com/aryanjainsoni' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aryan-jain27' },
  { label: 'LeetCode', href: 'https://leetcode.com/u/aryanjainsoni/' },
  { label: 'Instagram', href: 'https://www.instagram.com/aryanjainsoni/' },
  { label: 'X', href: 'https://x.com/Aryanjainsoni' },
  // ALTA student hub dashboard — login-only: logged-in user ko dashboard, baaki sabko login page
  { label: 'ALTA School of Technology', href: 'https://hub.altaschool.tech/#/dashboard' },
];

// Home par dikhne wale visual cards.
// - ready: false  -> "soon" dikhega (page abhi bana nahi)
// - photo: apni photo daalni ho to public/images/covers/<slug>.jpg rakh do — apne aap lag jayegi
// - focus: photo ka kaunsa hissa dikhe jab card use kaate (CSS object-position, jaise '50% 80%' = neeche ka beech)
// - fit: photo ko kaato mat, poori dikhao; baaki jagah is rang se bharo (photo ke kinaron ka rang, jaise '#17130e')
// - art: jab tak photo nahi, ye gradient + emoji wala design dikhega
export const topics = [
  { slug: 'journal', title: 'Journal', line: 'Every day, written down.', href: '/journal/', ready: true, emoji: '📓', art: ['#ff7a45', '#ff3d7f'], size: 'wide', fit: '#17130e' },
  { slug: 'dsa', title: 'DSA', line: 'LeetCode + Apex DSA, daily.', href: '/dsa/', ready: true, emoji: '🧩', art: ['#ffb347', '#ff6a3d'], fit: '#120f09' },
  { slug: 'ai', title: 'AI Course', line: 'Vedantu AI — daily notes.', href: '/ai/', ready: false, emoji: '🤖', art: ['#8f5cff', '#ff4d8d'] },
  { slug: 'notes', title: 'Notes', line: 'Handwritten. Scanned. Shared.', href: '/notes/', ready: false, emoji: '📚', art: ['#ff9a8b', '#ff6a88'] },
  { slug: 'projects', title: 'Projects', line: "Things I've built.", href: '/projects/', ready: true, emoji: '🛠️', art: ['#f9844a', '#d64161'], size: 'wide', fit: '#110e06' },
  { slug: 'achievements', title: 'Achievements', line: 'Certificates & wins.', href: '/achievements/', ready: false, emoji: '🏆', art: ['#ffd166', '#f78c35'] },
  { slug: 'football', title: 'Football', line: 'Tournament winners — in the newspaper.', href: '/football/', ready: false, emoji: '⚽', art: ['#43aa8b', '#f9c74f'] },
  { slug: 'chitrashala', title: 'Chitrashala', line: 'My drawings, in a walkable 3D palace.', href: '/chitrashala/', ready: true, emoji: '🎨', art: ['#f15bb5', '#fee440'], fit: '#130f0a' },
  { slug: 'abacus', title: 'Abacus', line: 'Where numbers first clicked.', href: '/abacus/', ready: false, emoji: '🧮', art: ['#ff8fa3', '#c9184a'] },
  { slug: 'swimming', title: 'Swimming', line: 'New skill. Deep end.', href: '/swimming/', ready: false, emoji: '🏊', art: ['#4cc9f0', '#f72585'] },
  { slug: 'gym', title: 'Sādhana', line: 'Habits, steps, training & diet — every day.', href: '/basecamp/', ready: true, emoji: '🏋️', art: ['#ff6b35', '#1a1a2e'] },
  { slug: 'internship', title: 'Internship', line: 'From zero — documented.', href: '/internship/', ready: false, emoji: '🧭', art: ['#f4a261', '#e76f51'], size: 'wide' },
  { slug: 'progress', title: 'Goals', line: 'Daily & weekly goals, ticked off.', href: '/basecamp/#today', ready: true, inNav: false, emoji: '🎯', art: ['#ff9e00', '#ff0054'], fit: '#100c06' },
];

// Header: Home + the 3 places people actually go (Home hides on phones — the logo is home there). Index = the search icon,
// Goals live inside Sādhana (URL /basecamp/) → Today.
export const nav: { label: string; href: string; badge?: string }[] = [
  { label: 'Home', href: '/' },
  { label: 'Yantra', href: '/journal/' }, // the tools hub (was "Journal"; URL kept)
  { label: 'Khazānā', href: '/tools/', badge: 'Free' }, // Khazānā (ख़ज़ाना) = the free tools chest; public tools for visitors (copper FREE pill)
  { label: 'Sādhana', href: '/basecamp/' }, // साधना — daily practice (was 'Basecamp'; URL kept so old links work)
  { label: 'About', href: '/about/' },
];
