import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

/** Public files the installed app needs without connection; the hashed files of the build are added to these. */
const STATIC_FILES = ['/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

export function renderServiceWorker(template: string, buildId: string, files: string[]): string {
  return template.replace("'__BUILD_ID__'", JSON.stringify(buildId)).replace('__PRECACHE__;', `${JSON.stringify(files)};`);
}

/** Writes /sw.js in the production build with the exact list of files of that build. */
export function serviceWorkerPlugin(buildId: string): Plugin {
  return {
    name: 'titular-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle)
        .filter((file) => file.startsWith('assets/') && !file.endsWith('.map'))
        .map((file) => `/${file}`);
      const template = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: renderServiceWorker(template, buildId, [...assets, ...STATIC_FILES]) });
    },
  };
}
