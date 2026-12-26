#!/usr/bin/env python3
"""Everything about GeoSpotter that can be checked without a browser, in a few seconds.

    python3 GeoSpotter/tools/check.py           # check
    python3 GeoSpotter/tools/check.py --save    # check, and save the golden outputs, docs/CONTENT.md and css/theme.css

Run it after every change. It looks at:

  code       every module can be read; every name in it is declared (tools/names.py), every import exists and is used; no layer uses
             one above it, no part of the rules one that comes after it, and no modules need each other in a circle (docs/FEATURES.md);
             nothing is exported, styled or named in the page that nothing uses
  style      sizes of type and colours come from js/data/screens/theme.js; everything has its crayon, every word can be read on it, and the
             app can make every piece of css/pieces.css
  data       species, models, icons, places and rewards fit together (tools/check.js)
  rules      js/core/ still gives the golden outputs (tools/golden/). A deliberate change: look at the difference,
             --save, and say so in docs/HISTORY.md; the Unity app follows with its Tools/sync-web.sh
  documents  links and headings exist, the history has an entry for this build, docs/CONTENT.md and css/theme.css are up to date,
             docs/FEATURES.md has a chapter for every part of the game and names only files that exist, docs/PAIRS.md a source for every
             pair, AGENTS.md stays short, and the rules in .claude/rules/ are about files that exist

It needs macOS (the game's modules run in its JavaScriptCore). Elsewhere: open tools/golden.html in a browser.
tools/mutate.py is the slow one: which changes to a rule would nobody notice?
"""
import collections
import json
import pathlib
import re
import subprocess
import sys

from names import undeclared

ROOT = pathlib.Path(__file__).resolve().parents[1]
JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'

# Which layers a module may import from, besides its own. main.js and tools/ may use everything.
LAYERS = {
    'config': [],
    'core': [],
    'data': [],
    'services': ['core'],
    'render': ['core', 'data', 'config'],
    'ui': ['core', 'data', 'config', 'render', 'version'],
    'app': ['core', 'data', 'config', 'services', 'render', 'ui', 'version'],
}
# The parts of the game: every layer has a folder for each part it does something for, and no others. In this order: the rules of a
# part (core/) only use those of the parts before it.
PARTS = ['base', 'world', 'map', 'wildlife', 'places', 'photo', 'care', 'walking', 'film', 'progress', 'collection', 'models', 'screens', 'debug']
SHOWN = 5  # differences per golden case
MOST_LINES = 200  # of AGENTS.md: a longer one is followed less well
RULES = sorted((ROOT / '.claude/rules').glob('*.md'))
# These have light of their own, besides the colours of the theme: film, the picture in the photo game, the dark room.
LIT = {'css/theme.css', 'css/film.css', 'css/photo-game.css', 'css/rolls.css'}
# Used by something these checks can't see.
USED_ELSEWHERE = {'STROKE',  # how thick an icon's lines are, for the app's Tools/export-web-data.mjs
                  'onAdd', 'onRemove'}  # MapLibre calls these on a layer of our own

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


def names():
    scripts = {f: '\n'.join(re.findall(r'<script(?: type="module")?>(.*?)</script>', s, re.S)) for f, s in pages.items()}
    return [f'{f}: nobody declares {name}' for f, s in {**modules, **scripts}.items() for name, _ in undeclared(s)]


def layer_of(file):
    parts = file.split('/')
    return parts[1] if len(parts) > 2 else parts[-1].removesuffix('.js')


def part_of(file):
    """js/core/wildlife/skins.js → wildlife. Nothing for what's in no part: js/main.js, js/app/app.js."""
    parts = file.split('/')
    return parts[2] if len(parts) > 3 and parts[0] == 'js' else parts[2].removesuffix('.js') if file.startswith('js/config/') else None


def exports_of(source):
    names = set(re.findall(r'export\s+(?:async\s+)?(?:const|let|function\*?|class)\s+([\w$]+)', source))
    for some in re.findall(r'export\s*\{([^}]*)\}', source):
        names |= {n.split(' as ')[-1].strip() for n in some.split(',') if n.strip()}
    return names


IMPORT = re.compile(r'''(import|export)\s*(?:(?:\{([^}]*)\}|\*\s*as\s+\w+)\s*from\s*)?\(?\s*['"](\.[^'"]+)['"]\)?;?''')


