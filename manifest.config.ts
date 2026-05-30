import { defineManifest } from '@crxjs/vite-plugin'

export default defineManifest({
  manifest_version: 3,
  name: 'Citely — AI Search visibility audit',
  short_name: 'Citely',
  version: '1.0.0',
  // Chrome Web Store hard-caps `description` at 132 chars.
  description:
    'Audit any webpage for AI Search visibility — see whether AI Overviews, Perplexity, ChatGPT & Gemini will cite it.',
  // sidePanel API requires Chrome 114+. Pin so older builds refuse install.
  minimum_chrome_version: '114',
  homepage_url: 'https://anasvakyathodi.github.io/',
  action: {
    default_title: 'Audit this page with Citely',
    default_popup: 'src/popup/index.html',
    default_icon: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
      '48': 'icons/icon-48.png',
      '128': 'icons/icon-128.png',
    },
  },
  icons: {
    '16': 'icons/icon-16.png',
    '32': 'icons/icon-32.png',
    '48': 'icons/icon-48.png',
    '128': 'icons/icon-128.png',
  },
  side_panel: { default_path: 'src/sidebar/index.html' },
  background: { service_worker: 'src/background/service-worker.ts', type: 'module' },
  permissions: ['activeTab', 'storage', 'tabs', 'sidePanel', 'scripting'],
  host_permissions: ['<all_urls>'],
  commands: {
    'audit-current-page': {
      suggested_key: { default: 'Ctrl+Shift+A', mac: 'Command+Shift+A' },
      description: 'Audit the current page',
    },
  },
  web_accessible_resources: [
    {
      resources: ['icons/*.png', 'icons/*.svg'],
      matches: ['<all_urls>'],
    },
  ],
  options_ui: { page: 'src/settings/index.html', open_in_tab: true },
})
