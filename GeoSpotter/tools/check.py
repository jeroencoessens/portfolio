#!/usr/bin/env python3
"""Everything about GeoSpotter that can be checked without a browser, in about a second.

    python3 GeoSpotter/tools/check.py           # check
    python3 GeoSpotter/tools/check.py --save    # check, and save the golden outputs and docs/CONTENT.md

Run it after every change. It looks at:

  code       every module can be read; every import exists and is used; no layer uses one above it (AGENTS.md, "Architecture");
             nothing is exported, styled or named in the page that nothing uses
  data       species, models, icons, places and rewards fit together (tools/check.js)
  rules      js/core/ still gives the golden outputs (tools/golden/). A deliberate change: look at the difference,
             --save, and say so in docs/HISTORY.md; the Unity app follows with its Tools/sync-web.sh
  documents  links and headings exist, the history has an entry for this build, docs/CONTENT.md is up to date, every
             module has its place in docs/FEATURES.md (the app's sync-web.sh --check does the same for the C#), AGENTS.md stays
             short, and the rules in .claude/rules/ are about files that exist

It needs macOS (the game's modules run in its JavaScriptCore). Elsewhere: open tools/golden.html in a browser.
tools/mutate.py is the slow one: which changes to a rule would nobody notice?
"""
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'

# Which layers a module may import from, besides its own. main.js and tools/ may use everything.
LAYERS = {
    'core': [],
    'data': [],
    'services': ['core'],
    'render': ['core', 'data', 'config'],
    'ui': ['core', 'data', 'config', 'render', 'version'],
    'app': ['core', 'data', 'config', 'services', 'render', 'ui', 'version'],
}
SHOWN = 5  # differences per golden case
MOST_LINES = 200  # of AGENTS.md: a longer one is followed less well
RULES = sorted((ROOT / '.claude/rules').glob('*.md'))
# Used by something these checks can't see.
USED_ELSEWHERE = {'OWN'}  # our own icons, for the app's Tools/export-web-data.js

problems = []


def report(what, found):
    """One line per check, and below it what's wrong."""
    print(('  ok   ' if not found else '  !!   ') + what)
    for line in found:
        print('         ' + line)
    problems.extend(found)


def without_comments(source):
    return re.sub(r'/\*.*?\*/', '', re.sub(r'(^|\s)//[^\n]*', r'\1', source), flags=re.S)


def jsc(*args):
    done = subprocess.run([JSC, *args], cwd=ROOT, capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=60)
    if done.returncode:
        sys.exit(f'{done.stdout[-2000:]}{done.stderr[-2000:]}')
    return done.stdout


# --- code --------------------------------------------------------------------------------------------

modules = {str(p.relative_to(ROOT)): p.read_text() for folder in ('js', 'tools') for p in sorted((ROOT / folder).rglob('*.js'))}
pages = {p: (ROOT / p).read_text() for p in ['index.html', *(f'tools/{f.name}' for f in sorted((ROOT / 'tools').glob('*.html')))]}
styles = {f'css/{p.name}': re.sub(r'/\*.*?\*/', '', p.read_text(), flags=re.S) for p in sorted((ROOT / 'css').glob('*.css'))}
code = {f: without_comments(s) for f, s in {**modules, **pages}.items()}


def syntax():
    script = 'for (const f of arguments) { try { checkModuleSyntax(read(f)); } catch (e) { print(f + ": " + e.message); } }'
    return jsc('-e', script, '--', *modules).splitlines()


def layer_of(file):
    parts = file.split('/')
    return parts[1] if len(parts) > 2 else parts[-1].removesuffix('.js')


def exports_of(source):
    names = set(re.findall(r'export\s+(?:async\s+)?(?:const|let|function\*?|class)\s+([\w$]+)', source))
    for some in re.findall(r'export\s*\{([^}]*)\}', source):
        names |= {n.split(' as ')[-1].strip() for n in some.split(',') if n.strip()}
    return names


