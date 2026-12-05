import type { LocalizedText } from '../consts';

export type StarterGroupId =
  | 'browser-privacy'
  | 'utilities'
  | 'office-notes'
  | 'media'
  | 'creative'
  | 'dev'
  | 'network'
  | 'ai';

export interface StarterGroup {
  id: StarterGroupId;
  icon: string;
  label: LocalizedText;
}

export const STARTER_GROUPS: StarterGroup[] = [
  { id: 'browser-privacy', icon: '🌐', label: { zh: '浏览器与隐私安全', en: 'Browsers & Privacy' } },
  { id: 'utilities', icon: '🧰', label: { zh: '系统实用与效率', en: 'Utilities & Everyday' } },
  { id: 'office-notes', icon: '📄', label: { zh: '办公、PDF 与笔记', en: 'Office, PDF & Notes' } },
  { id: 'media', icon: '🎬', label: { zh: '影音、录屏与剪辑', en: 'Media, Video & Recording' } },
  { id: 'creative', icon: '🎨', label: { zh: '创意与设计', en: 'Creative & Design' } },
  { id: 'dev', icon: '⌨️', label: { zh: '开发与终端', en: 'Developer & Terminal' } },
  { id: 'network', icon: '📡', label: { zh: '下载、组网与远程', en: 'Downloads & Remote' } },
  { id: 'ai', icon: '🤖', label: { zh: '本地离线 AI', en: 'Local AI' } },
];

export interface StarterAppSpec {
  /** Tool slug in src/data/tools/*.yaml */
  slug: string;
  group: StarterGroupId;
  /** Verified Windows winget package ID */
  winget?: string;
  /** Verified macOS Homebrew cask name */
  brewCask?: string;
  /** Verified macOS Homebrew CLI formula name */
  brewFormula?: string;
  /** Verified Linux Flathub application ID */
  flatpak?: string;
}

/**
 * 100% API-verified package identifiers (microsoft/winget-pkgs, formulae.brew.sh, flathub.org).
 */
