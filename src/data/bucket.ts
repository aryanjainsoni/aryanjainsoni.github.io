// BUCKET LIST book — the name on the cover lives HERE only (change it in one place).
// The wishes themselves are private: they are never in this repo, only encrypted in the browser.
export const BOOK = {
  dev: 'रहस्य',            // Devanagari title on the cover
  title: 'Rahasya',        // English title
  subtitle: 'The Sealed Pages',
  author: 'Aryan Jain',
  oath: 'Things I will do before I am done.',
};

// kinds of wishes + a small hand-drawn icon (24×24 stroke paths)
export const CATS: { id: string; label: string; icon: string }[] = [
  { id: 'travel', label: 'Travel', icon: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>' },
  { id: 'adventure', label: 'Adventure', icon: '<path d="M3 19l6-10 4 6 3-4 5 8z"/><path d="M9 9l1.5-2.5L12 9"/>' },
  { id: 'skills', label: 'Skills', icon: '<path d="M19 4c-6 1-11 6-12 13l-2 3"/><path d="M19 4c-1 5-4 9-9 11"/><path d="M8 13h5"/>' },
  { id: 'career', label: 'Career', icon: '<rect x="3.5" y="7.5" width="17" height="11" rx="1.5"/><path d="M9 7.5V5.5h6v2M3.5 12.5h17"/>' },
  { id: 'fitness', label: 'Fitness', icon: '<path d="M6.5 8v8M17.5 8v8M4 10v4M20 10v4M6.5 12h11"/>' },
  { id: 'people', label: 'People', icon: '<circle cx="9" cy="9" r="3"/><circle cx="16.5" cy="10" r="2.5"/><path d="M3.5 19c.6-3.2 3-5 5.5-5s4.9 1.8 5.5 5M14 15c2.6-.6 5.6.6 6.5 4"/>' },
  { id: 'money', label: 'Money', icon: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>' },
  { id: 'experiences', label: 'Experiences', icon: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>' },
  { id: 'wish', label: 'Wish', icon: '<path d="M15 4.5l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.7 1.4.5-3-2.2-2.1 3-.4z"/><path d="M11.5 12.5L4 20M9 11l-4.5 4.5M13 15l-4.5 4.5"/>' },
  { id: 'dream', label: 'Dream', icon: '<path d="M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5z"/><path d="M17 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>' },
  { id: 'moments', label: 'Moments', icon: '<rect x="3.5" y="6.5" width="17" height="13" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 6.5l1.5-2h4l1.5 2"/>' },
  { id: 'family', label: 'Family', icon: '<path d="M4 11.5L12 5l8 6.5"/><path d="M6 10v9.5h12V10"/><path d="M12 17.5s-2.5-1.5-2.5-3a1.3 1.3 0 0 1 2.5-.6 1.3 1.3 0 0 1 2.5.6c0 1.5-2.5 3-2.5 3z"/>' },
  { id: 'love', label: 'Love', icon: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>' },
  { id: 'creative', label: 'Creative', icon: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.7-1 1.2-2-.6-1.2.2-2.5 1.6-2.5H17a3.5 3.5 0 0 0 3.5-3.5c0-5-3.8-9-8.5-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8" r="1"/>' },
  { id: 'spiritual', label: 'Spiritual', icon: '<path d="M12 4c-2 3-2 6 0 9 2-3 2-6 0-9z"/><path d="M12 13c-3-.5-6.5.5-8 3 3 1.5 6 .8 8-3zM12 13c3-.5 6.5.5 8 3-3 1.5-6 .8-8-3z"/><path d="M5 19.5h14"/>' },
  { id: 'giving', label: 'Giving back', icon: '<path d="M3.5 14.5h3l3.5 2h4.5a1.5 1.5 0 0 0 0-3H11"/><path d="M6.5 14.5v5H3.5v-5"/><path d="M10 19.5l2 .5 8-3.5a1.5 1.5 0 0 0-1.2-2.7L14.5 15"/><path d="M14 10.5s-3-1.8-3-3.7a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 1.9-3 3.7-3 3.7z"/>' },
  { id: 'food', label: 'Food', icon: '<path d="M3.5 12.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 9c0-1.5 1-1.5 1-3M13 9c0-1.5 1-1.5 1-3"/>' },
  { id: 'self', label: 'Self', icon: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>' },
  { id: 'other', label: 'Other', icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>' },
];