def imports():
    found = []
    exports = {f: exports_of(s) for f, s in code.items()}
    statement = re.compile(r'''(import|export)\s*(?:\{([^}]*)\}\s*from\s*)?\(?\s*['"](\.[^'"]+)['"]\)?;?''')
    for file, source in code.items():
        body = statement.sub('', source)
        for kind, names, path in statement.findall(source):
            target = str((ROOT / file).parent.joinpath(path).resolve().relative_to(ROOT))
            if target not in exports:
                found.append(f'{file}: there is no {target}')
                continue
            here, there = layer_of(file), layer_of(target)
            if file.startswith('js/') and here in LAYERS and there != here and there not in LAYERS[here]:
                found.append(f'{file}: {here}/ may not use {target}')
            for name in filter(None, (n.strip() for n in names.split(','))):
                theirs, _, ours = name.partition(' as ')
                if theirs not in exports[target]:
                    found.append(f'{file}: {target} has no {theirs}')
                if kind == 'import' and not re.search(rf'(?<![\w$])(?<!(?<!\.)\.){re.escape(ours or theirs)}(?![\w$])', body):
                    found.append(f'{file}: imports {ours or theirs} but never uses it')
    return found


class Names:
    """Which names a text has: whole ones, and the starts of ones put together from pieces (`card-${kind}`)."""

    def __init__(self, text):
        self.whole = set(re.findall(r'[\w-]+', text))
        self.starts = set(re.findall(r'([\w-]+)\$\{', text))

    def __contains__(self, name):
        return name in self.whole or name[:-1] in self.starts or any(name.startswith(s) for s in self.starts if s.endswith('-'))


def unused():
    found = []
    all_code = '\n'.join(code.values())
    words = {f: set(re.findall(r'[\w$]+', s)) for f, s in code.items()}
    for file, source in code.items():
        if file.startswith('js/'):
            others = set().union(*(w for f, w in words.items() if f != file))
            found += [f'{file}: nobody uses the export {n}' for n in sorted(exports_of(source) - USED_ELSEWHERE - others)]
        private = set(re.findall(r'(?<![\w#\'"])#([A-Za-z_]\w*)\s*(?:\(|=|;)', source))
        found += [f'{file}: never uses its #{n}' for n in sorted(private) if len(re.findall(rf'#{n}(?!\w)', source)) == 1 and not re.fullmatch('[0-9a-fA-F]{3,8}', n)]
    in_code = Names(all_code)
    for file, sheet in styles.items():
        selectors = ' '.join(s for s in re.findall(r'([^{}]+)\{', sheet) if not s.strip().startswith('@'))
        found += [f'{file}: nothing has {n}' for n in sorted(set(re.findall(r'[.#][A-Za-z_][\w-]*', selectors))) if n[1:] not in in_code]
    sheets = '\n'.join(styles.values())
    made = set(re.findall(r'(--[\w-]+)\s*:', sheets + all_code)) | set(re.findall(r'''['"`](--[\w-]+)['"`]''', all_code))
    used = set(re.findall(r'var\((--[\w-]+)', sheets + all_code))
    pieces = Names(''.join(re.findall(r'[\w-]+\$\{', all_code)))  # var(--room-${n})
    found += [f'css: nobody uses {n}' for n in sorted(made - used) if n not in pieces]
    found += [f'css: {n} is never set' for n in sorted(used - made) if n not in pieces]
    in_scripts = Names('\n'.join(s for f, s in code.items() if f.startswith('js/')) + sheets)
    here = set(re.findall(r'(?:aria-labelledby|for|href)="#?([\w-]+)"', pages['index.html']))
    found += [f'index.html: nothing uses the id {n}' for n in sorted(set(re.findall(r'id="([\w-]+)"', pages['index.html'])) - here) if n not in in_scripts]
    return found


def type_sizes():
    """Type has six sizes (css/base.css), so nothing gets too small to read. The debug panel is for us, and keeps its own."""
    found = []
    for file, sheet in styles.items():
        if file == 'css/debug.css':
            continue
        for size in re.findall(r'(?<![\w-])font(?:-size)?:\s*([^;}]+)', sheet):
            if 'var(--f-' not in size and size not in ('inherit', '0'):
                found.append(f'{file}: "{size}" is not one of the six sizes of type (--f-label … --f-huge)')
    return found


# --- data, rules, documents ----------------------------------------------------------------------------


def differences(old, new, path='output'):
    if isinstance(old, dict) and isinstance(new, dict):
        return [d for k in sorted(old.keys() | new.keys()) for d in differences(old.get(k), new.get(k), f'{path}.{k}')]
    if isinstance(old, list) and isinstance(new, list) and len(old) == len(new):
        return [d for i, (a, b) in enumerate(zip(old, new)) for d in differences(a, b, f'{path}[{i}]')]
    return [] if old == new else [f'{path}: {json.dumps(old)[:90]} → {json.dumps(new)[:90]}']