export const STARTER_APPS: StarterAppSpec[] = [
  // Browsers & Privacy
  { slug: 'firefox', group: 'browser-privacy', winget: 'Mozilla.Firefox', brewCask: 'firefox', flatpak: 'org.mozilla.firefox' },
  { slug: 'librewolf', group: 'browser-privacy', winget: 'LibreWolf.LibreWolf', brewCask: 'librewolf', flatpak: 'io.gitlab.librewolf-community' },
  { slug: 'zen-browser', group: 'browser-privacy', winget: 'Zen-Team.Zen-Browser', brewCask: 'zen', flatpak: 'app.zen_browser.zen' },
  { slug: 'bitwarden', group: 'browser-privacy', winget: 'Bitwarden.Bitwarden', brewCask: 'bitwarden', flatpak: 'com.bitwarden.desktop' },
  { slug: 'keepassxc', group: 'browser-privacy', winget: 'KeePassXCTeam.KeePassXC', brewCask: 'keepassxc', flatpak: 'org.keepassxc.KeePassXC' },
  { slug: 'veracrypt', group: 'browser-privacy', winget: 'IDRIX.VeraCrypt', brewCask: 'veracrypt' },
  { slug: 'thunderbird', group: 'browser-privacy', winget: 'Mozilla.Thunderbird', brewCask: 'thunderbird', flatpak: 'org.mozilla.Thunderbird' },
  { slug: 'signal', group: 'browser-privacy', winget: 'OpenWhisperSystems.Signal', brewCask: 'signal', flatpak: 'org.signal.Signal' },

  // Utilities & Everyday
  { slug: '7-zip', group: 'utilities', winget: '7zip.7zip' },
  { slug: 'peazip', group: 'utilities', winget: 'Giorgiotani.Peazip', flatpak: 'io.github.peazip.PeaZip' },
  { slug: 'everything', group: 'utilities', winget: 'voidtools.Everything' },
  { slug: 'powertoys', group: 'utilities', winget: 'Microsoft.PowerToys' },
  { slug: 'localsend', group: 'utilities', winget: 'LocalSend.LocalSend', brewCask: 'localsend', flatpak: 'org.localsend.localsend_app' },
  { slug: 'syncthing', group: 'utilities', winget: 'Syncthing.Syncthing', brewCask: 'syncthing-app' },
  { slug: 'sharex', group: 'utilities', winget: 'ShareX.ShareX' },
  { slug: 'flameshot', group: 'utilities', winget: 'Flameshot.Flameshot', brewCask: 'flameshot', flatpak: 'org.flameshot.Flameshot' },
  { slug: 'wiztree', group: 'utilities', winget: 'AntibodySoftware.WizTree' },
  { slug: 'espanso', group: 'utilities', winget: 'Espanso.Espanso', brewCask: 'espanso' },
  { slug: 'rufus', group: 'utilities', winget: 'Rufus.Rufus' },

  // Office, PDF & Notes
  { slug: 'libreoffice', group: 'office-notes', winget: 'TheDocumentFoundation.LibreOffice', brewCask: 'libreoffice', flatpak: 'org.libreoffice.LibreOffice' },
  { slug: 'onlyoffice-desktop-editors', group: 'office-notes', winget: 'ONLYOFFICE.DesktopEditors', brewCask: 'onlyoffice', flatpak: 'org.onlyoffice.desktopeditors' },
  { slug: 'obsidian', group: 'office-notes', winget: 'Obsidian.Obsidian', brewCask: 'obsidian', flatpak: 'md.obsidian.Obsidian' },
  { slug: 'joplin', group: 'office-notes', winget: 'Joplin.Joplin', brewCask: 'joplin', flatpak: 'net.cozic.joplin_desktop' },
  { slug: 'sumatra-pdf', group: 'office-notes', winget: 'SumatraPDF.SumatraPDF' },
  { slug: 'okular', group: 'office-notes', winget: 'KDE.Okular', flatpak: 'org.kde.okular' },
  { slug: 'zotero', group: 'office-notes', winget: 'DigitalScholar.Zotero', brewCask: 'zotero', flatpak: 'org.zotero.Zotero' },
  { slug: 'calibre', group: 'office-notes', winget: 'calibre.calibre', brewCask: 'calibre', flatpak: 'com.calibre_ebook.calibre' },
  { slug: 'anki', group: 'office-notes', winget: 'Anki.Anki', brewCask: 'anki', flatpak: 'net.ankiweb.Anki' },

  // Media, Video & Recording
  { slug: 'vlc', group: 'media', winget: 'VideoLAN.VLC', brewCask: 'vlc', flatpak: 'org.videolan.VLC' },
  { slug: 'mpv', group: 'media', winget: 'shinchiro.mpv', brewFormula: 'mpv', flatpak: 'io.mpv.Mpv' },
  { slug: 'obs-studio', group: 'media', winget: 'OBSProject.OBSStudio', brewCask: 'obs', flatpak: 'com.obsproject.Studio' },
  { slug: 'kdenlive', group: 'media', winget: 'KDE.Kdenlive', brewCask: 'kdenlive', flatpak: 'org.kde.kdenlive' },
  { slug: 'handbrake', group: 'media', winget: 'HandBrake.HandBrake', brewCask: 'handbrake-app', flatpak: 'fr.handbrake.ghb' },
  { slug: 'losslesscut', group: 'media', winget: 'ch.LosslessCut', brewCask: 'losslesscut', flatpak: 'no.mifi.losslesscut' },
  { slug: 'audacity', group: 'media', winget: 'Audacity.Audacity', brewCask: 'audacity', flatpak: 'org.audacityteam.Audacity' },
  { slug: 'screentogif', group: 'media', winget: 'NickeManarin.ScreenToGif' },
  { slug: 'kap', group: 'media', brewCask: 'kap' },
  { slug: 'ffmpeg', group: 'media', winget: 'Gyan.FFmpeg', brewFormula: 'ffmpeg' },
  { slug: 'yt-dlp', group: 'media', winget: 'yt-dlp.yt-dlp', brewFormula: 'yt-dlp' },

  // Creative & Design
  { slug: 'gimp', group: 'creative', winget: 'GIMP.GIMP.3', brewCask: 'gimp', flatpak: 'org.gimp.GIMP' },
  { slug: 'krita', group: 'creative', winget: 'KDE.Krita', brewCask: 'krita', flatpak: 'org.kde.krita' },
  { slug: 'inkscape', group: 'creative', winget: 'Inkscape.Inkscape', brewCask: 'inkscape', flatpak: 'org.inkscape.Inkscape' },
  { slug: 'blender', group: 'creative', winget: 'BlenderFoundation.Blender', brewCask: 'blender', flatpak: 'org.blender.Blender' },
  { slug: 'darktable', group: 'creative', winget: 'darktable.darktable', brewCask: 'darktable', flatpak: 'org.darktable.Darktable' },
  { slug: 'upscayl', group: 'creative', winget: 'Upscayl.Upscayl', brewCask: 'upscayl', flatpak: 'org.upscayl.Upscayl' },

  // Developer & Terminal
  { slug: 'vscodium', group: 'dev', winget: 'VSCodium.VSCodium', brewCask: 'vscodium', flatpak: 'com.vscodium.codium' },
  { slug: 'vscode', group: 'dev', winget: 'Microsoft.VisualStudioCode', brewCask: 'visual-studio-code' },
  { slug: 'zed', group: 'dev', brewCask: 'zed' },
  { slug: 'neovim', group: 'dev', winget: 'Neovim.Neovim', brewFormula: 'neovim' },
  { slug: 'notepad-plus-plus', group: 'dev', winget: 'Notepad++.Notepad++' },
  { slug: 'windows-terminal', group: 'dev', winget: 'Microsoft.WindowsTerminal' },
  { slug: 'ghostty', group: 'dev', brewCask: 'ghostty' },
  { slug: 'wezterm', group: 'dev', winget: 'wez.wezterm', brewCask: 'wezterm' },
  { slug: 'bruno', group: 'dev', winget: 'Bruno.Bruno', brewCask: 'bruno', flatpak: 'com.usebruno.Bruno' },
  { slug: 'dbeaver-community', group: 'dev', winget: 'DBeaver.DBeaver.Community', brewCask: 'dbeaver-community', flatpak: 'io.dbeaver.DBeaverCommunity' },
  { slug: 'lazygit', group: 'dev', winget: 'JesseDuffield.lazygit', brewFormula: 'lazygit' },
  { slug: 'ripgrep', group: 'dev', winget: 'BurntSushi.ripgrep.MSVC', brewFormula: 'ripgrep' },
  { slug: 'fd', group: 'dev', winget: 'sharkdp.fd', brewFormula: 'fd' },
  { slug: 'fzf', group: 'dev', winget: 'junegunn.fzf', brewFormula: 'fzf' },
  { slug: 'bat', group: 'dev', winget: 'sharkdp.bat', brewFormula: 'bat' },
  { slug: 'zoxide', group: 'dev', winget: 'ajeetdsouza.zoxide', brewFormula: 'zoxide' },
  { slug: 'uv', group: 'dev', winget: 'astral-sh.uv', brewFormula: 'uv' },
  { slug: 'ruff', group: 'dev', winget: 'astral-sh.ruff', brewFormula: 'ruff' },
  { slug: 'biome', group: 'dev', winget: 'BiomeJS.Biome', brewFormula: 'biome' },

  // Downloads & Remote
  { slug: 'qbittorrent', group: 'network', winget: 'qBittorrent.qBittorrent', brewCask: 'qbittorrent', flatpak: 'org.qbittorrent.qBittorrent' },
  { slug: 'rustdesk', group: 'network', brewCask: 'rustdesk', flatpak: 'com.rustdesk.RustDesk' },
  { slug: 'wireguard', group: 'network', winget: 'WireGuard.WireGuard', brewFormula: 'wireguard-tools' },
  { slug: 'tailscale', group: 'network', winget: 'Tailscale.Tailscale', brewCask: 'tailscale-app' },

  // Local AI
  { slug: 'ollama', group: 'ai', winget: 'Ollama.Ollama', brewCask: 'ollama-app' },
  { slug: 'lm-studio', group: 'ai', winget: 'ElementLabs.LMStudio', brewCask: 'lm-studio' },
  { slug: 'jan', group: 'ai', winget: 'Jan.Jan', brewCask: 'jan' },
  { slug: 'cherry-studio', group: 'ai', winget: 'kangfenmao.CherryStudio', brewCask: 'cherry-studio' },
  { slug: 'handy', group: 'ai', winget: 'cjpais.Handy', brewCask: 'handy' },
];

