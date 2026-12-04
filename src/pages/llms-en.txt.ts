import type { APIRoute } from 'astro';
import { SITE, CATEGORIES, SKILL_KINDS, pick } from '../consts';
import { localizedPath } from '../i18n/utils';
import { getAllTools, getSelfMade } from '../lib/tools';
import { getAllSkills } from '../lib/skills';
import { getAllCollectionPages } from '../lib/collections';

// GEO: Pure English catalog index for English AI search & answer engines.
export const GET: APIRoute = async () => {
  const tools = await getAllTools();
  const selfMade = await getSelfMade();
  const skills = await getAllSkills();
  const collections = await getAllCollectionPages();
  const abs = (p: string) => new URL(p, SITE.url).href;

  let md = `# To Be Free (tobefree.app) — English Software & MCP/Skills Catalog\n\n`;
  md += `> ${tools.length} genuinely free, ad-free, no-tracking software tools, ${skills.length} open-source MCP servers & Agent Skills, and ${collections.length} curated comparison guides.\n`;
  md += `> Compact index: ${abs('llms.txt')} | Full reviews & FAQs: ${abs('llms-full.txt')} | Chinese index: ${abs('llms-zh.txt')}\n\n`;

  md += `## Curated Comparison Guides (${collections.length})\n\n`;
  for (const col of collections) {
    const count = col.data.tools.length + col.data.skills.length;
    md += `- [${pick(col.data.title, 'en')}](${abs(localizedPath('en', `collections/${col.id}`))}) (${count} picks): ${pick(col.data.description, 'en')}\n`;
  }
  md += `\n`;

  for (const cat of CATEGORIES) {
    const inCat = tools.filter((t) => t.data.category === cat.id && !t.data.selfMade);
    if (!inCat.length) continue;
    md += `## ${pick(cat.label, 'en')} (${abs(localizedPath('en', `category/${cat.id}`))})\n\n`;
    for (const t of inCat) {
      const d = t.data;
      md += `- [${d.name}](${abs(localizedPath('en', `tools/${t.id}`))}): ${pick(d.tagline, 'en')} — ${d.license || 'Freeware'} (${d.price}); Platforms: ${d.platforms.join(', ') || 'cross-platform'}; Official: ${d.website}\n`;
    }
    md += `\n`;
  }

  if (selfMade.length) {
    md += `## Made by To Be Free (${selfMade.length})\n\n`;
    for (const t of selfMade) {
      md += `- [${t.data.name}](${abs(localizedPath('en', `tools/${t.id}`))}): ${pick(t.data.tagline, 'en')} — Official: ${t.data.website}\n`;
    }
    md += `\n`;
  }

  md += `## MCP Servers & Agent Skills (${skills.length})\n\n`;
  for (const k of SKILL_KINDS) {
    const inK = skills.filter((s) => s.data.kind === k.id);
    if (!inK.length) continue;
    md += `### ${pick(k.label, 'en')}\n\n`;
    for (const s of inK) {
      const d = s.data;
      md += `- [${d.name}](${abs(localizedPath('en', `skills/${s.id}`))}): ${pick(d.tagline, 'en')} — ${d.license || 'Open Source'}${d.install ? `; Install: \`${d.install}\`` : ''}; Source: ${d.repo || d.website}\n`;
    }
    md += `\n`;
  }

  return new Response(md, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
