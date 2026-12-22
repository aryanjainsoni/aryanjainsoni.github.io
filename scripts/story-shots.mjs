// Time machine for /story/: builds past commits and photographs PUBLIC pages (laptop + phone).
//   node scripts/story-shots.mjs            -> backfill every chapter shot that is missing
//   node scripts/story-shots.mjs --latest   -> shoot today's built site (dist/) for the 'latest' scene
// Never photographs private pages: the path must be on the allow-list below.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { chromium } from 'playwright';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'public/story');
const SAFE = new Set(['/', '/about/', '/tools/', '/chitrashala/', '/days/', '/projects/', '/explore/']);
const story = JSON.parse(readFileSync(join(ROOT, 'src/data/story.json'), 'utf8'));
mkdirSync(OUT, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
function serve(dir) {
  return new Promise((ok) => {
    const s = createServer((req, res) => {
      let p = join(dir, decodeURIComponent(req.url.split('?')[0]));
      if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
      if (!existsSync(p)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' });
      createReadStream(p).pipe(res);
    }).listen(0, () => ok(s));
  });
}

const chrome = process.env.CHROME_PATH || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Google Chrome 2.app/Contents/MacOS/Google Chrome'].find(existsSync);
async function shoot(dir, path, id) {
  if (!SAFE.has(path)) throw new Error(`refusing to photograph ${path}: not on the public allow-list`);
  const srv = await serve(dir), url = `http://localhost:${srv.address().port}${path}`;
  const browser = await chromium.launch(chrome ? { executablePath: chrome, args: ['--use-angle=metal', '--enable-unsafe-swiftshader'] } : { args: ['--enable-unsafe-swiftshader'] });
  for (const [kind, vp, mobile] of [['laptop', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const page = await browser.newPage({ viewport: vp, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'no-preference' });
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3500);
    const png = await page.screenshot();
    await sharp(png).resize({ width: mobile ? 600 : 1600 }).webp({ quality: 78 }).toFile(join(OUT, `${id}-${kind}.webp`));
    await page.close();
  }
  await browser.close(); srv.close();
  console.log('shot', id, path);
}

if (process.argv.includes('--latest')) {
  await shoot(join(ROOT, 'dist'), '/', 'latest');
} else {
  for (const c of story.chapters) {
    if (!c.shot || existsSync(join(OUT, `${c.id}-laptop.webp`))) continue;
    const wt = join(tmpdir(), `ascent-tm-${c.shot.commit}`);
    rmSync(wt, { recursive: true, force: true });
    execSync(`git worktree add --detach "${wt}" ${c.shot.commit}`, { cwd: ROOT, stdio: 'ignore' });
    try {
      symlinkSync(join(ROOT, 'node_modules'), join(wt, 'node_modules'));
      execSync('npx astro build', { cwd: wt, stdio: 'ignore', timeout: 600000 });
      await shoot(join(wt, 'dist'), c.shot.path, c.id);
    } catch (e) { console.log('skip', c.id, String(e.message).slice(0, 160)); }
    execSync(`git worktree remove --force "${wt}"`, { cwd: ROOT, stdio: 'ignore' });
  }
}

// share card (Open Graph, 1200x630): the habit sheet -> the site today
{
  const last = [...story.chapters].reverse().find((c) => existsSync(join(OUT, `${c.id}-laptop.webp`)));
  const now = existsSync(join(OUT, 'latest-laptop.webp')) ? 'latest' : last?.id;
  if (now && existsSync(join(OUT, 'sheet.webp'))) {
    const card = (f, w) => sharp(join(OUT, f)).resize({ width: w }).extend({ top: 6, bottom: 6, left: 6, right: 6, background: '#1b1512' }).toBuffer();
    const sheet = await sharp(await card('sheet.webp', 470)).rotate(-4, { background: '#00000000' }).png().toBuffer();
    const site = await sharp(await card(`${now}-laptop.webp`, 560)).rotate(3, { background: '#00000000' }).png().toBuffer();
    const text = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="g" cx="50%" cy="0%" r="110%"><stop offset="0" stop-color="#3a2216"/><stop offset=".6" stop-color="#0d0907"/></radialGradient></defs>
      <rect width="1200" height="630" fill="url(#g)"/>
      <text x="600" y="92" text-anchor="middle" font-family="Georgia, serif" font-size="58" fill="#f6ece2">The Making of <tspan fill="#f0794c" font-style="italic">Ascent</tspan></text>
      <text x="600" y="134" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="22" letter-spacing="5" fill="#e9c27a">FROM A HABIT SHEET TO A LIVING SITE</text>
      <text x="600" y="420" text-anchor="middle" font-family="Georgia, serif" font-size="64" fill="#f0794c">→</text>
      <text x="600" y="600" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#cdbba8">▶ a 90-second film · aryanjainsoni.github.io/story</text>
    </svg>`);
    await sharp(text).composite([{ input: sheet, left: 40, top: 210 }, { input: site, left: 640, top: 190 }]).jpeg({ quality: 84 }).toFile(join(OUT, 'og.jpg'));
    console.log('og card');
  }
}
