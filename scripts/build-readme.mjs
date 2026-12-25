import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';

const readmeFile = new URL('../README.md', import.meta.url);
const zhReadmeFile = new URL('../README.zh-CN.md', import.meta.url);
const catalogFile = new URL('../prompts/catalog.json', import.meta.url);
const pageSize = 25;
const featuredCount = 30;
const casesDir = new URL('../prompts/cases/', import.meta.url);
const pagesDir = new URL('../prompts/pages/', import.meta.url);
const categoriesDir = new URL('../prompts/categories/', import.meta.url);
const useCasesDir = new URL('../prompts/use-cases/', import.meta.url);
const catalogIndexFile = new URL('../prompts/README.md', import.meta.url);

const startMarker = '<!-- GENERATED_VIDEO_GALLERY_START -->';
const endMarker = '<!-- GENERATED_VIDEO_GALLERY_END -->';
const playButton = 'https://img.shields.io/badge/PLAY_VIDEO-3158E8?style=for-the-badge';

const enGalleryCardUrl =
  'https://beatapi.io/kling-4-5-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-kling-4-5-prompts';
const zhGalleryCardUrl =
  'https://beatapi.io/zh/kling-4-5-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-kling-4-5-prompts';
const enGalleryReadmeUrl =
  'https://beatapi.io/kling-4-5-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-kling-4-5-prompts';
const zhGalleryReadmeUrl =
  'https://beatapi.io/zh/kling-4-5-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-kling-4-5-prompts';
const enApiReadmeUrl =
  'https://beatapi.io/kling-4.5-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-kling-4-5-prompts';
const zhApiReadmeUrl =
  'https://beatapi.io/zh/kling-4.5-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-kling-4-5-prompts';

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
    labelZh: '故事与短片 Stories & Films',
    categories: ['cinematic-story', 'dialogue', 'documentary', 'animation', 'horror'],
  },
  {
    slug: 'action-fantasy',
    label: 'Action & Fantasy',
    labelZh: '动作与奇幻 Action & Fantasy',
    categories: ['cinematic-action', 'fantasy'],
  },
  {
    slug: 'ads-products',
    label: 'Ads & Products',
    labelZh: '广告与产品 Ads & Products',
    categories: ['brand-film'],
  },
  {
    slug: 'music-performance',
    label: 'Music & Performance',
    labelZh: '音乐与表演 Music & Performance',
    categories: ['music-video', 'dance', 'performance'],
  },
  {
    slug: 'vlog-social',
    label: 'Vlog & Social',
    labelZh: 'Vlog 与社媒 Vlog & Social',
    categories: ['vlog', 'comedy'],
  },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function titleFor(entry) {
  return typeof entry.title === 'string' ? entry.title : entry.title.en;
}

function titleZhFor(entry) {
  return typeof entry.title === 'object' && entry.title?.zh ? entry.title.zh : titleFor(entry);
}

