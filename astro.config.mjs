// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// NOTE: keep this URL in sync with SITE.url in src/consts.ts
const SITE_URL = 'https://tobefree.app';

/**
 * Extract a simple scalar string field from a YAML file without external type deps.
 * @param {string} raw
 * @param {string} key
 * @returns {string | undefined}
 */
function readScalar(raw, key) {
  const m = raw.match(new RegExp(`^${key}:\\s*['"]?([^'"\\r\\n]+)['"]?\\s*$`, 'm'));
  return m ? m[1].trim() : undefined;
}

/**
 * Extract a string list field (block or inline YAML array).
 * @param {string} raw
 * @param {string} key
 * @returns {string[]}
 */
function readList(raw, key) {
  const inline = raw.match(new RegExp(`^${key}:\\s*\\[([^\\]]*)\\]`, 'm'));
  if (inline) {
    return inline[1]
      .split(',')
      .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean);
  }
  const block = raw.match(new RegExp(`^${key}:\\s*\\r?\\n((?:[ \\t]+- .+\\r?\\n?)*)`, 'm'));
  if (!block) return [];
  return block[1]
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*-\s*/, '').trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

/**
 * Build a map of route path -> ISO lastmod string from src/data YAML files
 * so sitemap-0.xml exposes real freshness signals to Google & Bing.
 */
function buildLastmodMap() {
  /** @type {Map<string, string>} */
  const map = new Map();
  let siteLatest = '2026-07-05';
  /** @type {Map<string, string>} */
  const catLatest = new Map();

  /**
   * @param {string | undefined} cur
   * @param {string | undefined} next
   * @returns {string}
   */
  const bump = (cur, next) => {
    if (!cur) return next || siteLatest;
    return next && next > cur ? next : cur;
  };

  /**
   * @param {string} sub
   * @returns {Array<{ slug: string, raw: string }>}
   */
  const readDir = (sub) => {
    const dir = path.join(process.cwd(), 'src', 'data', sub);
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.yaml'))
      .map((f) => ({
        slug: f.replace(/\.yaml$/, ''),
        raw: fs.readFileSync(path.join(dir, f), 'utf8'),
      }));
  };

  /** @type {Map<string, string>} */
  const toolDate = new Map();
  for (const { slug, raw } of readDir('tools')) {
    const d = readScalar(raw, 'added') || siteLatest;
    const cat = readScalar(raw, 'category');
    toolDate.set(slug, d);
    siteLatest = bump(siteLatest, d);
    if (cat) catLatest.set(cat, bump(catLatest.get(cat), d));
    map.set(`/zh/tools/${slug}/`, d);
    map.set(`/en/tools/${slug}/`, d);
  }

  /** @type {Map<string, string>} */
  const skillDate = new Map();
  let skillsLatest = siteLatest;
  for (const { slug, raw } of readDir('skills')) {
    const d = readScalar(raw, 'added') || siteLatest;
    skillDate.set(slug, d);
    siteLatest = bump(siteLatest, d);
    skillsLatest = bump(skillsLatest, d);
    map.set(`/zh/skills/${slug}/`, d);
    map.set(`/en/skills/${slug}/`, d);
  }

  let colsLatest = siteLatest;
  for (const { slug, raw } of readDir('collections')) {
    let d = readScalar(raw, 'added') || siteLatest;
    for (const t of readList(raw, 'tools')) d = bump(d, toolDate.get(t));
    for (const s of readList(raw, 'skills')) d = bump(d, skillDate.get(s));
    colsLatest = bump(colsLatest, d);
    map.set(`/zh/collections/${slug}/`, d);
    map.set(`/en/collections/${slug}/`, d);
  }

  for (const [cat, d] of catLatest.entries()) {
    map.set(`/zh/category/${cat}/`, d);
    map.set(`/en/category/${cat}/`, d);
  }

  for (const lang of ['zh', 'en']) {
    map.set(`/${lang}/`, siteLatest);
    map.set(`/${lang}/tools/`, siteLatest);
    map.set(`/${lang}/skills/`, skillsLatest);
    map.set(`/${lang}/collections/`, colsLatest);
    map.set(`/${lang}/starter-pack/`, '2026-12-05');
  }

  return { map, siteLatest };
}

const { map: lastmodMap, siteLatest } = buildLastmodMap();

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'ignore',
  i18n: {
    locales: ['zh', 'en'],
    defaultLocale: 'zh',
    routing: {
      prefixDefaultLocale: true,
    },
  },
  integrations: [
    sitemap({
      filter: (page) => page !== `${SITE_URL}/` && page !== SITE_URL,
      i18n: {
        defaultLocale: 'zh',
        locales: {
          zh: 'zh-CN',
          en: 'en',
        },
      },
      serialize(item) {
        const pathname = new URL(item.url).pathname;
        const d = lastmodMap.get(pathname) || siteLatest;
        item.lastmod = new Date(`${d}T00:00:00.000Z`).toISOString();
        return item;
      },
    }),
  ],
  build: {
    inlineStylesheets: 'auto',
  },
});
