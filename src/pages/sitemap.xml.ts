// SITEMAP for Google / Bing — every public page (private ones like /bucket/, /insights/, /offline/ are left out).
import type { APIRoute } from 'astro';
const PAGES = ['/', '/about/', '/journal/', '/days/', '/story/', '/basecamp/', '/explore/', '/log/', '/dsa/', '/chitrashala/',
  '/tools/', '/tools/gym/', '/tools/routine/', '/tools/post-checker/', '/tools/focus/', '/tools/habits/', '/tools/attendance/', '/tools/water/', '/tools/bmi/', '/tools/cgpa/', '/tools/exam/', '/tools/dsa-revision/'];
export const GET: APIRoute = ({ site }) => {
  const base = site?.href.replace(/\/$/, '') ?? 'https://aryanjainsoni.github.io';
  const day = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `  <url><loc>${base}${p}</loc><lastmod>${day}</lastmod><priority>${p === '/' ? '1.0' : p.startsWith('/tools/') ? '0.9' : '0.6'}</priority></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