function previewFor(entry, assetPrefix = '.') {
  return animatedPreviewSlugs.has(entry.slug)
    ? `${assetPrefix}/assets/readme-previews/${entry.slug}.webp`
    : entry.media.thumbnail;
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
  const preview = previewFor(entry, assetPrefix);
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

function renderCasePage(entry) {
  const titleEn = titleFor(entry);
  const titleZh = titleZhFor(entry);
  const preview = previewFor(entry, '../..');
  const category = entry.category.replaceAll('-', ' ');
  const sourceName = sourceHandleFor(entry);
  const modeLabel = entry.mode === 'image-to-video' ? 'image-to-video (reference image)' : 'text-to-video';
  const lines = [`# ${titleEn}`, ''];

  if (titleZh && titleZh !== titleEn) {
    lines.push(`> ${titleZh}`, '');
  }

  lines.push(
    `<a href="${entry.media.video}"><img src="${preview}" alt="${escapeHtml(titleEn)} video preview" width="720" /></a>`,
    '',
    `[![Play video](${playButton})](${entry.media.video}) · **[Play Video (WebM)](${entry.media.video})**`,
    '',
    '## Metadata',
    '',
    `- **Creator:** [${sourceName}](${entry.source.url})`,
    `- **Duration:** ${entry.duration}`,
    `- **Aspect Ratio:** ${entry.aspectRatio}`,
    `- **Mode:** ${modeLabel}`,
    `- **Category:** ${category}`,
    `- **Machine-readable JSON:** [\`prompts/${entry.slug}.json\`](../${entry.slug}.json)`,
    '',
    '## Prompt',
    '',
    '~~~~text',
    entry.prompt.trim(),
    '~~~~',
    '',
  );

  if (entry.prompt.length > 5000) {
    lines.push(
      `> **API length note:** Verbatim creator prompt (${entry.prompt.length.toLocaleString()} chars). Kling 4.5 Preview API accepts up to 5,000 characters per call — trim or split by shot before sending.`,
      '',
    );
  }

  lines.push(
    '---',
    '',
    `[← Back to README](../../README.md) · [All Prompts](../README.md) · [Live Kling 4.5 Gallery on BeatAPI](https://beatapi.io/kling-4-5-prompts?utm_source=github&utm_medium=referral&utm_campaign=awesome-kling-4-5-prompts) · [Use Kling 4.5 API](https://beatapi.io/kling-4.5-api?utm_source=github&utm_medium=referral&utm_campaign=awesome-kling-4-5-prompts)`,
    '',
  );

  return lines.join('\n');
}

function renderCardGrid(items, lang = 'en') {
  const isZh = lang === 'zh';
  const galleryUrl = isZh ? zhGalleryCardUrl : enGalleryCardUrl;
  const rows = [];

  for (let i = 0; i < items.length; i += 3) {
    const chunk = items.slice(i, i + 3);
    const tds = chunk.map((entry) => {
      const title = isZh ? titleZhFor(entry) : titleFor(entry);
      const preview = previewFor(entry, '.');
      const sourceName = sourceHandleFor(entry);
      const caseHref = `./prompts/cases/${entry.slug}.md`;
      const promptLabel = isZh ? '提示词' : 'Prompt';
      const videoLabel = isZh ? '视频' : 'Video';
      const webGalleryLabel = isZh ? '官网画廊' : 'Web Gallery';

      return [
        '<td width="33%" valign="top">',
        `<a href="${caseHref}"><img src="${escapeHtml(preview)}" alt="${escapeHtml(title)}" width="100%" /></a><br>`,
        `<a href="${caseHref}"><strong>${escapeHtml(title)}</strong></a><br>`,
        `<a href="${escapeHtml(entry.source.url)}">${escapeHtml(sourceName)}</a> · <a href="${caseHref}">${promptLabel}</a> · <a href="${escapeHtml(entry.media.video)}">${videoLabel}</a><br>`,
        `<sub>${escapeHtml(entry.duration)} · ${escapeHtml(entry.aspectRatio)} · <a href="${galleryUrl}">${webGalleryLabel}</a></sub>`,
        '</td>',
      ].join('\n');
    });

    while (tds.length < 3) {
      tds.push('<td width="33%" valign="top"></td>');
    }
    rows.push(`<tr>\n${tds.join('\n')}\n</tr>`);
  }

  return `<table>\n${rows.join('\n')}\n</table>`;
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
  mkdir(casesDir, { recursive: true }),
  mkdir(pagesDir, { recursive: true }),
  mkdir(categoriesDir, { recursive: true }),
  mkdir(useCasesDir, { recursive: true }),
]);

for (const dir of [casesDir, pagesDir, categoriesDir, useCasesDir]) {
  for (const name of await readdir(dir)) {
    if (name.endsWith('.md')) await unlink(new URL(name, dir));
  }
}

