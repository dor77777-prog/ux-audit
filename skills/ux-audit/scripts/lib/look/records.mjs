// What a product keeps: the names of its tables and models, from the places where they are declared.
const WAYS = [
  [/(^|\/)schema[^/]*\.prisma$|\.prisma$/, /^model\s+(\w+)/gm],
  [/\.sql$/, /\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:["'`[]?\w+["'`\]]?\.)?["'`[]?(\w+)/gi],
  [/\.(ts|js|mjs|cjs)$/, /\b(?:pg|sqlite|mysql|singlestore)Table(?:Creator)?\(\s*["'`](\w+)/g],
  [/\.(ts|js|mjs|cjs)$/, /\bmongoose\.model(?:<[^>]*>)?\(\s*["'`](\w+)|\bmodel(?:<[^>]*>)?\(\s*["'`](\w+)["'`]\s*,\s*\w*[sS]chema/g],
  [/\.(ts|js|mjs|cjs)$/, /\bsequelize\.define\(\s*["'`](\w+)|(\w+)\s*:\s*defineTable\(|@Entity\([^)]*\)\s*(?:export\s+)?(?:default\s+)?class\s+(\w+)/g],
  [/\.py$/, /^class\s+(\w+)\([^)\n]*\b(?:models\.Model|db\.Model|Base|SQLModel)\b/gm],
  [/\.rb$/, /\bcreate_table\s*\(?\s*[:"'](\w+)/g],
  [/\.php$/, /\bSchema::create\(\s*["'](\w+)/g],
];
const SIGN = /^model\s+\w+|create\s+table|Table(Creator)?\(|\bmodel(<[^>]*>)?\(|\.define\(|defineTable\(|@Entity\(|\bmodels\.Model|\bdb\.Model|\bSQLModel|\(Base\)|create_table|Schema::create/im;
const NOT_OURS = /^(_|pg_|sqlite_|schema_migrations|migrations?$|knex_|django_|ar_internal|drizzle|failed_jobs|cache|jobs$|sessions?$|verification)|_(old|new|tmp|backup)$/;

/** Written in one way: small letters, lines below, one and not many. */
const plain = (name) => name.replace(/([a-z\d])([A-Z])/g, '$1_$2').toLowerCase();
export const single = (word) => (/(ss|us|is)$/.test(word) ? word : word.replace(/ies$/, 'y').replace(/(ch|sh|x|z)es$/, '$1').replace(/s$/, ''));

export function recordsOf(p) {
  const files = p.names.filter((f) => /\.(prisma|sql|ts|js|mjs|cjs|py|rb|php)$/.test(f) && !/(^|\/)(tests?|__tests__|spec|e2e|docs?|designs?|fixtures)\/|[._-](test|spec)\./.test(f)), found = new Set();
  for (const file of p.holding(SIGN, files).slice(0, 250)) for (const [name, way] of WAYS) if (name.test(file)) for (const m of p.text(file).matchAll(way)) {
    const word = m.slice(1).find(Boolean), record = word && plain(word).split('_').map((w, i, all) => (i === all.length - 1 ? single(w) : w)).join('_');
    if (record && !NOT_OURS.test(plain(word)) && record.length < 60) found.add(record);
  }
  return [...found].sort();
}

/** The records that a part shows, as well as names can say it: "orders" keeps "order" and "order_line". */
export function recordsLike(part, records) {
  const words = part.replace(/^.*: /, '').split(/[/ -]/).map(single).filter((w) => w.length > 2);
  return records.filter((r) => words.some((w) => r === w || r.startsWith(`${w}_`) || r.split('_').pop() === w));
}
