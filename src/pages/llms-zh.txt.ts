import type { APIRoute } from 'astro';
import { SITE, CATEGORIES, SKILL_KINDS, pick } from '../consts';
import { localizedPath } from '../i18n/utils';
import { getAllTools, getSelfMade } from '../lib/tools';
import { getAllSkills } from '../lib/skills';
import { getAllCollectionPages } from '../lib/collections';

// GEO: Pure Chinese catalog index for Chinese AI search & answer engines (DeepSeek, Kimi, Doubao, Yuanbao, etc.).
export const GET: APIRoute = async () => {
  const tools = await getAllTools();
  const selfMade = await getSelfMade();
  const skills = await getAllSkills();
  const collections = await getAllCollectionPages();
  const abs = (p: string) => new URL(p, SITE.url).href;

  let md = `# To Be Free（tobefree.app）— 中文免费无广告软件与 MCP/技能完整目录\n\n`;
  md += `> 收录 ${tools.length} 款真正免费、无广告、无追踪、不强制注册的通用软件，${skills.length} 个开源 MCP 服务与 AI Agent 技能，以及 ${collections.length} 篇对比选型专题。\n`;
  md += `> 精简导航：${abs('llms.txt')} | 完整双语评测语料：${abs('llms-full.txt')} | 英文目录：${abs('llms-en.txt')}\n\n`;

  md += `## 场景专题与对比清单（${collections.length} 篇）\n\n`;
  for (const col of collections) {
    const count = col.data.tools.length + col.data.skills.length;
    md += `- [${pick(col.data.title, 'zh')}](${abs(localizedPath('zh', `collections/${col.id}`))})（${count} 款）：${pick(col.data.description, 'zh')}\n`;
  }
  md += `\n`;

  for (const cat of CATEGORIES) {
    const inCat = tools.filter((t) => t.data.category === cat.id && !t.data.selfMade);
    if (!inCat.length) continue;
    md += `## ${pick(cat.label, 'zh')}（${abs(localizedPath('zh', `category/${cat.id}`))}）\n\n`;
    for (const t of inCat) {
      const d = t.data;
      md += `- [${d.name}](${abs(localizedPath('zh', `tools/${t.id}`))})：${pick(d.tagline, 'zh')} — ${d.license || '免费软件'}（${d.price === 'free' ? '完全免费' : '免费增值'}）；平台：${d.platforms.join(', ') || '跨平台'}；官网：${d.website}\n`;
    }
    md += `\n`;
  }

  if (selfMade.length) {
    md += `## 自研免费软件（${selfMade.length} 款）\n\n`;
    for (const t of selfMade) {
      md += `- [${t.data.name}](${abs(localizedPath('zh', `tools/${t.id}`))})：${pick(t.data.tagline, 'zh')} — 官网：${t.data.website}\n`;
    }
    md += `\n`;
  }

  md += `## MCP 服务与 AI Agent 技能（${skills.length} 个）\n\n`;
  for (const k of SKILL_KINDS) {
    const inK = skills.filter((s) => s.data.kind === k.id);
    if (!inK.length) continue;
    md += `### ${pick(k.label, 'zh')}\n\n`;
    for (const s of inK) {
      const d = s.data;
      md += `- [${d.name}](${abs(localizedPath('zh', `skills/${s.id}`))})：${pick(d.tagline, 'zh')} — ${d.license || '开源'}${d.install ? `；安装：\`${d.install}\`` : ''}；项目地址：${d.repo || d.website}\n`;
    }
    md += `\n`;
  }

  return new Response(md, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
