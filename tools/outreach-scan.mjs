#!/usr/bin/env node
/**
 * Scan all GitHub-hosted tools & skills in To Be Free, query GitHub GraphQL API
 * for maintainer metadata (stars, recent activity, public email, X/Twitter, Discussions),
 * rank indie/active maintainers, and generate ready-to-use local outreach files in .outreach/.
 *
 * Usage:
 *   npm run outreach
 *   node tools/outreach-scan.mjs --top 30
 *
 * Auth:
 *   Uses GITHUB_TOKEN env var, or falls back to `gh auth token`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import yaml from 'js-yaml';

const ROOT = process.cwd();
const SITE_URL = 'https://tobefree.app';
const SITE_REPO = 'https://github.com/zhitongblog/tobefree';
const OUT_DIR = path.join(ROOT, '.outreach');

const args = process.argv.slice(2);
const topIdx = args.indexOf('--top');
const TOP_EMAILS = topIdx !== -1 && args[topIdx + 1] ? Number(args[topIdx + 1]) || 30 : 30;

function getGitHubToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  try {
    return execSync('gh auth token', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function readYamlDir(sub) {
  const dir = path.join(ROOT, 'src', 'data', sub);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => {
      const slug = f.replace(/\.yaml$/, '');
      const data = yaml.load(fs.readFileSync(path.join(dir, f), 'utf8'));
      return { slug, data };
    });
}

function parseGitHubRepo(url) {
  if (!url || typeof url !== 'string') return null;
  const m = url.match(/^https?:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:[/?#].*)?$/i);
  if (!m) return null;
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, '');
  return { owner, repo, key: `${owner.toLowerCase()}/${repo.toLowerCase()}` };
}

function pickStr(val, lang) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  return val[lang] || val.en || val.zh || '';
}

function csvEscape(v) {
  const s = v == null ? '' : String(v);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function daysSince(iso) {
  if (!iso) return 9999;
  const diff = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

function looksChineseAuthor(meta) {
  const loc = (meta.ownerLocation || '').toLowerCase();
  const ownerName = meta.ownerName || '';
  if (/[\u4e00-\u9fff]/.test(ownerName)) return true;
  if (/(china|beijing|shanghai|hangzhou|shenzhen|guangzhou|chengdu|nanjing|suzhou|wuhan|taiwan|hong kong|中国|北京|上海|杭州|深圳|成都|广州)/i.test(loc)) {
    return true;
  }
  return false;
}

async function fetchBatch(token, batch) {
  const fragments = batch.map((item, idx) => {
    const owner = JSON.stringify(item.gh.owner);
    const repo = JSON.stringify(item.gh.repo);
    return `
      r${idx}: repository(owner: ${owner}, name: ${repo}) {
        nameWithOwner
        stargazerCount
        pushedAt
        isArchived
        isFork
        hasDiscussionsEnabled
        url
        discussionCategories(first: 10) {
          nodes { name slug }
        }
        owner {
          __typename
          login
          url
          ... on User {
            name
            email
            twitterUsername
            websiteUrl
            location
            bio
          }
          ... on Organization {
            name
            email
            twitterUsername
            websiteUrl
            location
          }
        }
      }`;
  });

  const query = `query { ${fragments.join('\n')} }`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'tobefree-outreach-scanner',
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${text.slice(0, 300)}`);
  }

  const json = await res.json();
  const data = json.data || {};
  return batch.map((item, idx) => ({ item, repoData: data[`r${idx}`] || null }));
}

function scoreCandidate(entry, meta) {
  if (meta.isArchived) return -100;
  let score = 0;

  // Star sweet spot: indie & growing projects care most about quality directory features
  const s = meta.stars;
  if (s >= 100 && s <= 5000) score += 35;
  else if ((s >= 50 && s < 100) || (s > 5000 && s <= 15000)) score += 22;
  else if ((s >= 20 && s < 50) || (s > 15000 && s <= 30000)) score += 10;
  else if (s > 30000) score -= 10; // giant repos rarely reply to cold outreach

  // Individual maintainer vs org
  if (meta.ownerType === 'User') score += 24;
  else score += 6;

  // Freshness
  const days = daysSince(meta.pushedAt);
  if (days <= 30) score += 20;
  else if (days <= 90) score += 14;
  else if (days <= 180) score += 6;
  else if (days > 365) score -= 12;

  // Direct contactability
  if (meta.email) score += 18;
  if (meta.twitter) score += 15;
  if (meta.hasDiscussions) score += 8;

  // Skill / MCP devs are extra active on X & GitHub right now
  if (entry.kind === 'skill') score += 10;

  // Included in comparison collection(s) = much stronger outreach hook
  if (entry.collections.length > 0) score += 10;

  // Recently added to To Be Free
  if (entry.added >= '2026-10-01') score += 5;

  return score;
}

function recommendChannel(meta) {
  const channels = [];
  if (meta.twitter) channels.push(`X (@${meta.twitter})`);
  if (meta.email) channels.push('Email');
  if (meta.hasDiscussions) channels.push('GitHub Discussions');
  return channels.length ? channels.join(' + ') : 'Website/Manual';
}

function buildEmailDraft(row) {
  const { entry, meta } = row;
  const col = entry.collections[0];
  const enUrl = `${SITE_URL}/en/${entry.kind === 'tool' ? 'tools' : 'skills'}/${entry.slug}/`;
  const zhUrl = `${SITE_URL}/zh/${entry.kind === 'tool' ? 'tools' : 'skills'}/${entry.slug}/`;
  const yamlPath = `src/data/${entry.kind === 'tool' ? 'tools' : 'skills'}/${entry.slug}.yaml`;
  const editUrl = `${SITE_REPO}/edit/main/${yamlPath}`;
  const greetingName = meta.ownerName || meta.ownerLogin || 'there';
  const isZh = looksChineseAuthor(meta);

  if (isZh) {
    const colLine = col
      ? `，并收录进了我们的专题对比指南《[${col.titleZh}](${SITE_URL}/zh/collections/${col.slug}/)》`
      : '';
    return {
      lang: 'zh',
      subject: `我们把 ${entry.name} 收录进了 To Be Free（免费无广告开源软件目录）`,
      body: [
        `${greetingName} 你好，`,
        ``,
        `很喜欢你做的 **${entry.name}**（${entry.taglineZh}）。`,
        ``,
        `我维护着一个纯静态、零广告、零追踪的中英双语开源免费软件目录 **To Be Free**（tobefree.app）。最近我们为 ${entry.name} 整理了中英双语专属介绍与真实评测页${colLine}：`,
        `- 中文页：${zhUrl}`,
        `- 英文页：${enUrl}`,
        ``,
        `方便的话欢迎瞄一眼——如果描述、优缺点或官方链接有任何过时或不准确的地方，直接回复这封邮件，或者直接点这里改 YAML（${editUrl}），我马上更新。`,
        ``,
        `（完全自愿）如果想在 README 里向用户展示项目通过了「真免费 · 无广告 · 零追踪」核验，详情页右侧有一枚纯静态零追踪 SVG 徽章可以一键复制：`,
        `[![Listed on To Be Free](https://tobefree.app/badge-compact.svg)](${zhUrl})`,
        ``,
        `如果你转发或在 README 放了徽章，告诉我一声，我直接帮你和 ${entry.name} 加上支持者致谢墙（不用自己去填表）。`,
        ``,
        `感谢你做出这么干净好用的开源工具！`,
        `— To Be Free 站长`,
      ].join('\n'),
    };
  }

  const colLineEn = col
    ? ` and included it in our comparison guide "${col.titleEn}" (${SITE_URL}/en/collections/${col.slug}/)`
    : '';
  return {
    lang: 'en',
    subject: `Featured ${entry.name} on To Be Free (EN/ZH ad-free OSS directory)`,
    body: [
      `Hi ${greetingName},`,
      ``,
      `Really appreciate your work on ${entry.name} — ${entry.taglineEn}.`,
      ``,
      `I maintain To Be Free (tobefree.app), an open-source, zero-tracking, bilingual (English & Chinese) directory of genuinely free, ad-free software and MCP/Agent tools. I recently created a bilingual review page for ${entry.name}${colLineEn}:`,
      `- English: ${enUrl}`,
      `- Chinese: ${zhUrl}`,
      ``,
      `Whenever you have a minute, could you check if everything looks accurate? If any link, license, or tradeoff note is outdated, just reply here or edit the YAML directly (${editUrl}) and I'll update it right away.`,
      ``,
      `(Totally optional) If you'd like to show users that ${entry.name} passed our "Free · Ad-Free · No Tracking" bar, there's a zero-tracking SVG badge on the listing page you're welcome to add to your README:`,
      `[![Listed on To Be Free](https://tobefree.app/badge-compact.svg)](${enUrl})`,
      ``,
      `If you ever share the page or add the badge, just let me know and I'll happily add you to our Supporters Wall directly.`,
      ``,
      `Thanks for building clean, open software!`,
      `— To Be Free`,
    ].join('\n'),
  };
}

function buildDiscussionDraft(row) {
  const { entry, meta } = row;
  const col = entry.collections[0];
  const enUrl = `${SITE_URL}/en/${entry.kind === 'tool' ? 'tools' : 'skills'}/${entry.slug}/`;
  const zhUrl = `${SITE_URL}/zh/${entry.kind === 'tool' ? 'tools' : 'skills'}/${entry.slug}/`;
  const yamlPath = `src/data/${entry.kind === 'tool' ? 'tools' : 'skills'}/${entry.slug}.yaml`;
  const editUrl = `${SITE_REPO}/edit/main/${yamlPath}`;
  const isZh = looksChineseAuthor(meta);

  if (isZh) {
    return {
      title: `分享：已将 ${entry.name} 收录进开源无广告免费工具目录 To Be Free（欢迎维护者纠错）`,
      body: [
        `大家好！最近在维护纯静态、零追踪的中英双语开源软件目录 [To Be Free](https://tobefree.app/zh/)，已经把 **${entry.name}** 整理了中英双语评测页${col ? `，并加入专题《[${col.titleZh}](${SITE_URL}/zh/collections/${col.slug}/)》` : ''}：`,
        ``,
        `- 中文详情页：${zhUrl}`,
        `- 英文详情页：${enUrl}`,
        ``,
        `发在 Discussions 里主要是想请作者或社区朋友帮忙把关：如果我们在功能边界、平台支持或安装命令上写得有偏差，欢迎直接回复指正，或点 [这里提交 YAML 修正](${editUrl})，感谢！`,
      ].join('\n'),
    };
  }

  return {
    title: `Listed ${entry.name} on To Be Free (bilingual EN/ZH ad-free directory) — feedback welcome`,
    body: [
      `Hi folks! I maintain [To Be Free](https://tobefree.app/en/), a static, open-source, zero-tracking bilingual (EN/ZH) directory of genuinely free, ad-free software and MCP/Agent tools.`,
      ``,
      `We recently added **${entry.name}** with honest notes in both English and Chinese${col ? ` and featured it in our [${col.titleEn}](${SITE_URL}/en/collections/${col.slug}/) guide` : ''}:`,
      `- EN: ${enUrl}`,
      `- ZH: ${zhUrl}`,
      ``,
      `Posting here in Discussions so maintainers or users can flag anything outdated or inaccurate — feel free to reply here or [edit the YAML directly](${editUrl}). Thanks for building ${entry.name}!`,
    ].join('\n'),
  };
}

async function main() {
  const token = getGitHubToken();
  if (!token) {
    console.error('❌ Missing GitHub token. Run `gh auth login` or set GITHUB_TOKEN env var.');
    process.exit(1);
  }

  // 1. Load collections index
  const collections = readYamlDir('collections');
  const toolToCols = new Map();
  const skillToCols = new Map();
  const colBySlug = new Map();

  for (const { slug, data } of collections) {
    if (!data) continue;
    const colInfo = {
      slug,
      titleZh: pickStr(data.title, 'zh'),
      titleEn: pickStr(data.title, 'en'),
    };
    colBySlug.set(slug, colInfo);
    for (const t of data.tools || []) {
      if (!toolToCols.has(t)) toolToCols.set(t, []);
      toolToCols.get(t).push(colInfo);
    }
    for (const s of data.skills || []) {
      if (!skillToCols.has(s)) skillToCols.set(s, []);
      skillToCols.get(s).push(colInfo);
    }
  }

  // 2. Load tools & skills with GitHub repo (excluding selfMade)
  const entries = [];
  const seenRepoKeys = new Set();

  for (const { slug, data } of readYamlDir('tools')) {
    if (!data || data.selfMade) continue;
    const gh = parseGitHubRepo(data.repo);
    if (!gh || seenRepoKeys.has(gh.key)) continue;
    seenRepoKeys.add(gh.key);
    entries.push({
      kind: 'tool',
      slug,
      name: data.name || slug,
      category: data.category || '',
      added: String(data.added || ''),
      repo: data.repo,
      website: data.website || '',
      taglineZh: pickStr(data.tagline, 'zh'),
      taglineEn: pickStr(data.tagline, 'en'),
      collections: toolToCols.get(slug) || [],
      gh,
    });
  }

  for (const { slug, data } of readYamlDir('skills')) {
    if (!data || data.selfMade) continue;
    const gh = parseGitHubRepo(data.repo);
    if (!gh || seenRepoKeys.has(gh.key)) continue;
    seenRepoKeys.add(gh.key);
    entries.push({
      kind: 'skill',
      slug,
      name: data.name || slug,
      category: data.kind || 'skill',
      added: String(data.added || ''),
      repo: data.repo,
      website: data.website || '',
      taglineZh: pickStr(data.tagline, 'zh'),
      taglineEn: pickStr(data.tagline, 'en'),
      collections: skillToCols.get(slug) || [],
      gh,
    });
  }

  console.log(`🔎 Found ${entries.length} unique GitHub repos across tools & skills. Querying GitHub GraphQL API...`);

  // 3. Batch fetch GraphQL metadata
  const BATCH_SIZE = 35;
  const enriched = [];
  let fetched = 0;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    const results = await fetchBatch(token, batch);
    for (const { item, repoData } of results) {
      if (!repoData || !repoData.owner) continue;
      const cats = (repoData.discussionCategories?.nodes || []).map((n) => n.name);
      const meta = {
        nameWithOwner: repoData.nameWithOwner,
        stars: repoData.stargazerCount ?? 0,
        pushedAt: repoData.pushedAt ? repoData.pushedAt.slice(0, 10) : '',
        isArchived: Boolean(repoData.isArchived),
        hasDiscussions: Boolean(repoData.hasDiscussionsEnabled),
        discussionCategories: cats,
        discussionUrl: repoData.hasDiscussionsEnabled ? `${repoData.url}/discussions` : '',
        ownerType: repoData.owner.__typename || '',
        ownerLogin: repoData.owner.login || '',
        ownerName: repoData.owner.name || '',
        ownerLocation: repoData.owner.location || '',
        email: (repoData.owner.email || '').trim(),
        twitter: (repoData.owner.twitterUsername || '').replace(/^@/, '').trim(),
        ownerWebsite: (repoData.owner.websiteUrl || '').trim(),
      };
      const score = scoreCandidate(item, meta);
      enriched.push({ entry: item, meta, score });
    }
    fetched += batch.length;
    process.stdout.write(`\r   Progress: ${fetched}/${entries.length}`);
  }
  console.log('\n✅ GraphQL scan complete.');

  // 4. Sort by score desc, then prefer sweet-spot stars
  const active = enriched
    .filter((r) => !r.meta.isArchived && r.score > 0)
    .sort((a, b) => b.score - a.score || b.meta.pushedAt.localeCompare(a.meta.pushedAt));

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 5. Write candidates.csv (UTF-8 BOM for Excel compatibility)
  const headers = [
    'rank',
    'score',
    'kind',
    'slug',
    'name',
    'stars',
    'pushed_at',
    'owner_type',
    'owner_login',
    'owner_name',
    'owner_location',
    'email',
    'twitter',
    'has_discussions',
    'discussion_url',
    'collections_count',
    'primary_collection_en',
    'primary_collection_zh',
    'recommended_channel',
    'repo',
    'en_url',
    'zh_url',
  ];

  const csvRows = [headers.join(',')];
  active.forEach((row, idx) => {
    const { entry, meta, score } = row;
    const col = entry.collections[0];
    const enUrl = `${SITE_URL}/en/${entry.kind === 'tool' ? 'tools' : 'skills'}/${entry.slug}/`;
    const zhUrl = `${SITE_URL}/zh/${entry.kind === 'tool' ? 'tools' : 'skills'}/${entry.slug}/`;
    csvRows.push(
      [
        idx + 1,
        score,
        entry.kind,
        entry.slug,
        entry.name,
        meta.stars,
        meta.pushedAt,
        meta.ownerType,
        meta.ownerLogin,
        meta.ownerName,
        meta.ownerLocation,
        meta.email,
        meta.twitter ? `@${meta.twitter}` : '',
        meta.hasDiscussions ? 'yes' : 'no',
        meta.discussionUrl,
        entry.collections.length,
        col ? col.titleEn : '',
        col ? col.titleZh : '',
        recommendChannel(meta),
        entry.repo,
        enUrl,
        zhUrl,
      ]
        .map(csvEscape)
        .join(','),
    );
  });
  fs.writeFileSync(path.join(OUT_DIR, 'candidates.csv'), '\uFEFF' + csvRows.join('\r\n'), 'utf8');

  // 6. Write top email drafts (dedupe by email so we never email the same author twice!)
  const emailSeen = new Set();
  const emailTargets = [];
  for (const row of active) {
    const em = row.meta.email.toLowerCase();
    if (!em || em.includes('noreply') || emailSeen.has(em)) continue;
    emailSeen.add(em);
    emailTargets.push(row);
    if (emailTargets.length >= TOP_EMAILS) break;
  }

  const emailMd = [
    `# To Be Free 开发者联动 · Top ${emailTargets.length} 邮件触达草稿`,
    ``,
    `> 自动生成时间：${new Date().toISOString().slice(0, 10)}`,
    `> 发送节奏建议：每天发 **8～12 封**，纯文本发送，不要群发抄送；收到回复或对方贴徽章后，主动提议帮对方直接加入 [支持者榜](${SITE_URL}/zh/supporters/)。`,
    ``,
    `---`,
    ``,
  ];

  emailTargets.forEach((row, idx) => {
    const draft = buildEmailDraft(row);
    const { entry, meta, score } = row;
    emailMd.push(
      `## ${idx + 1}. ${entry.name} (${entry.kind} · ⭐ ${meta.stars} · Score ${score})`,
      ``,
      `- **收件人**：\`${meta.email}\` (${meta.ownerName || meta.ownerLogin}${meta.ownerLocation ? ` · ${meta.ownerLocation}` : ''})`,
      `- **仓库**：${entry.repo}（最近更新：${meta.pushedAt}）`,
      meta.twitter ? `- **X 账号**：@${meta.twitter}` : `- **X 账号**：—`,
      `- **邮件标题**：\`${draft.subject}\``,
      ``,
      '```text',
      draft.body,
      '```',
      ``,
      `---`,
      ``,
    );
  });
  fs.writeFileSync(path.join(OUT_DIR, 'top-emails.md'), emailMd.join('\n'), 'utf8');

  // 7. Write Top 20 GitHub Discussions drafts (only repos with Discussions enabled, prefer indie & no email or high score)
  const discTargets = active
    .filter((r) => r.meta.hasDiscussions && r.meta.stars >= 50 && r.meta.stars <= 15000)
    .slice(0, 20);

  const discMd = [
    `# To Be Free 开发者联动 · Top ${discTargets.length} GitHub Discussions 互动草稿`,
    ``,
    `> 严守 GitHub 社区规范：**只在已开启 Discussions 的仓库的 \`Show and tell\` / \`General\` 板块发帖**，绝对不在 Issues 里发推广，也绝不未经同意提 PR 加徽章。`,
    ``,
    `---`,
    ``,
  ];

  discTargets.forEach((row, idx) => {
    const draft = buildDiscussionDraft(row);
    const { entry, meta, score } = row;
    discMd.push(
      `## ${idx + 1}. ${entry.name} (⭐ ${meta.stars} · Score ${score})`,
      ``,
      `- **Discussions 入口**：${meta.discussionUrl}`,
      `- **可选板块**：${meta.discussionCategories.join(' / ') || 'General'}`,
      `- **帖子标题**：\`${draft.title}\``,
      ``,
      '```markdown',
      draft.body,
      '```',
      ``,
      `---`,
      ``,
    );
  });
  fs.writeFileSync(path.join(OUT_DIR, 'top-discussions.md'), discMd.join('\n'), 'utf8');

  // 8. Write Collection-grouped @mention packs (for manual social outreach where multiple indie authors appear in one guide)
  const colMap = new Map();
  for (const row of active) {
    if (!row.meta.twitter || row.meta.stars > 25000) continue;
    for (const col of row.entry.collections) {
      if (!colMap.has(col.slug)) colMap.set(col.slug, { col, items: [] });
      const group = colMap.get(col.slug);
      if (!group.items.some((x) => x.meta.twitter.toLowerCase() === row.meta.twitter.toLowerCase())) {
        group.items.push(row);
      }
    }
  }
  const topColGroups = Array.from(colMap.values())
    .filter((g) => g.items.length >= 2)
    .sort((a, b) => b.items.length - a.items.length)
    .slice(0, 15);

  const socialMd = [
    `# To Be Free 按专题 @ 开发者互动素材（Top ${topColGroups.length} 专题）`,
    ``,
    `> 每次按一个对比专题分享干货，顺带礼貌 \`@\` 同专题的 3～5 位开源作者，配一张专题对比矩阵截图，开发者极易转发。`,
    ``,
    `---`,
    ``,
  ];

  topColGroups.forEach(({ col, items }, idx) => {
    const picked = items.slice(0, 5);
    const mentions = picked.map((r) => `- ${r.entry.name} by @${r.meta.twitter} (⭐ ${r.meta.stars})`).join('\n');
    const colUrlEn = `${SITE_URL}/en/collections/${col.slug}/`;
    const colUrlZh = `${SITE_URL}/zh/collections/${col.slug}/`;
    socialMd.push(
      `## ${idx + 1}. ${col.titleZh} / ${col.titleEn}（可 @ ${picked.length} 位作者）`,
      ``,
      `- 英文专题：${colUrlEn}`,
      `- 中文专题：${colUrlZh}`,
      ``,
      '```text',
      `Put together an ad-free, open-source comparison guide for ${col.titleEn} (with honest pros/cons & zero tracking):`,
      ``,
      mentions,
      ``,
      `Full side-by-side matrix & bilingual notes: ${colUrlEn}`,
      `Did we miss any great free tool in this space?`,
      '```',
      ``,
      `---`,
      ``,
    );
  });
  fs.writeFileSync(path.join(OUT_DIR, 'collection-mentions.md'), socialMd.join('\n'), 'utf8');

  // Summary
  const withEmail = active.filter((r) => r.meta.email && !r.meta.email.includes('noreply')).length;
  const withTwitter = active.filter((r) => r.meta.twitter).length;
  const withDisc = active.filter((r) => r.meta.hasDiscussions).length;
  const sweetSpot = active.filter((r) => r.meta.stars >= 50 && r.meta.stars <= 5000 && r.meta.ownerType === 'User').length;

  console.log('\n📊 Outreach Scan Summary:');
  console.log(`   - Active non-archived GitHub projects: ${active.length}`);
  console.log(`   - Indie sweet-spot (User + 50~5,000⭐): ${sweetSpot}`);
  console.log(`   - Public Email available:              ${withEmail}`);
  console.log(`   - Public X/Twitter handle available:   ${withTwitter}`);
  console.log(`   - GitHub Discussions enabled:          ${withDisc}`);
  console.log('\n📁 Generated local files (gitignored in .outreach/):');
  console.log(`   - ${path.relative(ROOT, path.join(OUT_DIR, 'candidates.csv'))}`);
  console.log(`   - ${path.relative(ROOT, path.join(OUT_DIR, 'top-emails.md'))}`);
  console.log(`   - ${path.relative(ROOT, path.join(OUT_DIR, 'top-discussions.md'))}`);
  console.log(`   - ${path.relative(ROOT, path.join(OUT_DIR, 'collection-mentions.md'))}`);
}

main().catch((err) => {
  console.error('❌ Outreach scan failed:', err);
  process.exit(1);
});