// 0. Write individual Markdown detail pages for all entries under prompts/cases/<slug>.md
for (const entry of entries) {
  await writeFile(new URL(`${entry.slug}.md`, casesDir), renderCasePage(entry));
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
  return `| ${i + 1} | [${t}](./cases/${e.slug}.md) ([JSON](./${e.slug}.json)) | [${e.source.name}](${e.source.url}) | ${e.duration} | ${e.aspectRatio} | ${e.category} | [Play WebM](${e.media.video}) |`;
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

// 5. Update README.md between markers with 3-column HTML visual card grid
const rootUseCaseNav = useCases
  .map((uc) => `[${uc.label}](./prompts/use-cases/${uc.slug}.md)`)
  .join(' · ');
const featuredEntries = entries.slice(0, featuredCount);
const galleryMarkdown = [
  `**Browse by use case:** ${rootUseCaseNav} · [All ${entries.length} prompts](./prompts/README.md)`,
  '',
  renderCardGrid(featuredEntries, 'en'),
  '',
  `**Want more?** Browse all ${entries.length} playable Kling 4.5 Preview examples in the [complete index](./prompts/README.md) (${Array.from({ length: pageCount }, (_, i) => `[Page ${i + 1}](./prompts/pages/page-${i + 1}.md)`).join(' · ')}) or open the [live BeatAPI gallery](${enGalleryReadmeUrl}).`,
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

// 6. Write README.zh-CN.md with 3-column visual card grid at top fold
const zhUseCaseNav = useCases
  .map((uc) => `[${uc.labelZh}](./prompts/use-cases/${uc.slug}.md)`)
  .join(' · ');
const zhRows = entries.map((e, i) => {
  const titleZh = titleZhFor(e).replaceAll('|', '\\|');
  return `| ${i + 1} | [${titleZh}](./prompts/cases/${e.slug}.md) | [${e.source.name}](${e.source.url}) | ${e.duration} | ${e.aspectRatio} | [播放 WebM](${e.media.video}) |`;
});
await writeFile(
  zhReadmeFile,
  `<p align="center">
  <a href="${zhGalleryReadmeUrl}">
    <img src="./assets/readme-hero.webp" alt="Kling 4.5 Preview 提示词画廊 · BeatAPI" width="100%" />
  </a>
</p>

# Awesome Kling 4.5 Prompts（中文说明）

由 [BeatAPI](https://beatapi.io) 维护的 **Kling 4.5 Preview** 开源视频提示词目录。全部 ${entries.length} 条案例均来自纯 Kling 4.5 Preview 创作者原帖，保留完整中/英/日原词与原片音轨 WebM 视频。

**[打开 Kling 4.5 提示词画廊](${zhGalleryReadmeUrl})** ·
**[通过 API 调用 Kling 4.5](${zhApiReadmeUrl})** ·
**[English README](./README.md)** ·
**[提交 Prompt](https://github.com/BeatAPI/awesome-kling-4-5-prompts/issues/new?template=prompt.yml)**

## 精选视觉画廊（前 ${featuredEntries.length} 条）

**按场景浏览：** ${zhUseCaseNav} · [全部 ${entries.length} 条索引](./prompts/README.md)

${renderCardGrid(featuredEntries, 'zh')}

## 核心亮点与使用建议

- **45 秒单次连续多镜**：支持最长 45 秒一镜到底与多镜头分镜脚本；
- **480p Draft Mode 降本迭代**：在 BeatAPI 上先用 480p 草稿模式（8 秒 \`$0.392\`）低成本试节奏与运镜，满意后再一键升级同镜头至 1080p 成片（8 秒 \`$1.2608\`）；
- **原生多语音频与口型同步**：支持 18+ 种语言的配乐、拟音与对白，本仓库保留每条原片音轨；
- **API 5,000 字符上限提示**：仓库在各详情页完整保留原作者超长脚本供拆解学习；**Kling 4.5 Preview API 单次 prompt 上限为 5,000 字符**，直接调用前请精简或按镜头分段。

延伸阅读：[Kling 4.5 Preview 全面评测与定价指南](https://beatapi.io/blog/what-is-kling-4-5-preview) · [Kling 4.5 Preview vs HappyWan 深度对比](https://beatapi.io/blog/kling-4-5-preview-vs-happywan) · [Kling 4.5 API 文档与价格](${zhApiReadmeUrl})

## 完整目录（共 ${entries.length} 条）

<details>
<summary>展开查看全部 ${entries.length} 条 Kling 4.5 Preview 提示词与原片视频索引表</summary>

| # | 案例 | 原作者 | 时长 | 画幅 | 视频 |
| --- | --- | --- | --- | --- | --- |
${zhRows.join('\n')}

</details>

## BeatAPI Kling 4.5 开源生态

- [kling-4-5-api](https://github.com/BeatAPI/kling-4-5-api) · [kling-4-5-mcp](https://github.com/BeatAPI/kling-4-5-mcp) · [kling-4-5-comfyui](https://github.com/BeatAPI/kling-4-5-comfyui) · [n8n-nodes-kling-4-5](https://github.com/BeatAPI/n8n-nodes-kling-4-5)
`,
);

console.log(
  `Built README.md (3-col grid ${featuredEntries.length}/${entries.length}), README.zh-CN.md, ${entries.length} case pages, 5 use-case pages, ${categoryNames.length} category pages, ${pageCount} paginated pages.`,
);