def imports():
    found = []
    exports = {f: exports_of(s) for f, s in code.items()}
    uses = {f: set() for f in code}
    found += [f'{f}: "{part_of(f)}" is no part of the game (PARTS)' for f in code if part_of(f) and part_of(f) not in PARTS]
    for file, source in code.items():
        body = IMPORT.sub('', source)
        for kind, names, path in IMPORT.findall(source):
            target = str((ROOT / file).parent.joinpath(path).resolve().relative_to(ROOT))
            if target not in exports:
                found.append(f'{file}: there is no {target}')
                continue
            uses[file].add(target)
            here, there = layer_of(file), layer_of(target)
            if file.startswith('js/') and here in LAYERS and there != here and there not in LAYERS[here]:
                found.append(f'{file}: {here}/ may not use {target}')
            if here == there == 'core' and PARTS.index(part_of(target)) > PARTS.index(part_of(file)):
                found.append(f'{file}: the rules of {part_of(file)} come before those of {target}')
            for name in filter(None, (n.strip() for n in names.split(','))):
                theirs, _, ours = name.partition(' as ')
                if theirs not in exports[target]:
                    found.append(f'{file}: {target} has no {theirs}')
                if kind == 'import' and not re.search(rf'(?<![\w$])(?<!(?<!\.)\.){re.escape(ours or theirs)}(?![\w$])', body):
                    found.append(f'{file}: imports {ours or theirs} but never uses it')
    return found + circles(uses)


def circles(uses):
    """Modules that need each other can only be read, changed and moved together. Gives the shortest way from one back to itself."""
    found = []
    for start in uses:
        ways, seen = [[start]], set()
        for way in ways:
            for there in uses[way[-1]] - seen:
                seen.add(there)
                ways.append([*way, there])
                if there == start:
                    found.append(ways[-1])
    return ['a circle: ' + ' → '.join(min(found, key=len))] if found else []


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
    files_with = collections.Counter(w for some in words.values() for w in some)
    for file, source in code.items():
        if file.startswith('js/'):
            found += [f'{file}: nobody uses the export {n}' for n in sorted(exports_of(source) - USED_ELSEWHERE) if files_with[n] < 2]
        private = set(re.findall(r'(?<![\w#\'"])#([A-Za-z_]\w*)\s*(?:\(|=|;)', source))
        found += [f'{file}: never uses its #{n}' for n in sorted(private) if len(re.findall(rf'#{n}(?!\w)', source)) == 1 and not re.fullmatch('[0-9a-fA-F]{3,8}', n)]
    # What only a test or a tool uses isn't part of the game either (but for what's made to be typed in the console).
    game = {f: s for f, s in code.items() if not f.startswith('tools/')}
    said = collections.Counter(w for s in game.values() for w in re.findall(r'[\w$]+', s))
    read = set().union(*(some for f, some in words.items() if f in game and not f.startswith('js/config')))
    for file, source in game.items():
        if file == 'js/app/debug/debug-hooks.js':
            continue
        methods = set(re.findall(r'^ +(?:static )?(?:async )?(?:get |set )?\*?([a-z]\w*)\([^()]*\) \{$', source, re.M))
        found += [f'{file}: nobody calls {n}()' for n in sorted(methods - USED_ELSEWHERE) if said[n] < 2]
        if file.startswith('js/config/'):
            settings = set(re.findall(r'(?<![\w$])([A-Z][A-Z0-9_]+):', source))
            found += [f'{file}: nobody reads {n}' for n in sorted(settings - read)]
    in_code = Names(all_code)
    for file, sheet in styles.items():
        selectors = ' '.join(s for s in re.findall(r'([^{}]+)\{', sheet) if not s.strip().startswith('@'))
        found += [f'{file}: nothing has {n}' for n in sorted(set(re.findall(r'[.#][A-Za-z_][\w-]*', selectors))) if n[1:] not in in_code]
    sheets, all_of_it = '\n'.join(styles.values()), '\n'.join(game.values())
    made = set(re.findall(r'(--[\w-]+)\s*:', sheets + all_of_it)) | set(re.findall(r'''['"`](--[\w-]+)['"`]''', all_of_it))
    used = set(re.findall(r'var\((--[\w-]+)', sheets + all_of_it))
    pieces = Names(''.join(re.findall(r'--\w[\w-]*\$\{', all_of_it)))  # var(--room-${n})
    found += [f'css: nobody uses {n}' for n in sorted(made - used) if n not in pieces]
    found += [f'css: {n} is never set' for n in sorted(used - made) if n not in pieces]
    in_scripts = Names('\n'.join(s for f, s in code.items() if f.startswith('js/')) + sheets)
    here = set(re.findall(r'(?:aria-labelledby|for|href)="#?([\w-]+)"', pages['index.html']))
    found += [f'index.html: nothing uses the id {n}' for n in sorted(set(re.findall(r'id="([\w-]+)"', pages['index.html'])) - here) if n not in in_scripts]
    return found


