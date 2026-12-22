// The Making of Ascent: builds the film's scenes at build time, so every deploy updates it.
// Curated chapters live in src/data/story.json; counts come from git history and the AI_HANDOFF changelog;
// anything shipped after the last chapter becomes an automatic "Latest" scene.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import story from '../data/story.json';

// project root: dev server may run from another folder, the build runs from the root
const ROOT = [fileURLToPath(new URL('../../', import.meta.url)), process.cwd() + '/'].find((d) => existsSync(d + 'AI_HANDOFF.md')) || './';

export type Scene = {
  id: string; title: string; line: string; when: string;
  laptop?: string; phone?: string; img?: string; locked?: boolean;
  days: number; commits: number; bullets?: string[];
};

const PRIVATE = /s[aā]dhana|rahasya|bucket|insight|vault|gym|diet|body|scan|weight|report|sync|token|key|passphrase|notebook|goals?\b|today/i;
const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const pub = (p: string) => (existsSync(`${ROOT}public${p}`) ? p : undefined);

function commitDates(): string[] {
  try { return execSync('git log --format=%ad --date=short', { encoding: 'utf8', cwd: ROOT }).trim().split('\n').reverse(); }
  catch { return []; }
}
function changelog(): { date: string; text: string }[] {
  try {
    return readFileSync(ROOT + 'AI_HANDOFF.md', 'utf8').split('\n')
      .map((l) => l.match(/^- (\d{4}-\d{2}-\d{2}):?\s*(.+)/)).filter(Boolean)
      .map((m) => ({ date: m![1], text: m![2] }));
  } catch { return []; }
}

export function getStory() {
  const dates = commitDates(), log = changelog();
  const start = dates[0] || '2026-11-27';
  const dayN = (d: string) => Math.round((+new Date(d) - +new Date(start)) / 864e5) + 1;
  const upTo = (d: string) => dates.filter((x) => x <= d).length;
  const scenes: Scene[] = story.chapters.map((c: any) => ({
    id: c.id, title: c.title, line: c.line, locked: !!c.locked,
    when: c.date ? `Day ${dayN(c.date)} · ${fmt(c.date)}` : c.when,
    img: c.img && pub(c.img),
    laptop: pub(`/story/${c.id}-laptop.webp`), phone: pub(`/story/${c.id}-phone.webp`),
    days: c.date ? dayN(c.date) : 0, commits: c.date ? upTo(c.date) : 0,
  }));
  // after the last curated chapter: an automatic scene from the changelog (public lines only)
  const last = [...story.chapters].reverse().find((c: any) => c.date)?.date as string;
  const fresh = log.filter((l) => l.date > last && !PRIVATE.test(l.text));
  const today = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10); // build day, IST
  if (fresh.length) {
    scenes.push({
      id: 'latest', title: 'Still climbing', when: `Day ${dayN(today)} · ${fmt(today)}`,
      line: `${fresh.length} more change${fresh.length > 1 ? 's' : ''} since the last chapter.`,
      bullets: fresh.slice(0, 3).map((l) => l.text.replace(/\s*\(.*?\)/g, '').split(/[.;:]/)[0].slice(0, 90)),
      laptop: pub('/story/latest-laptop.webp') || scenes.at(-1)?.laptop, phone: pub('/story/latest-phone.webp') || scenes.at(-1)?.phone,
      days: dayN(today), commits: dates.length,
    });
  }
  return { scenes, totalDays: dayN(today), totalCommits: dates.length, totalChanges: log.length, start };
}
