import { defineManifest } from '@crxjs/vite-plugin';

import pkg from './package.json';

export default defineManifest({
  manifest_version: 3,
  name: pkg.title,
  version: pkg.version,
  description: pkg.description,
  // Every site: the content script looks for the Lytics tag on any page, and webRequest reads
  // *.lytics.io requests (and the tab URLs they come from). This also exposes tab URLs, so the
  // `tabs` permission isn't needed.
  host_permissions: ['<all_urls>'],
  side_panel: {
    default_path: 'src/pages/sidepanel/index.html',
  },
  background: {
    type: 'module',
    service_worker: 'src/pages/background/index.ts',
  },
  options_page: 'src/pages/options/index.html',
  action: {
    default_title: 'Click to open panel',
    default_panel: 'src/pages/sidepanel/index.html',
    default_icon: 'icon-34.png',
  } as any,
  icons: {
    128: 'icon-128.png',
  },
  content_scripts: [
    {
      matches: ['http://*/*', 'https://*/*', '<all_urls>'],
      js: ['src/pages/content/index.ts'],
    },
  ],
  // Keep this list minimal: each permission adds install warnings and attack surface.
  permissions: ['storage', 'webRequest', 'sidePanel'],
  web_accessible_resources: [
    {
      resources: [
        'assets/img/*.png',
        'assets/js/*.js',
        'assets/css/*.css',
        'icon-128.png',
        'icon-34.png',
        'tagLink.js',
      ],
      matches: ['<all_urls>'],
    },
  ],
});
