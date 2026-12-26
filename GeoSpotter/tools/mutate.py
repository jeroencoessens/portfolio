#!/usr/bin/env python3
"""Would anyone notice? Changes the rules in js/core one little thing at a time (a number, a < or +, a whole statement) and
runs the golden outputs again: whatever stays the same is a change nobody would notice, here or in the Unity app.

    python3 GeoSpotter/tools/mutate.py photo          only the rules of the photo game (any part of the game, or a piece of a file's path)
    python3 GeoSpotter/tools/mutate.py                every rule: a few minutes

Many of the changes it prints are harmless (`<` for `<=` between two distances, a start value that's overwritten). For the
others, add a row or a step to tools/golden/<part>.js. It works on copies; nothing here changes."""

import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from queue import Queue

HERE = pathlib.Path(__file__).resolve().parent.parent
JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
RUN = """import { runGolden } from './tools/golden.js';
const o = runGolden();
for (const k of Object.keys(o).sort()) print(k + '\\t' + JSON.stringify(o[k]));
"""
TIMEOUT_S = 6  # a run takes half a second; a change that makes a loop endless is noticed too
WORKERS = max(2, (os.cpu_count() or 4) - 2)


def code_only(s):
    """The source with comments, strings and regular expressions as spaces (the same length), so only code is changed."""
    out, i, n = list(s), 0, len(s)

    def blank(a, b):
        for k in range(a, b):
            if out[k] != '\n':
                out[k] = ' '

    while i < n:
        c = s[i]
        if s.startswith('//', i):
            j = s.find('\n', i)
            j = n if j < 0 else j
        elif s.startswith('/*', i):
            j = s.find('*/', i) + 2
        elif c in '\'"':
            j = i + 1
            while s[j] != c:
                j += 2 if s[j] == '\\' else 1
            j += 1
        elif c == '`':
            j, depth = i + 1, 0
            while s[j] != '`' or depth:
                if s[j] == '\\' or s.startswith('${', j):
                    depth += s[j] == '$'
                    j += 1
                elif s[j] == '}' and depth:
                    depth -= 1
                j += 1
            j += 1
        elif c == '/' and re.search(r'[(,=:\[!&|?{};\n]\s*$', s[max(0, i - 20):i]):
            j, in_class = i + 1, False
            while s[j] != '/' or in_class:
                if s[j] == '\\':
                    j += 1
                elif s[j] in '[]':
                    in_class = s[j] == '['
                j += 1
            j += 1
        else:
            i += 1
            continue
        blank(i, j)
        i = j
    return ''.join(out)


SWAPS = [  # (what to look for, what it becomes)
    (r'===', '!=='), (r'!==', '==='), (r'&&(?!=)', '||'), (r'\|\|(?!=)', '&&'),
    (r'(?<![=<>!-])<(?![=<>])', '<='), (r'(?<![=<>!-])<(?![=<>])', '>'), (r'(?<![=<>!-])>(?![=<>])', '>='), (r'(?<![=<>!-])>(?![=<>])', '<'),
    (r'(?<![=<>!-])<=', '<'), (r'(?<![=<>!-])<=', '>'), (r'(?<![=<>!-])>=', '>'), (r'(?<![=<>!-])>=', '<'),
    (r'(?<=[\w)\]] )\+(?= [\w(\[$])', '-'), (r'(?<=[\w)\]] )-(?= [\w(\[$])', '+'), (r'(?<=[\w)\]] )\*(?= [\w(\[$])', '/'), (r'(?<=[\w)\]] )/(?= [\w(\[$])', '*'),
    (r'\+=', '-='), (r'-=', '+='), (r'(?<![\w.])true(?!\w)', 'false'), (r'(?<![\w.])false(?!\w)', 'true'),
    (r'Math\.min(?!\w)', 'Math.max'), (r'Math\.max(?!\w)', 'Math.min'), (r'Math\.floor(?!\w)', 'Math.ceil'), (r'Math\.ceil(?!\w)', 'Math.floor'), (r'Math\.round(?!\w)', 'Math.floor'),
    (r'(?<=[(&|=?:,;{\s])!(?=[\w(])', ''),
]
STATEMENT = re.compile(r'^(this|[a-z]\w*)[\w.#\[\]()?]*(\s*[-+*/|&?]*=\s|\()')
KEYWORD = re.compile(r'^(if|for|while|return|switch|const|let|import|export|function|super)\b')


def changes(src):
    """Every (from, to, new text) worth trying in this source."""
    code = code_only(src)
    for x in re.finditer(r'(?<![\w.$#])\d+(?:\.\d+)?(?:e\d+)?(?![\w.])', code):
        t = x.group()
        yield x.start(), x.end(), repr(float(t) * 1.07 + 0.013) if '.' in t or 'e' in t else str(int(t) + 1)
    for pattern, new in SWAPS:
        for x in re.finditer(pattern, code):
            if src[x.start():x.end()] != new:
                yield x.start(), x.end(), new
    pos = 0
    for line in code.split('\n'):  # whole statements: left out; whole answers: undefined
        t = line.strip()
        a = pos + line.find(t)
        if t.endswith(';') and STATEMENT.match(t) and not KEYWORD.match(t):
            yield a, a + len(t), ';'
        if re.match(r'^return\b.+;$', t):
            yield a, a + len(t), 'return undefined;'
        pos += len(line) + 1


def answers(folder):
    try:
        p = subprocess.run([JSC, '-m', 'run.mjs'], cwd=folder, capture_output=True, text=True, timeout=TIMEOUT_S, stdin=subprocess.DEVNULL)
    except subprocess.TimeoutExpired:
        return None
    return p.stdout if p.returncode == 0 and 'Exception' not in p.stderr else None


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else ''
    with tempfile.TemporaryDirectory() as tmp:
        folders = Queue()
        for i in range(WORKERS):
            d = pathlib.Path(tmp) / str(i)
            shutil.copytree(HERE / 'js', d / 'js')
            shutil.copytree(HERE / 'tools', d / 'tools', ignore=shutil.ignore_patterns('*.json', '*.html', '*.py'))
            (d / 'run.mjs').write_text(RUN)
            folders.put(d)
        right = answers(pathlib.Path(tmp) / '0')
        if not right:
            sys.exit('The golden outputs don\'t run: tools/check.py says why.')

        def noticed(job):
            name, src, a, b, new = job
            d = folders.get()
            try:
                f = d / 'js/core' / name
                f.write_text(src[:a] + new + src[b:])
                got = answers(d)
                f.write_text(src)
            finally:
                folders.put(d)
            return job, got != right

        rules = {str(f.relative_to(HERE / 'js/core')): f.read_text() for f in sorted((HERE / 'js/core').rglob('*.js'))}
        jobs = [(name, src, *c) for name, src in rules.items() if only in name for c in changes(src)]
        tried, missed = {}, {}
        with ThreadPoolExecutor(WORKERS) as pool:
            for (name, src, a, b, new), seen in pool.map(noticed, jobs):
                tried[name] = tried.get(name, 0) + 1
                if not seen:
                    line = src.count('\n', 0, a) + 1
                    missed.setdefault(name, []).append(f'   {line}: {src[a:b][:50]!r} → {new[:24]!r}   | {src.splitlines()[line - 1].strip()[:140]}')
    for name in tried:
        print(f'{name}: {tried[name]} changes, {len(missed.get(name, []))} nobody noticed', *missed.get(name, []), sep='\n')
    print(f'\n{sum(tried.values())} changes, {sum(map(len, missed.values()))} nobody noticed')


if __name__ == '__main__':
    main()
