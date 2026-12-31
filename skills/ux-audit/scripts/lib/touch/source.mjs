// The files of a project as `touched` reads them: each one once at most, never one of settings and keys, and up to a limit.
import { lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { openProject } from '../look/files.mjs';

const MOST_BYTES = 200_000, MOST_READ = 150_000_000;

/** Files of settings and keys. Their names are all that is ever known of them here. */
export const KEYS = /(^|\/)(\.env[^/]*|\.dev\.vars|\.npmrc|\.netrc|(secrets?|credentials|serviceaccount)[^/]*\.(json|ya?ml|toml|ini|php|py|js|ts))$|\.(env|pem|key|p12|pfx|jks|keystore)$/i;
/** Folders that are not the project's own work, also where git follows them. */
export const NOT_OURS = /(^|\/)(node_modules|bower_components|vendor|dist|build|out|coverage|target|Pods|DerivedData|__pycache__|\.next|\.nuxt)\//;

export function openSource(root, avoid) {
  const project = openProject(root, avoid), texts = new Map();
  const names = project.names.filter((f) => !NOT_OURS.test(f));
  let read = 0, cut = false;
  const source = {
    root, names,
    get cut() { return cut; },
    text(file) {
      if (texts.has(file)) return texts.get(file);
      let text = '';
      if (!KEYS.test(file)) {
        try {
          const is = lstatSync(path.join(root, file));
          if (is.isFile() && is.size <= MOST_BYTES) {
            if (read + is.size > MOST_READ) cut = true;
            else {
              read += is.size;
              text = readFileSync(path.join(root, file), 'utf8');
            }
          }
        } catch { /* a file that git knows and that is not there */ }
      }
      texts.set(file, text);
      return text;
    },
    has: (way) => names.find((f) => (typeof way === 'string' ? f === way : way.test(f))),
    holding: (way, among) => among.filter((file) => way.test(source.text(file))),
  };
  return source;
}
