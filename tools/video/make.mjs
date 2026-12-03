// The daily YouTube video (runs in GitHub Actions, see .github/workflows/youtube.yml):
//  1. asks Undercut for today's plan (app, script, slides)      GET {UNDERCUT_URL}/api/video/today
//  2. photographs each slide (1920×1080) and the thumbnail      Playwright
//  3. narrates each scene with Kokoro (free, offline)           tools/video/tts.py
//  4. builds the video: each slide for as long as its narration, soft fades between scenes   ffmpeg
//  5. uploads it to Postiz and schedules it on YouTube (Undercut's channel only) for 17:00 Brussels
//  node tools/video/make.mjs --dry   → builds the video in tools/video/out/ and sends nothing
// Env: UNDERCUT_URL, VIDEO_KEY, POSTIZ_URL (Postiz backend, e.g. https://postiz.example.com/api), POSTIZ_API_KEY,
//      POSTIZ_YOUTUBE (optional: the YouTube channel id in Postiz; otherwise the YouTube channel named "undercut")
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out');
const dry = process.argv.includes('--dry');
mkdirSync(OUT, { recursive: true });

// 1) the plan
const base = (process.env.UNDERCUT_URL ?? 'https://app.getundercut.app').replace(/\/$/, '');
const res = await fetch(`${base}/api/video/today`, { headers: { 'x-video-key': process.env.VIDEO_KEY ?? '' } });
if (res.status === 204) { console.log('No new breakdown today: no video (one every 3 days).'); process.exit(0); }
if (!res.ok) throw new Error(`Undercut ${res.status}: ${(await res.text()).slice(0, 200)}`);
const plan = await res.json();
console.log(`Video of ${plan.day}: ${plan.app.name} · "${plan.title}" · ${plan.scenes.length} scenes`);

// 2) slides + thumbnail
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
for (const [i, html] of plan.slides.entries()) {
	await page.setContent(html, { waitUntil: 'networkidle' }).catch(() => null);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: join(OUT, `s${i}.png`) });
}
await page.setViewportSize({ width: 1280, height: 720 });
await page.setContent(plan.thumbnail, { waitUntil: 'networkidle' }).catch(() => null);
await page.screenshot({ path: join(OUT, 'thumb.jpg'), type: 'jpeg', quality: 92 });
await browser.close();

// 3) voice + 4) one clip per scene, then all together
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' });
const clips = [];
for (const [i, s] of plan.scenes.entries()) {
	const wav = join(OUT, `s${i}.wav`);
	execFileSync('python3', [join(HERE, 'tts.py'), 'en', wav, s.say], { stdio: ['ignore', 'pipe', 'inherit'] });
	const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString().trim()) + 0.4;
	const clip = join(OUT, `c${i}.mp4`);
	ff('-loop', '1', '-framerate', '30', '-i', join(OUT, `s${i}.png`), '-i', wav,
		'-vf', `fade=t=in:st=0:d=0.35,fade=t=out:st=${(dur - 0.35).toFixed(2)}:d=0.35,format=yuv420p`,
		'-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-t', dur.toFixed(2), clip);
	clips.push(clip);
}
writeFileSync(join(OUT, 'list.txt'), clips.map((c) => `file '${c}'`).join('\n'));
const video = join(OUT, `undercut-${plan.day}-${plan.slug}.mp4`);
ff('-f', 'concat', '-safe', '0', '-i', join(OUT, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', video);
console.log('Video ready:', video);
if (dry) process.exit(0);

// 5) Postiz → YouTube
const raw = (process.env.POSTIZ_URL ?? '').replace(/\/$/, '');
const API = /\/public\/v1$/.test(raw) ? raw : `${raw}/public/v1`;
const postiz = async (path, init = {}) => {
	const r = await fetch(API + path, { ...init, headers: { authorization: process.env.POSTIZ_API_KEY ?? '', ...(init.headers ?? {}) } });
	const t = await r.text();
	if (!r.ok) throw new Error(`Postiz ${path} ${r.status}: ${t.slice(0, 300)}`);
	return t ? JSON.parse(t) : null;
};
const upload = async (file, type) => {
	const fd = new FormData();
	fd.append('file', new Blob([readFileSync(file)], { type }), file.split('/').pop());
	const r = await postiz('/upload', { method: 'POST', body: fd });
	return { id: r.id, path: r.path };
};
const list = await postiz('/integrations');
const yt = (Array.isArray(list) ? list : list.integrations ?? []).find((i) =>
	(i.identifier ?? i.providerIdentifier) === 'youtube' && !i.disabled && (process.env.POSTIZ_YOUTUBE ? i.id === process.env.POSTIZ_YOUTUBE : /undercut/i.test(`${i.name ?? ''} ${i.profile ?? ''}`))
);
if (!yt) throw new Error('No YouTube channel named "undercut" in Postiz (or set POSTIZ_YOUTUBE).');
const mp4 = await upload(video, 'video/mp4');
const thumb = existsSync(join(OUT, 'thumb.jpg')) ? await upload(join(OUT, 'thumb.jpg'), 'image/jpeg') : null;

// 17:00 Brussels today (or in 30 minutes if that's already past)
const at = (() => {
	const now = new Date();
	const offset = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Brussels' })).getTime() - new Date(now.toLocaleString('en-US', { timeZone: 'UTC' })).getTime();
	const t = Date.parse(`${plan.day}T17:00:00Z`) - offset;
	return new Date(Math.max(t, Date.now() + 30 * 60_000));
})();
await postiz('/posts', {
	method: 'POST',
	headers: { 'content-type': 'application/json' },
	body: JSON.stringify({
		type: 'schedule', date: at.toISOString(), shortLink: false, tags: [],
		posts: [{ integration: { id: yt.id }, value: [{ content: plan.description, image: [mp4] }], settings: { __type: 'youtube', title: plan.title.slice(0, 100), type: 'public', selfDeclaredMadeForKids: 'no', thumbnail: thumb, tags: plan.tags.map((t) => ({ value: t, label: t })) } }]
	})
});
console.log(`Scheduled on YouTube for ${at.toISOString()}`);