export interface StarterPreset {
  id: string;
  icon: string;
  label: LocalizedText;
  slugs: string[];
}

export const STARTER_PRESETS: StarterPreset[] = [
  {
    id: 'everyday',
    icon: '✨',
    label: { zh: '通用纯净装机', en: 'Everyday Clean PC' },
    slugs: [
      'firefox', '7-zip', 'peazip', 'everything', 'localsend', 'sharex', 'flameshot',
      'libreoffice', 'sumatra-pdf', 'okular', 'obsidian', 'vlc', 'bitwarden',
    ],
  },
  {
    id: 'dev',
    icon: '⌨️',
    label: { zh: '程序员开发', en: 'Developer' },
    slugs: [
      'firefox', 'vscodium', 'windows-terminal', 'ghostty', 'bruno', 'dbeaver-community',
      'lazygit', 'ripgrep', 'fd', 'fzf', 'bat', 'zoxide', 'uv', 'ruff', 'biome',
      'localsend', 'bitwarden',
    ],
  },
  {
    id: 'creator',
    icon: '🎨',
    label: { zh: '创作与剪辑', en: 'Creator & Design' },
    slugs: [
      'obs-studio', 'kdenlive', 'handbrake', 'losslesscut', 'audacity',
      'screentogif', 'kap', 'gimp', 'inkscape', 'blender', 'upscayl', 'vlc', 'ffmpeg',
    ],
  },
  {
    id: 'local-ai',
    icon: '🤖',
    label: { zh: '本地离线 AI', en: 'Local AI' },
    slugs: [
      'ollama', 'cherry-studio', 'jan', 'handy', 'obsidian', 'vscodium', 'uv', 'firefox',
    ],
  },
  {
    id: 'privacy',
    icon: '🛡️',
    label: { zh: '极致隐私套件', en: 'Privacy-First' },
    slugs: [
      'librewolf', 'keepassxc', 'veracrypt', 'thunderbird', 'signal',
      'localsend', 'syncthing', 'qbittorrent', 'wireguard',
    ],
  },
];
