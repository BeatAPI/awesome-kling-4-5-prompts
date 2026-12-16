import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../prompts/catalog.json', import.meta.url), 'utf8'));
assert.ok(Array.isArray(catalog.prompts) && catalog.prompts.length >= 50, `Expected >=50 prompts, got ${catalog.prompts?.length}`);

const slugs = new Set();
const badPattern = /freebeatfit|evalcases/i;

for (const entry of catalog.prompts) {
  assert.match(entry.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `Invalid slug: ${entry.slug}`);
  assert.equal(slugs.has(entry.slug), false, `Duplicate slug: ${entry.slug}`);
  slugs.add(entry.slug);
  assert.ok(entry.prompt && entry.prompt.length >= 40, `Prompt too short: ${entry.slug}`);
  assert.match(entry.source.url, /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/, `Invalid source URL: ${entry.slug}`);
  assert.match(entry.media.video, /^https:\/\/media\.beatapi\.io\/prompt-gallery\/kling-4-5\/[a-z0-9-]+\/video-[a-f0-9]{16}\.webm$/);
  assert.match(entry.media.thumbnail, /^https:\/\/media\.beatapi\.io\/prompt-gallery\/kling-4-5\/[a-z0-9-]+\/poster-[a-f0-9]{16}\.webp$/);
  assert.equal(badPattern.test(JSON.stringify(entry)), false, `Forbidden third-party aggregator URL found in ${entry.slug}`);
  assert.ok(existsSync(new URL(`../prompts/${entry.slug}.json`, import.meta.url)), `Missing individual JSON: ${entry.slug}`);
}

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
assert.equal(badPattern.test(readme), false, 'Forbidden third-party aggregator URL in README.md');
assert.ok(readme.includes('https://beatapi.io/kling-4-5-prompts'));
assert.ok(readme.includes('https://beatapi.io/kling-4.5-api'));
assert.ok(readme.includes('https://beatapi.io/blog/what-is-kling-4-5-preview'));
assert.ok(readme.includes('5,000'));
const zhReadme = readFileSync(new URL('../README.zh-CN.md', import.meta.url), 'utf8');
assert.ok(zhReadme.includes('https://beatapi.io/zh/kling-4-5-prompts'));
assert.ok(existsSync(new URL('../assets/readme-hero.webp', import.meta.url)));

console.log(`VALIDATED OK: ${catalog.prompts.length} pure Kling 4.5 Preview prompt+video pairs, 0 aggregator links.`);
