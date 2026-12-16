import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';

const readmeFile = new URL('../README.md', import.meta.url);
const zhReadmeFile = new URL('../README.zh-CN.md', import.meta.url);
const catalogFile = new URL('../prompts/catalog.json', import.meta.url);
const pageSize = 25;
const featuredCount = 30;
const pagesDir = new URL('../prompts/pages/', import.meta.url);
const categoriesDir = new URL('../prompts/categories/', import.meta.url);
const useCasesDir = new URL('../prompts/use-cases/', import.meta.url);
const catalogIndexFile = new URL('../prompts/README.md', import.meta.url);

const startMarker = '<!-- GENERATED_VIDEO_GALLERY_START -->';
const endMarker = '<!-- GENERATED_VIDEO_GALLERY_END -->';
const playButton = 'https://img.shields.io/badge/PLAY_VIDEO-3158E8?style=for-the-badge';

const animatedPreviewOrder = [
  'destroyed-futuristic-city-scifi-battle',
  'crimson-thunder-theatrical-anime-fight',
  'rainy-night-tabby-cat-ramen-stall',
  'ink-wash-wuxia-fog-hill-style-fight',
  'neon-tokyo-vintage-muscle-car-chase',
  'the-painting-that-escaped',
];
const animatedPreviewSlugs = new Set(animatedPreviewOrder);

const useCases = [
  {
    slug: 'stories-films',
    label: 'Stories & Films',
    categories: ['cinematic-story', 'dialogue', 'documentary', 'animation', 'horror'],
  },
  {
    slug: 'action-fantasy',
    label: 'Action & Fantasy',
    categories: ['cinematic-action', 'fantasy'],
  },
  {
    slug: 'ads-products',
    label: 'Ads & Products',
    categories: ['brand-film'],
  },
  {
    slug: 'music-performance',
    label: 'Music & Performance',
    categories: ['music-video', 'dance', 'performance'],
  },
  {
    slug: 'vlog-social',
    label: 'Vlog & Social',
    categories: ['vlog', 'comedy'],
  },
];

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function titleFor(entry) {
  return typeof entry.title === 'string' ? entry.title : entry.title.en;
}

function promptPreview(prompt, limit = 180) {
  const compact = prompt.replace(/\s+/g, ' ').trim();
  if (compact.length <= limit) return escapeHtml(compact);
  const clipped = compact.slice(0, limit).replace(/\s+\S*$/, '').trimEnd();
  return `${escapeHtml(clipped)}...`;
}

function sourceHandleFor(entry) {
  if (!/^@[A-Za-z0-9_]{1,15}$/.test(entry.source.name)) {
    throw new Error(`${entry.slug}: source name must be an X @handle`);
  }
  return entry.source.name;
}

function renderEntry(entry, index, heading = '###', assetPrefix = '.') {
  const title = titleFor(entry);
  const isAnimated = animatedPreviewSlugs.has(entry.slug);
  const preview = isAnimated
    ? `${assetPrefix}/assets/readme-previews/${entry.slug}.webp`
    : entry.media.thumbnail;
  const category = entry.category.replaceAll('-', ' ');
  const sourceName = sourceHandleFor(entry);
  const modeLabel = entry.mode === 'image-to-video' ? 'image-to-video (reference image)' : 'text-to-video';
  const lengthNote =
    entry.prompt.length > 5000
      ? `\n\n> **API length note:** Verbatim creator prompt (${entry.prompt.length.toLocaleString()} chars). Kling 4.5 Preview API accepts up to 5,000 characters per call — trim or split by shot before sending.`
      : '';

  return `${heading} ${index + 1}. ${title}

<a href="${entry.media.video}">
  <img src="${preview}" alt="${escapeHtml(title)} video preview" width="700" />
</a>

<details>
<summary><strong>Prompt</strong> — ${promptPreview(entry.prompt)}</summary>

~~~~text
${entry.prompt.trim()}
~~~~

</details>${lengthNote}

[![Play video](${playButton})](${entry.media.video})

**Source:** [${sourceName}](${entry.source.url}) · ${entry.duration} · ${entry.aspectRatio} · ${modeLabel} · ${category}

---`;
}

const [readme, catalogSource] = await Promise.all([
  readFile(readmeFile, 'utf8'),
  readFile(catalogFile, 'utf8'),
]);

for (const requiredLink of [
  'https://beatapi.io/kling-4-5-prompts',
  'https://beatapi.io/kling-4.5-api',
]) {
  if (!readme.includes(requiredLink)) {
    throw new Error(`README is missing required BeatAPI CTA: ${requiredLink}`);
  }
}

const catalog = JSON.parse(catalogSource);
const catalogEntries = catalog.prompts.filter((entry) => entry.media?.video);
const featuredOrder = new Map(animatedPreviewOrder.map((slug, index) => [slug, index]));

