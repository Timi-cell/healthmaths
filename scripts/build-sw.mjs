import { readFileSync, writeFileSync } from 'node:fs';
const version = (process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)).slice(0, 10);
writeFileSync('public/sw.js', readFileSync('sw/sw.template.js', 'utf8').replace('__VERSION__', version));
// The service worker loads the shared IndexedDB layer with importScripts, so it
// must be served as a static file. Keep it byte-identical to the app's copy.
writeFileSync('public/feedback-db.js', readFileSync('lib/feedback-db.js', 'utf8'));
console.log('sw.js version', version);