def icons():
    """Every icon the game names is in js/data/screens/icons.js (one that isn't draws a sparkle), and it names every one that's in there."""
    drawn = set(re.findall(r"^  '((?:ui|art):[\w-]+)':", modules['js/data/screens/icons.js'], re.M))
    named = {f: set(re.findall(r"""['"`]((?:ui|art):[a-z][\w-]*)['"`]""", s)) for f, s in code.items() if f != 'js/data/screens/icons.js'}
    in_game = set().union(*(keys for f, keys in named.items() if not f.startswith('tools/')))
    found = [f'{f}: there is no icon {k}' for f, keys in named.items() for k in sorted(keys - drawn)]
    return found + [f'js/data/screens/icons.js: nothing shows {k}' for k in sorted(drawn - in_game) if k.startswith('ui:')]


def one_style():
    """Type has five sizes and every colour has a name (js/data/screens/theme.js), so all of it can change in one place."""
    found = []
    for file, sheet in styles.items():
        for size in re.findall(r'(?<![\w-])font(?:-size)?:\s*([^;}]+)', sheet):
            if 'var(--f-' not in size and size not in ('inherit', '0'):
                found.append(f'{file}: "{size}" is not one of the five sizes of type (--f-small … --f-huge)')
        if file in LIT:
            continue
        for name, value in re.findall(r'([\w-]+)\s*:\s*([^;{}]+);', sheet):
            for colour in re.findall(r'#[0-9a-fA-F]{3,8}\b|\b(?:rgb|hsl)a?\([^)]*\)', re.sub(r'url\([^)]*\)', '', value)):
                if 'mask' not in name:  # there it only says what you see
                    found.append(f'{file}: {name} has a colour of its own, {colour}: take one of js/data/screens/theme.js')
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
    for file in sorted((ROOT / 'tools/golden').glob('*.json')):
        if file.stem not in results:
            found.append(f'{file.name}: no part has it any more')
            if save:
                file.unlink()
    for file, source in modules.items():  # a table has the name of the module its rule is in
        part = file.removeprefix('tools/golden/').removesuffix('.js')
        for module, rule in re.findall(r"^  '(\w+)\.(\w+)': \{", source, re.M) if part in PARTS else []:
            home = f"js/core/{part}/{re.sub('[A-Z]', lambda m: '-' + m[0].lower(), module)}.js"
            if home not in modules:
                found.append(f'{file}: {module}.{rule}: there is no {home}')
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
    page = (ROOT / 'docs/FEATURES.md').read_text()
    chapters = [h.lower() for h in re.findall(r'^## (.+)$', page, re.M) if h.lower() in PARTS]
    if chapters != PARTS:
        found.append(f'FEATURES.md has the parts {", ".join(chapters)}; they are {", ".join(PARTS)}')
    for path in re.findall(r'`((?:config|data|core|services|render|ui|app)/[\w/.-]+|(?:css|tools)/[\w/.-]+)`', page):
        if not (ROOT / 'js' / path).exists() and not (ROOT / path).exists():
            found.append(f'FEATURES.md names {path}, which is not there')
    pairs = {f'{a}+{b}' for a, b in re.findall(r"^\s+\['([a-z0-9-]+)', '([a-z0-9-]+)', ", (ROOT / 'js/data/wildlife/pairs.js').read_text(), re.M)}
    sourced = set(re.findall(r'^\| `(\S+\+\S+)` \| .* \| .*\]\(https?://', (ROOT / 'docs/PAIRS.md').read_text().split('## Left out')[0], re.M))
    found += [f'PAIRS.md has no source for {pair}' for pair in sorted(pairs - sourced)] + [f'PAIRS.md has {pair}, which is no pair' for pair in sorted(sourced - pairs)]
    return found


def main():
    save = '--save' in sys.argv
    if not pathlib.Path(JSC).exists():
        sys.exit('No JavaScriptCore here (macOS has it). Open tools/golden.html in a browser instead.')
    report(f'{len(modules)} modules can be read', syntax())
    report('every name is declared', names())
    report('imports and layers', imports())
    report('nothing unused', unused())
    report('every icon is there', icons())
    report('one style: sizes of type and colours', one_style())
    results = json.loads(jsc('-m', 'tools/check.js'))
    report('species, models, icons, places, rewards, words and colours fit together', results['wrong'])
    if results['wrong']:
        sys.exit('  --   First this: the rules, docs/CONTENT.md and css/theme.css only work with complete data. Nothing is saved.')
    changed = golden(results['golden'], save)
    report(f"{len(results['golden'])} golden outputs" + (', now saved' if save and changed else ''), changed)
    for file, now in {'docs/CONTENT.md': results['content'], 'css/theme.css': results['theme']}.items():
        page = ROOT / file
        old = page.read_text() if page.exists() else ''
        if save:
            page.write_text(now)
        report(f'{file} is up to date', [] if save or old == now else ['it has what was in the data before: run this with --save'])
    report('links, headings, the history and the parts of the game', documents(results['build']))
    report('what agents read', agent_rules())
    sys.exit(1 if problems and not save else 0)


main()
