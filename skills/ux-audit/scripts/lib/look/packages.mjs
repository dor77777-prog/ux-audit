// Which packages a project says it uses, in the manifest of whatever language it is written in. Only names are taken.
import { lineOf } from './files.mjs';

const MANIFEST = /(^|\/)(package\.json|composer\.json|requirements[^/]*\.txt|pyproject\.toml|Pipfile|setup\.(py|cfg)|Gemfile|go\.mod|Cargo\.toml|pubspec\.yaml|build\.gradle(\.kts)?|pom\.xml|[^/]+\.(cs|fs)proj|mix\.exs|Podfile|deno\.jsonc?)$/;

const ways = {
  'requirements': (t) => all(t, /^[ \t]*([A-Za-z0-9][\w.-]*)[ \t]*(?:\[[^\]\n]*\])?[ \t]*(?:[=<>!~;#]|$)/gm),
  'pyproject.toml': (t) => [...all(t, /["']([A-Za-z0-9][\w.-]*)\s*(?:\[[^\]]*\])?\s*(?:[=<>!~;][^"']*)?["']\s*,?\s*$/gm), ...all(section(t, /^\[tool\.poetry[^\]]*dependencies\]/m), /^([A-Za-z0-9][\w.-]*)\s*=/gm)],
  Pipfile: (t) => all(t, /^["']?([A-Za-z0-9][\w.-]*)["']?\s*=/gm),
  'setup': (t) => all(t, /["']([A-Za-z0-9][\w.-]*)\s*(?:[=<>!~][^"']*)?["']/g),
  Gemfile: (t) => all(t, /^[ \t]*gem[ \t]+["']([\w-]+)["']/gm),
  'go.mod': (t) => all(t, /^[ \t]*(?:require[ \t]+)?((?:[\w-]+\.)+[a-z]+\/[\w./-]+)[ \t]+v/gm),
  'Cargo.toml': (t) => all(section(t, /^\[(?:[\w.'"()=]+\.)?dependencies\]/m), /^([A-Za-z0-9_-]+)\s*=/gm),
  'pubspec.yaml': (t) => all(section(t, /^dependencies:/m, /^\S/m), /^ {2}([a-z0-9_]+):/gm),
  gradle: (t) => [...all(t, /["']([\w.-]+:[\w.-]+)(?::[^"']*)?["']/g), ...all(t, /id\s*\(?\s*["']([\w.-]+)["']/g)],
  'pom.xml': (t) => all(t, /<artifactId>\s*([\w.-]+)\s*</g),
  proj: (t) => [...all(t, /PackageReference\s+Include="([\w.-]+)"/g), ...all(t, /Sdk="([\w.-]+)"/g), ...all(t, /<(UseWPF|UseWindowsForms|UseMaui)>true/g)],
  'mix.exs': (t) => all(t, /\{\s*:([a-z_]+)\s*,/g),
  Podfile: (t) => all(t, /^[ \t]*pod[ \t]+["']([\w./-]+)["']/gm),
};

const all = (text, way) => [...text.matchAll(way)].map((m) => ({ name: m[1], at: m.index + m[0].indexOf(m[1]) }));

function section(text, opens, closes = /^\[/m) {
  const from = text.search(opens);
  if (from < 0) return '';
  const start = text.indexOf('\n', from) + 1 || text.length, rest = text.slice(start), end = rest.search(closes);
  // what stands before it is blanked, so that the numbers of the lines stay
  return text.slice(0, start).replace(/[^\n]/g, ' ') + (end < 0 ? rest : rest.slice(0, end));
}

/** Every manifest as {file, folder, data?, packages: Map(name → line)}. */
export function manifestsOf(project) {
  const files = project.all(MANIFEST).filter((f) => !/(^|\/)(fixtures?|examples?|templates?|__tests__|tests?)\//.test(f)).sort((a, b) => a.split('/').length - b.split('/').length || (a < b ? -1 : 1));
  return files.slice(0, 200).map((file) => {
    const text = project.text(file), base = file.split('/').pop(), folder = file.slice(0, -base.length), packages = new Map();
    let data;
    if (/^(package|composer|deno)\.jsonc?$/.test(base)) {
      try {
        data = JSON.parse(text.replace(/^\uFEFF/, '') || '{}');
      } catch {
        project.notes.push(`${file} is not whole JSON, so its packages and commands are not known`);
      }
      const groups = base === 'package.json' ? ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] : ['require', 'require-dev', 'imports'];
      for (const g of groups) for (const name of Object.keys(data && typeof data === 'object' ? data[g] ?? {} : {})) if (!packages.has(name)) packages.set(name, { line: lineOf(text, `"${name}"`), dev: /dev/i.test(g) });
    } else {
      const way = ways[base] ?? (/^requirements/.test(base) ? ways.requirements : /^setup/.test(base) ? ways.setup : /gradle/.test(base) ? ways.gradle : /proj$/.test(base) ? ways.proj : null);
      for (const { name, at } of way ? way(text) : []) {
        const plain = /requirements|pyproject|Pipfile|setup/.test(base) ? name.toLowerCase() : name;
        if (!packages.has(plain)) packages.set(plain, { line: text.slice(0, at).split('\n').length });
      }
    }
    return { file, folder, base, data: data && typeof data === 'object' ? data : {}, packages };
  });
}