const entries = catalogEntries
  .map((entry, index) => ({ entry, index }))
  .sort((a, b) => {
    const aFeatured = featuredOrder.get(a.entry.slug);
    const bFeatured = featuredOrder.get(b.entry.slug);
    if (aFeatured !== undefined || bFeatured !== undefined) {
      return (aFeatured ?? Number.POSITIVE_INFINITY) - (bFeatured ?? Number.POSITIVE_INFINITY);
    }
    return a.index - b.index;
  })
  .map(({ entry }) => entry);

for (const entry of entries) {
  const matchingUseCases = useCases.filter((u) => u.categories.includes(entry.category));
  if (matchingUseCases.length !== 1) {
    throw new Error(`${entry.slug}: category ${entry.category} must map to exactly one use case`);
  }
}

const categoryNames = [...new Set(entries.map((entry) => entry.category))].sort();

await Promise.all([
  mkdir(pagesDir, { recursive: true }),
  mkdir(categoriesDir, { recursive: true }),
  mkdir(useCasesDir, { recursive: true }),
]);

for (const dir of [pagesDir, categoriesDir, useCasesDir]) {
  for (const name of await readdir(dir)) {
    if (name.endsWith('.md')) await unlink(new URL(name, dir));
  }
}

// 1. Write 5 use-case subpages
for (const uc of useCases) {
  const ucEntries = entries.filter((e) => uc.categories.includes(e.category));
  const body = `# Kling 4.5 Preview prompts — ${uc.label}

[← Back to README](../../README.md) · [All ${entries.length} examples](../README.md) · [Browse live gallery on BeatAPI](https://beatapi.io/kling-4-5-prompts)

${ucEntries.map((entry, idx) => renderEntry(entry, idx, '##', '../..')).join('\n\n')}
`;
  await writeFile(new URL(`${uc.slug}.md`, useCasesDir), body);
}

// 2. Write category subpages
for (const cat of categoryNames) {
  const catEntries = entries.filter((e) => e.category === cat);
  const label = cat.replaceAll('-', ' ');
  const body = `# Kling 4.5 Preview prompts — ${label}

[← Back to README](../../README.md) · [All ${entries.length} examples](../README.md)

${catEntries.map((entry, idx) => renderEntry(entry, idx, '##', '../..')).join('\n\n')}
`;
  await writeFile(new URL(`${cat}.md`, categoriesDir), body);
}

// 3. Write paginated subpages
const pageCount = Math.ceil(entries.length / pageSize);
for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
  const pageEntries = entries.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
  const start = pageIndex * pageSize;
  const nav = [];
  if (pageIndex > 0) nav.push(`[← Page ${pageIndex}](./page-${pageIndex}.md)`);
  nav.push(`[All ${entries.length} prompts](../README.md)`);
  if (pageIndex + 1 < pageCount) nav.push(`[Page ${pageIndex + 2} →](./page-${pageIndex + 2}.md)`);

  const body = `# Kling 4.5 Preview prompts — page ${pageIndex + 1}

${nav.join(' · ')}

${pageEntries.map((entry, idx) => renderEntry(entry, start + idx, '##', '../..')).join('\n\n')}

${nav.join(' · ')}
`;
  await writeFile(new URL(`page-${pageIndex + 1}.md`, pagesDir), body);
}

// 4. Write prompts/README.md full index table
const useCaseLinks = useCases
  .map((uc) => `[${uc.label}](./use-cases/${uc.slug}.md)`)
  .join(' · ');
const pageLinks = Array.from({ length: pageCount }, (_, i) => `[Page ${i + 1}](./pages/page-${i + 1}.md)`).join(' · ');
const indexRows = entries.map((e, i) => {
  const t = titleFor(e).replaceAll('|', '\\|');
  return `| ${i + 1} | [${t}](./${e.slug}.json) | [${e.source.name}](${e.source.url}) | ${e.duration} | ${e.aspectRatio} | ${e.category} | [Play WebM](${e.media.video}) |`;
});
await writeFile(
  catalogIndexFile,
  `# All ${entries.length} Kling 4.5 Preview Prompts

[← Back to README](../README.md) · [Browse live gallery on BeatAPI](https://beatapi.io/kling-4-5-prompts) · [Use Kling 4.5 API](https://beatapi.io/kling-4.5-api)

**Browse by use case:** ${useCaseLinks}

**Browse visual pages:** ${pageLinks}

| # | Prompt | Creator | Duration | Ratio | Category | Video |
| --- | --- | --- | --- | --- | --- | --- |
${indexRows.join('\n')}
`,
);

// 5. Update README.md between markers
const rootUseCaseNav = useCases
  .map((uc) => `[${uc.label}](./prompts/use-cases/${uc.slug}.md)`)
  .join(' · ');
