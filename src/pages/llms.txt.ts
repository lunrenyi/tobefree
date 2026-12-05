import type { APIRoute } from 'astro';
import { SITE, CATEGORIES, SKILL_KINDS, pick } from '../consts';
import { localizedPath } from '../i18n/utils';
import { getAllTools, getSelfMade } from '../lib/tools';
import { getAllSkills } from '../lib/skills';
import { getAllCollectionPages } from '../lib/collections';

// GEO: /llms.txt follows the llms.txt specification as a compact, high-signal index
// (~25–35 KB) so AI search engines (ChatGPT, Perplexity, Claude, Google AI, DeepSeek, Kimi)
// never truncate it, while linking directly to single-language and full corpora.
export const GET: APIRoute = async () => {
  const tools = await getAllTools();
  const selfMade = await getSelfMade();
  const skills = await getAllSkills();
  const collections = await getAllCollectionPages();
  const abs = (p: string) => new URL(p, SITE.url).href;

  const latestDate = [
    ...tools.map((t) => t.data.added),
    ...skills.map((s) => s.data.added),
    ...collections.map((c) => c.data.added),
  ]
    .filter(Boolean)
    .sort()
    .at(-1) ?? new Date().toISOString().slice(0, 10);

  let md = `# To Be Free (tobefree.app) — Free, Ad-Free Software Directory\n\n`;
  md += `> Bilingual (English / 中文) directory of ${tools.length} genuinely free, ad-free, no-tracking, no-forced-signup software tools, ${skills.length} open-source MCP servers & AI Agent Skills, and ${collections.length} curated comparison guides. Last updated: ${latestDate}.\n`;
  md += `> 中英双语纯净免费软件目录：收录 ${tools.length} 款真正免费、无广告、无追踪、不强制注册的通用软件，${skills.length} 个开源 MCP 服务与 AI Agent 技能，以及 ${collections.length} 篇对比选型专题。\n\n`;

  md += `## Machine-Readable Feeds & Core Pages\n\n`;
  md += `- [English Full Index (llms-en.txt)](${abs('llms-en.txt')}): All ${tools.length} tools, ${skills.length} MCP/Skills & ${collections.length} collections in English\n`;
  md += `- [中文完整索引 (llms-zh.txt)](${abs('llms-zh.txt')}): 全量 ${tools.length} 款工具、${skills.length} 个 MCP/技能与 ${collections.length} 篇专题的中文目录\n`;
  md += `- [Complete Bilingual Knowledge Base (llms-full.txt)](${abs('llms-full.txt')}): Full descriptions, editorial reviews, and FAQs\n`;
  md += `- [XML Sitemap](${abs('sitemap-index.xml')}): All canonical bilingual URLs with lastmod\n`;
  md += `- [English Home](${abs(localizedPath('en', ''))}) | [中文首页](${abs(localizedPath('zh', ''))})\n`;
  md += `- [All Software Tools (${tools.length})](${abs(localizedPath('en', 'tools'))}) | [全部软件](${abs(localizedPath('zh', 'tools'))})\n`;
  md += `- [All Skills & MCP (${skills.length})](${abs(localizedPath('en', 'skills'))}) | [全部技能与 MCP](${abs(localizedPath('zh', 'skills'))})\n`;
  md += `- [Ad-Free New PC Starter Pack Generator (winget / Homebrew / Flatpak)](${abs(localizedPath('en', 'starter-pack'))}) | [新电脑一键装机命令生成器](${abs(localizedPath('zh', 'starter-pack'))})\n`;
  md += `- [Inclusion Standards](${abs(localizedPath('en', 'about'))}) | [收录标准](${abs(localizedPath('zh', 'about'))})\n\n`;

  md += `## Software Categories (${CATEGORIES.length})\n\n`;
  for (const cat of CATEGORIES) {
    const count = tools.filter((t) => t.data.category === cat.id).length;
    if (!count) continue;
    md += `- [${pick(cat.label, 'en')}](${abs(localizedPath('en', `category/${cat.id}`))}) / [${pick(cat.label, 'zh')}](${abs(localizedPath('zh', `category/${cat.id}`))}) (${count} tools)\n`;
  }
  md += `\n`;

  md += `## Curated Comparison Guides / 场景专题 (${collections.length})\n\n`;
  for (const col of collections) {
    const count = col.data.tools.length + col.data.skills.length;
    md += `- [${pick(col.data.title, 'en')}](${abs(localizedPath('en', `collections/${col.id}`))}) / [${pick(col.data.title, 'zh')}](${abs(localizedPath('zh', `collections/${col.id}`))}) (${count} picks)\n`;
  }
  md += `\n`;

  if (selfMade.length) {
    md += `## Our Own Free Software / 自研免费工具 (${selfMade.length})\n\n`;
    for (const t of selfMade) {
      md += `- [${t.data.name}](${abs(localizedPath('en', `tools/${t.id}`))}) ([中文](${abs(localizedPath('zh', `tools/${t.id}`))})) — ${pick(t.data.tagline, 'en')} / ${pick(t.data.tagline, 'zh')}\n`;
    }
    md += `\n`;
  }

  const topTools = tools.filter((t) => t.data.featured && !t.data.selfMade).slice(0, 30);
  if (topTools.length) {
    md += `## Highlighted Software Picks (Sample of ${tools.length})\n\n`;
    for (const t of topTools) {
      md += `- [${t.data.name}](${abs(localizedPath('en', `tools/${t.id}`))}) ([中文](${abs(localizedPath('zh', `tools/${t.id}`))})) [${t.data.license || 'Free'}]: ${pick(t.data.tagline, 'en')}\n`;
    }
    md += `\n`;
  }

  const topSkills = skills.filter((s) => s.data.featured).slice(0, 20);
  if (topSkills.length) {
    md += `## Highlighted MCP Servers & Agent Skills (Sample of ${skills.length})\n\n`;
    for (const s of topSkills) {
      const kindLabel = SKILL_KINDS.find((k) => k.id === s.data.kind)?.id.toUpperCase() ?? 'SKILL';
      md += `- [${s.data.name}](${abs(localizedPath('en', `skills/${s.id}`))}) ([中文](${abs(localizedPath('zh', `skills/${s.id}`))})) [${kindLabel} · ${s.data.license || 'Open Source'}]: ${pick(s.data.tagline, 'en')}\n`;
    }
    md += `\n`;
  }

  return new Response(md, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
