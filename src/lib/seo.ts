import type { CategoryId } from '../consts';

/**
 * Trim text cleanly for SERP <title> or <meta name="description"> without
 * chopping words in half. Preserves visible page copy untouched.
 */
export function trimSeoText(raw: string, maxChars: number, lang: 'zh' | 'en'): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (text.length <= maxChars) return text;

  const slice = text.slice(0, maxChars - 1);
  if (lang === 'zh') {
    // Prefer breaking at natural Chinese punctuation if near the end
    const punct = Math.max(
      slice.lastIndexOf('，'),
      slice.lastIndexOf('、'),
      slice.lastIndexOf('；'),
      slice.lastIndexOf('。'),
      slice.lastIndexOf('—'),
    );
    if (punct >= Math.floor(maxChars * 0.6)) {
      return slice.slice(0, punct).trim() + '…';
    }
    return slice.trim() + '…';
  }

  // English: break at word boundary
  const space = slice.lastIndexOf(' ');
  const cut = space >= Math.floor(maxChars * 0.6) ? slice.slice(0, space) : slice;
  return cut.replace(/[,;:\-–—]+$/, '').trim() + '…';
}

/**
 * Map internal category IDs to official Schema.org SoftwareApplication
 * applicationCategory values recognized by Google Rich Results.
 */
export const SCHEMA_APP_CATEGORY: Record<CategoryId, string> = {
  ai: 'DeveloperApplication',
  productivity: 'ProductivityApplication',
  creative: 'DesignApplication',
  media: 'MultimediaApplication',
  dev: 'DeveloperApplication',
  utility: 'UtilitiesApplication',
  privacy: 'SecurityApplication',
  office: 'BusinessApplication',
  browser: 'BrowserApplication',
  network: 'NetworkingApplication',
  chat: 'CommunicationApplication',
  remote: 'NetworkingApplication',
  selfhosted: 'DeveloperApplication',
  learning: 'EducationalApplication',
  cad: 'DesignApplication',
  finance: 'FinanceApplication',
  gaming: 'GameApplication',
};
