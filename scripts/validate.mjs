import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../prompts/catalog.json', import.meta.url), 'utf8'));
assert.ok(Array.isArray(catalog.prompts) && catalog.prompts.length >= 50, `Expected >=50 prompts, got ${catalog.prompts?.length}`);

const slugs = new Set();
const badPattern =
  new RegExp(Buffer.from('ZmFsXC5haXxvcGVucm91dGVyfHJlcGxpY2F0ZXxraWVcLmFpfHdhdmVzcGVlZHxhaW1sYXBpfHBpYXBpfG11YXBpfHlvdW1pbmR8cHJvbXB0YmFzZXxjaXZpdGFpfGZyZWViZWF0Zml0fGV2YWxjYXNlc3xyZWRkaXRcLmNvbQ==', 'base64').toString('utf8'), 'i');
const brokenKlingApiPattern = /beatapi\.io\/(?:zh\/)?kling-4-5-api(?![a-z0-9-])/i;

for (const entry of catalog.prompts) {
  assert.match(entry.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `Invalid slug: ${entry.slug}`);
  assert.equal(slugs.has(entry.slug), false, `Duplicate slug: ${entry.slug}`);
  slugs.add(entry.slug);
  assert.ok(entry.prompt && entry.prompt.length >= 40, `Prompt too short: ${entry.slug}`);
  assert.match(entry.source.url, /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/, `Invalid source URL: ${entry.slug}`);
  assert.match(entry.media.video, /^https:\/\/media\.beatapi\.io\/prompt-gallery\/kling-4-5\/[a-z0-9-]+\/video-[a-f0-9]{16}\.webm$/);
  assert.match(entry.media.thumbnail, /^https:\/\/media\.beatapi\.io\/prompt-gallery\/kling-4-5\/[a-z0-9-]+\/poster-[a-f0-9]{16}\.webp$/);
  assert.equal(badPattern.test(JSON.stringify(entry)), false, `Forbidden domain found in ${entry.slug}`);
  assert.ok(existsSync(new URL(`../prompts/${entry.slug}.json`, import.meta.url)), `Missing individual JSON: ${entry.slug}`);
  const caseUrl = new URL(`../prompts/cases/${entry.slug}.md`, import.meta.url);
  assert.ok(existsSync(caseUrl), `Missing case Markdown page: prompts/cases/${entry.slug}.md`);
  const caseMd = readFileSync(caseUrl, 'utf8');
  assert.equal(badPattern.test(caseMd), false, `Forbidden domain found in prompts/cases/${entry.slug}.md`);
  assert.equal(brokenKlingApiPattern.test(caseMd), false, `404 /kling-4-5-api URL found in prompts/cases/${entry.slug}.md`);
}

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
assert.equal(badPattern.test(readme), false, 'Forbidden domain found in README.md');
assert.equal(brokenKlingApiPattern.test(readme), false, '404 /kling-4-5-api URL found in README.md');
assert.ok(readme.includes('https://beatapi.io/kling-4-5-prompts'));
assert.ok(readme.includes('https://beatapi.io/kling-4.5-api'));
assert.ok(readme.includes('https://beatapi.io/blog/what-is-kling-4-5-preview'));
assert.ok(readme.includes('https://beatapi.io/blog/kling-4-5-preview-vs-happywan'));
assert.ok(readme.includes('$0.392'));
assert.ok(readme.includes('$1.2608'));
assert.ok(readme.includes('5,000'));
assert.match(
  readme,
  /<a href="https:\/\/beatapi\.io\/kling-4-5-prompts[^"]*">\s*<img src="\.\/assets\/readme-hero\.webp"/,
  'README.md hero image must be wrapped in clickable BeatAPI gallery link',
);
assert.ok(readme.includes('<table>'), 'README.md must render 3-column HTML table');
const enCardMatches = readme.match(/<td width="33%" valign="top">/g) || [];
assert.equal(enCardMatches.length, 30, `Expected 30 visual cards in README.md, got ${enCardMatches.length}`);

const zhReadme = readFileSync(new URL('../README.zh-CN.md', import.meta.url), 'utf8');
assert.equal(badPattern.test(zhReadme), false, 'Forbidden domain found in README.zh-CN.md');
assert.equal(brokenKlingApiPattern.test(zhReadme), false, '404 /kling-4-5-api URL found in README.zh-CN.md');
assert.ok(zhReadme.includes('https://beatapi.io/zh/kling-4-5-prompts'));
assert.ok(zhReadme.includes('https://beatapi.io/zh/kling-4.5-api'));
assert.match(
  zhReadme,
  /<a href="https:\/\/beatapi\.io\/zh\/kling-4-5-prompts[^"]*">\s*<img src="\.\/assets\/readme-hero\.webp"/,
  'README.zh-CN.md hero image must be wrapped in clickable BeatAPI ZH gallery link',
);
assert.ok(zhReadme.includes('<table>'), 'README.zh-CN.md must render 3-column HTML table');
const zhCardMatches = zhReadme.match(/<td width="33%" valign="top">/g) || [];
assert.equal(zhCardMatches.length, 30, `Expected 30 visual cards in README.zh-CN.md, got ${zhCardMatches.length}`);

assert.ok(existsSync(new URL('../assets/readme-hero.webp', import.meta.url)));

console.log(
  `VALIDATED OK: ${catalog.prompts.length} pure Kling 4.5 Preview prompt+video pairs, ${catalog.prompts.length} case pages, 30-card 3-col grids in EN/ZH README, 0 forbidden links.`,
);
