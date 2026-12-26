"""Names that a module uses but that nobody declares where it can see them: what's left behind when something moves or gets another name.
There is no build step here to notice, and a browser only says so once that line runs. tools/check.py asks this of every module.

It reads the words and brackets of a module, not its grammar, so it knows our own way of writing (semicolons, no labels, no `var`
before its time). Where it can't be sure, it stays silent.
"""
import re

KEYWORDS = set('''as async await break case catch class const continue default delete do else export extends false finally for from function get if
    import in instanceof let new null of return set static super switch this throw true try typeof undefined var void while yield'''.split())
# What a browser has. A new one: add it.
BROWSER = set('''Array Blob Boolean CSS CustomEvent DOMMatrix DataTransfer Date DeviceOrientationEvent Element Error Event File Float32Array Float64Array FormData Image
    Infinity Int32Array IntersectionObserver JSON KeyboardEvent Map Math NaN Number Object Path2D PointerEvent Promise Proxy ResizeObserver Response Set
    String Symbol TextDecoder TextEncoder URL URLSearchParams Uint16Array Uint32Array Uint8Array Uint8ClampedArray WeakMap WeakSet AbortController AbortSignal
    DOMException HTMLInputElement HTMLSelectElement NodeFilter getSelection
    AudioContext DecompressionStream
    addEventListener alert arguments caches cancelAnimationFrame clearInterval clearTimeout console createImageBitmap crypto customElements decodeURIComponent
    devicePixelRatio dispatchEvent document encodeURIComponent fetch getComputedStyle globalThis history indexedDB innerHeight innerWidth isFinite isNaN
    localStorage sessionStorage location matchMedia navigator parseFloat parseInt performance prompt queueMicrotask removeEventListener requestAnimationFrame
    requestIdleCallback screen scrollTo self setInterval setTimeout structuredClone visualViewport webkitAudioContext window'''.split())
TOKEN = re.compile(r'''(?P<skip>\s+|//[^\n]*|/\*.*?\*/)|(?P<text>'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|(?P<name>[#@]?(?:[^\W\d]|\$)[\w$]*)|(?P<number>\.?\d[\w.]*)|(?P<sign>=>|\.\.\.|\?\.(?!\d)|[^\w\s])''', re.S)
REGEX = re.compile(r'/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\[\n])+/[a-z]*')
BEFORE_A_REGEX = set('( , = : [ ! & | ? { } ; => return typeof case + ~'.split())
OPEN, CLOSE = {'(': ')', '[': ']', '{': '}'}, {')', ']', '}'}
NO_PARAMETERS = {'if', 'for', 'while', 'switch', 'with'}


def tokens(source):
    """[(word or sign, where)]: texts are '""', and what's in `${…}` stands between brackets."""
    out, at, inside = [], 0, []  # inside: for each `${` we're in, how many { are open in it

    def template():
        """From within a `…` to its end, or to the next `${`."""
        nonlocal at
        found = re.compile(r'(?:\\.|\$(?!\{)|[^`\\$])*(`|\$\{)', re.S).match(source, at)
        out.append(('""' if found[1] == '`' else '(', at))
        at = found.end()
        if found[1] != '`':
            inside.append(0)

    while at < len(source):
        last = out[-1][0] if out else ';'
        regex = REGEX.match(source, at) if source[at] == '/' and last in BEFORE_A_REGEX and source[at + 1] not in '/*' else None
        if regex:
            out.append(('""', at))
            at = regex.end()
            continue
        if source[at] == '`':
            at += 1
            template()
            continue
        found = TOKEN.match(source, at)
        word = found[0]
        if inside and word == '}' and not inside[-1]:
            inside.pop()
            out.append((')', at))
            at += 1
            template()
            continue
        if inside and word in '{}':
            inside[-1] += 1 if word == '{' else -1
        if not found['skip']:
            out.append(('""' if found['text'] else '0' if found['number'] else word, at))
        at = found.end()
    return out


def undeclared(source):
    """[(name, line)]"""
    all_of_it = tokens(source)
    word = [w for w, _ in all_of_it] + [';', ';']
    end, start, around, stack = {}, {}, [], []  # where each bracket closes, where each one that closes began, and which one every word is in
    for i, w in enumerate(word):
        if w in CLOSE and stack:
            start[i] = stack[-1]
            end[stack.pop()] = i
        around.append(stack[-1] if stack else -1)
        if w in OPEN:
            stack.append(i)
    end[-1] = len(word)
    seen = {}  # name → [(from, to)]: where it can be seen
    is_name = lambda w: (w[0].isalpha() or w[0] in '_$') and w not in KEYWORDS

    def declare(names, start, stop):
        for name in names:
            seen.setdefault(name, []).append((start, stop))

    def stop_of(i):
        """Where an expression ends that starts at i."""
        while i < len(word) and word[i] not in CLOSE and word[i] not in (',', ';'):
            i = end[i] + 1 if word[i] in OPEN else i + 1
        return i

    def bound(i, stop):
        """The names a pattern makes: `{ a, b: c = 1, ...rest }`, or a list of parameters."""
        names = []
        while i < stop:
            if word[i] in OPEN:
                names += bound(i + 1, end[i])
                i = end[i]
            elif word[i] == '=':
                i = stop_of(i + 1) - 1
            elif is_name(word[i]) and word[i + 1] != ':':
                names.append(word[i])
            i += 1
        return names

    not_used = set()  # keys, methods and fields
    for i, w in enumerate(word[:-2]):
        here = around[i]
        before, after = word[i - 1] if i else ';', word[i + 1]
        if w == 'import' and after not in ('(', '.') or w == 'export' and after == '{' and word[end[i + 1] + 1] == 'from':
            stop = word.index('""', i)
            if w == 'import':
                declare([word[j] for j in range(i + 1, stop) if is_name(word[j]) and word[j + 1] != 'as'], 0, len(word))
            not_used.update(range(i, stop))
        elif w in ('const', 'let', 'var'):
            scope = around[here] if here >= 0 and word[here] == '(' else here  # for (const …) { … }
            j = i + 1
            while True:
                stop = end[j] + 1 if word[j] in OPEN else j + 1
                declare(bound(j, stop), scope, end[scope])
                j = stop_of(stop)
                if word[j] != ',':
                    break
                j += 1
        elif w in ('function', 'class') and is_name(word[i + 2] if after == '*' else after):
            declare([word[i + 2] if after == '*' else after], here, end[here])
        elif w == '=>':
            first = start[i - 1] if before == ')' else i - 1
            declare(bound(first, i), first, end[i + 1] if after == '{' else stop_of(i + 1))
        elif w == '(' and word[end.get(i, i) + 1] == '{' and before not in NO_PARAMETERS:
            declare(bound(i, end[i] + 1), i, end[end[i] + 1])
            if before != 'catch':
                not_used.add(i - 1)  # the name of a method
        if after == ':' and before in ('{', ',') or here >= 0 and word[here] == '{' and before in ('{', ';', '}', 'static') and after in ('=', ';') and 'class' in word[max(0, here - 5):here]:
            not_used.add(i)
    found = {}
    for i, w in enumerate(word[:-2]):
        if is_name(w) and i not in not_used and w not in BROWSER and (not i or word[i - 1] not in ('.', '?.')):
            if not any(a <= i <= b for a, b in seen.get(w, [])):
                found.setdefault(w, source.count('\n', 0, all_of_it[i][1]) + 1)
    return list(found.items())
