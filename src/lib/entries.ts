// Journal entries → plain data the browser tools can use (Yantra: Weekly Review, Standup, Post Studio).
// Every bullet keeps its label ("DSA:", "Win:", "Built:"…) so tools can pick what they need.
import { getEntries, dayKey } from './journal';

export type Item = { label: string; text: string };
export type DayEntry = { date: string; title: string; tags: string[]; steps?: number; learned: Item[]; did: Item[]; reflection: Item[]; tomorrow: string[]; line: string };

const plain = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`(.+?)`/g, '$1').replace(/\*(.+?)\*/g, '$1').trim();
const item = (raw: string): Item => { const m = plain(raw).match(/^([A-Za-z][A-Za-z /&-]{1,24}):\s*(.*)$/); return m ? { label: m[1].trim(), text: m[2].trim() } : { label: '', text: plain(raw) }; };

export async function entryData(): Promise<DayEntry[]> {
  return (await getEntries()).map((e) => {
    const out: DayEntry = { date: dayKey(e.data.date), title: e.data.title, tags: e.data.tags, steps: (e.data as any).steps, learned: [], did: [], reflection: [], tomorrow: [], line: '' };
    let cur = '';
    for (const l of (e.body ?? '').split('\n')) {
      const h = l.match(/^##\s+(.*)/); if (h) { cur = h[1].toLowerCase(); continue; }
      if (!cur && l.trim() && !out.line) { out.line = plain(l); continue; }
      const b = l.match(/^\s*-\s+(.*)/); if (!b) continue;
      if (cur.includes('learn')) out.learned.push(item(b[1]));
      else if (cur.includes('did') || cur.includes('today')) out.did.push(item(b[1]));
      else if (cur.includes('reflect')) out.reflection.push(item(b[1]));
      else if (cur.includes('tomorrow')) out.tomorrow.push(plain(b[1]));
    }
    return out;
  });
}