def golden(results, save):
    found = []
    for name, text in results.items():
        file = ROOT / 'tools/golden' / f'{name}.json'
        now = json.loads(text)
        before = json.loads(file.read_text()) if file.exists() else None
        changes = differences(before['output'], now['output']) if before else ['a new one']
        if before and before['catalogVersion'] != now['catalogVersion']:
            changes.append(f"catalogue version {before['catalogVersion']} → {now['catalogVersion']}")
        for change in changes[:SHOWN]:
            found.append(f'{name}: {change}')
        if len(changes) > SHOWN:
            found.append(f'{name}: and {len(changes) - SHOWN} more')
        if save:
            file.write_text(text)
    found += [f'{f.name}: no case makes it any more' for f in sorted((ROOT / 'tools/golden').glob('*.json')) if f.stem not in results]
    return found


def agent_rules():
    """What agents read. A rule file loads with the files it names, so those must exist; AGENTS.md always loads, so it must stay short."""
    found = []
    lines = len((ROOT / 'AGENTS.md').read_text().splitlines())
    if lines > MOST_LINES:
        found.append(f'AGENTS.md has {lines} lines, more than {MOST_LINES}: move what only some changes need to .claude/rules/')
    for rule in RULES:
        head = re.match(r'---\n(.*?)\n---\n', rule.read_text(), re.S)
        for pattern in re.findall(r'- "([^"]+)"', head[1]) if head else []:
            start, some, end = re.fullmatch(r'([^{]*)(?:\{([^}]*)\}(.*))?', pattern).groups()
            for one in some.split(',') if some else ['']:
                if not any(ROOT.glob(start + one + (end or ''))):
                    found.append(f'{rule.name}: there is no {start}{one}{end or ""}')
        if rule.name not in (ROOT / 'AGENTS.md').read_text():
            found.append(f'AGENTS.md does not say when to read {rule.name}')
    return found


def documents(build):
    found = []

    def slug(heading):
        plain = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', heading.replace('`', ''))
        return re.sub(r'[^\w\- ]', '', plain.lower()).strip().replace(' ', '-')

    for doc in [*sorted(ROOT.glob('*.md')), *sorted((ROOT / 'docs').glob('*.md')), *RULES]:
        text = re.sub(r'```.*?```', '', doc.read_text(), flags=re.S)
        for link in re.findall(r'\]\(([^)\s]+)\)', text):
            if re.match(r'https?:|mailto:', link):
                continue
            path, _, heading = link.partition('#')
            target = (doc.parent / path).resolve() if path else doc
            if not target.exists():
                found.append(f'{doc.name}: {link} is not there')
            elif heading and heading not in {slug(h) for h in re.findall(r'^#+ (.+)$', target.read_text(), re.M)}:
                found.append(f'{doc.name}: {link} is no heading')
    entries = re.findall(r'^(\d+)\. \*\*', (ROOT / 'docs/HISTORY.md').read_text(), re.M)
    if int(entries[-1]) != build:
        found.append(f'HISTORY.md ends with build {entries[-1]}, js/version.js says {build}')
    named = set(re.findall(r'`([\w/-]+\.js)`', (ROOT / 'docs/FEATURES.md').read_text()))
    there = {str(f.relative_to(ROOT / 'js')) for f in (ROOT / 'js').rglob('*.js')}
    found += [f'FEATURES.md names {m}, which is not there' for m in sorted(named - there)]
    found += [f'FEATURES.md does not say what {m} is for' for m in sorted(there - named)]
    return found


def main():
    save = '--save' in sys.argv
    if not pathlib.Path(JSC).exists():
        sys.exit('No JavaScriptCore here (macOS has it). Open tools/golden.html in a browser instead.')
    report(f'{len(modules)} modules can be read', syntax())
    report('imports and layers', imports())
    report('nothing unused', unused())
    report('six sizes of type', type_sizes())
    results = json.loads(jsc('-m', 'tools/check.js'))
    report('species, models, icons, places and rewards fit together', results['wrong'])
    changed = golden(results['golden'], save)
    report(f"{len(results['golden'])} golden outputs" + (', now saved' if save and changed else ''), changed)
    page = ROOT / 'docs/CONTENT.md'
    old = page.read_text() if page.exists() else ''
    if save:
        page.write_text(results['content'])
    report('docs/CONTENT.md is up to date', [] if save or old == results['content'] else ['it lists what was in the game before: run this with --save'])
    report('links, headings, the history and the list of features', documents(results['build']))
    report('what agents read', agent_rules())
    sys.exit(1 if problems and not save else 0)


main()