const featuredEntries = entries.slice(0, featuredCount);
const galleryMarkdown = [
  `**Browse by use case:** ${rootUseCaseNav}`,
  '',
  ...featuredEntries.map((entry, idx) => renderEntry(entry, idx, '###', '.')),
  '',
  `**Want more?** Browse all ${entries.length} playable Kling 4.5 Preview examples in the [complete index](./prompts/README.md) (${Array.from({ length: pageCount }, (_, i) => `[Page ${i + 1}](./prompts/pages/page-${i + 1}.md)`).join(' · ')}) or open the [live BeatAPI gallery](https://beatapi.io/kling-4-5-prompts).`,
].join('\n');

const startIdx = readme.indexOf(startMarker);
const endIdx = readme.indexOf(endMarker);
if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
  throw new Error('README.md is missing gallery markers');
}
const updatedReadme =
  readme.slice(0, startIdx + startMarker.length) +
  '\n\n' +
  galleryMarkdown +
  '\n\n' +
  readme.slice(endIdx);
await writeFile(readmeFile, updatedReadme);

// 6. Write README.zh-CN.md
const zhRows = entries.map((e, i) => {
  const titleZh = (e.title?.zh || titleFor(e)).replaceAll('|', '\\|');
  return `| ${i + 1} | [${titleZh}](./prompts/${e.slug}.json) | [${e.source.name}](${e.source.url}) | ${e.duration} | ${e.aspectRatio} | [播放 WebM](${e.media.video}) |`;
});
await writeFile(
  zhReadmeFile,
  `<p align="center">
  <img src="./assets/readme-hero.webp" alt="Kling 4.5 Preview 提示词画廊 · BeatAPI" width="100%" />
</p>

# Awesome Kling 4.5 Prompts（中文说明）

由 [BeatAPI](https://beatapi.io) 维护的 **Kling 4.5 Preview** 开源视频提示词目录。全部案例均来自 Kling 4.5 Preview 官方提前体验（Early Access）与 2026-12-14 正式发布后的纯 Kling 4.5 Preview 创作者原帖，保留原作者完整提示词（中/英/日原词）与原片音轨 WebM 视频，不含 Kling 4.0 / 3.0 或多模型分屏视频。

**[打开 Kling 4.5 提示词画廊](https://beatapi.io/zh/kling-4-5-prompts)** ·
**[通过 API 调用 Kling 4.5](https://beatapi.io/zh/kling-4.5-api)** ·
**[English README](./README.md)** ·
**[提交 Prompt](https://github.com/BeatAPI/awesome-kling-4-5-prompts/issues/new?template=prompt.yml)**

## 核心亮点与使用建议

- **45 秒单次连续多镜**：支持最长 45 秒一镜到底与多镜头分镜脚本；
- **480p Draft Mode 降本迭代**：在 BeatAPI 上先用 480p 草稿模式（8 秒 \`$0.392\`）低成本试节奏与运镜，满意后再一键升级同镜头至 1080p 成片（8 秒 \`$1.2608\`）；
- **原生多语音频与口型同步**：支持 18+ 种语言的配乐、拟音与对白，本仓库保留每条原片音轨；
- **API 5,000 字符上限提示**：仓库完整保留原作者超长脚本供拆解学习；**Kling 4.5 Preview API 单次 prompt 上限为 5,000 字符**，直接调用前请精简或按镜头分段。

延伸阅读：[Kling 4.5 Preview 全面评测与定价指南](https://beatapi.io/blog/what-is-kling-4-5-preview) · [Kling 4.5 Preview vs HappyWan 深度对比](https://beatapi.io/blog/kling-4-5-preview-vs-happywan)

## 按场景浏览

[故事与短片 Stories & Films](./prompts/use-cases/stories-films.md) ·
[动作与奇幻 Action & Fantasy](./prompts/use-cases/action-fantasy.md) ·
[广告与产品 Ads & Products](./prompts/use-cases/ads-products.md) ·
[音乐与表演 Music & Performance](./prompts/use-cases/music-performance.md) ·
[Vlog 与社媒 Vlog & Social](./prompts/use-cases/vlog-social.md)

## 完整目录（共 ${entries.length} 条）

| # | 案例 | 原作者 | 时长 | 画幅 | 视频 |
| --- | --- | --- | --- | --- | --- |
${zhRows.join('\n')}

## BeatAPI Kling 4.5 开源生态

- [kling-4-5-api](https://github.com/BeatAPI/kling-4-5-api) · [kling-4-5-mcp](https://github.com/BeatAPI/kling-4-5-mcp) · [kling-4-5-comfyui](https://github.com/BeatAPI/kling-4-5-comfyui) · [n8n-nodes-kling-4-5](https://github.com/BeatAPI/n8n-nodes-kling-4-5)
`,
);

console.log(`Built README.md (featured ${featuredEntries.length}/${entries.length}), README.zh-CN.md, 5 use-case pages, ${categoryNames.length} category pages, ${pageCount} paginated pages.`);
