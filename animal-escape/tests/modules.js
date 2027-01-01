/**
 * Checks the files themselves: everything that is used is imported, everything that is imported is there and used,
 * and every module is in the list of index.html, so a new version never mixes with an old one.
 *
 *   sh tests/node.sh tests/modules.js
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), wrong = [];
const files = readdirSync(join(root, 'js'), { recursive: true }).filter((name) => name.endsWith('.js')).map((name) => join('js', name));
/** Code without comments and texts. */
const bare = (code) => code.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1').replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/`(?:[^`\\]|\\.)*`/g, (text) => (text.match(/\$\{[^}]*\}/g) ?? []).join(' '));

const modules = new Map(files.map((name) => {
  const code = readFileSync(join(root, name), 'utf8'), imports = [];
  for (const [, names, from] of code.matchAll(/^import\s+(?:\{([^}]*)\}|\* as \w+)\s+from\s+'([^']+)'/gm)) {
    for (const own of (names ?? '').split(',').map((one) => one.trim()).filter(Boolean)) {
      const [theirs, mine = theirs] = own.split(/\s+as\s+/);
      imports.push({ theirs, mine, from: from.startsWith('.') ? relative(root, join(root, dirname(name), from)) : from });
    }
  }
  const body = bare(code.replace(/^import[\s\S]*?;$/gm, ''));
  const exports = [...body.matchAll(/^export\s+(?:default\s+)?(?:async\s+)?(?:const|let|function\*?|class)\s+(?:\{([^}]*)\}|(\w+))/gm)].flatMap(([, many, one]) => (many ? many.split(',').map((n) => n.trim()) : [one]));
  return [name, { imports, body, exports }];
}));

/** A name by itself: not `thing.name`, but `...name` counts. */
const alone = (name) => `(?<![\\w$#])(?<!(?<!\\.\\.)\\.)${name}\\b`;
/** Names a file makes itself: constants, parameters, methods. */
const makes = (body, name) => [
  `(?:const|let|function\\*?|class|async)\\s+(?:[^;=()]*[\\s,{\\[])?${name}\\b`, // const { a, name } =
  `[({,\\[]\\s*(?:\\.\\.\\.)?${name}\\b[^;]*?[)}\\]]\\s*(?:=>|\\{|=)`, // (a, name) =>
  `\\b${name}\\s*=>`,
  `,\\s*${name}\\s*=`,
  `^\\s+(?:async |get |set |static )*${name}\\([^\\n]*\\)\\s*\\{`, // a method
].some((pattern) => new RegExp(pattern, 'm').test(body));

const known = new Set([...modules.values()].flatMap(({ exports }) => exports));
for (const [name, { imports, body }] of modules) {
  const has = new Set(imports.map(({ mine }) => mine));
  for (const { theirs, mine, from } of imports) {
    if (modules.has(from) && !modules.get(from).exports.includes(theirs)) wrong.push(`${name}: ${theirs} is not in ${from}`);
    if (from.startsWith('js') && !modules.has(from)) wrong.push(`${name}: there is no ${from}`);
    if (!new RegExp(alone(mine)).test(body)) wrong.push(`${name}: ${mine} is not used`);
  }
  for (const one of known) {
    if (!has.has(one) && new RegExp(`${alone(one)}(?!\\s*:|['"-])`).test(body) && !makes(body, one)) wrong.push(`${name}: ${one} is not imported`);
  }
}

const page = readFileSync(join(root, 'index.html'), 'utf8');
for (const name of files) {
  const short = name.replace(/^js\//, '').replace(/\.js$/, '');
  if (!new RegExp(`[\\s'"\`/]${short.split('/').pop()}\\b`).test(page)) wrong.push(`index.html: ${name} is not in the list`);
}

console.log(wrong.length ? wrong.join('\n') : `All ${files.length} modules fit together.`);
process.exitCode = wrong.length ? 1 : 0;
