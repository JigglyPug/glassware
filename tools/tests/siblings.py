#!/usr/bin/env python3
"""Sibling scripts can't drift apart.

The scripts in a family (the Molten scripts, Kaleidoscope and its phone version) share their features. Every setting
row in their panels, and every counter, is listed once in tools/siblings.json under a feature, and every sibling says
how it has that feature: the row's title in its own panel ("A + B" for two rows), "has: <how>" when it has it in a way
this can't read (a card, an automatic default), or "no: <why not>" (a site that doesn't have the thing, the phone
keeping its panel simple). A feature only some siblings have can say "why" once for all the others. This fails when:
  - a sibling has a row or counter the list doesn't mention (a feature added to one script only: declare it for the
    others, or give the reason they go without),
  - the list names a row a sibling doesn't have any more (a feature lost on the way),
  - a feature leaves a sibling out, or gives a reason that's empty.
python3 tools/tests/siblings.py [--rows]   (--rows prints what it reads from each panel). tools/check.py runs it."""
import json, os, re, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.dirname(HERE)
LIST = os.path.join(HERE, 'siblings.json')

# the panel-row helpers: their title is the first string after the parent (or after the setting's key, in Discord's)
ROW = re.compile(r"""(?:\b(?:toggleRow|sliderRow|selectRow|choiceRow)\(\s*[\w.]+\s*,\s*|\bthis\.(?:tgl|sl|ch|lsl)\(\s*'\w+'\s*,\s*|\bthis\.row\(\s*)'((?:[^'\\]|\\.)+)'""")
COUNTER = re.compile(r"""COUNTS\.line\([\s\S]{0,400}?,\s*'(\w+)'\)""")
# a title picked by the site ("IS_MUSIC ? 'Lava animation' : 'Lava background'"): both count
TERN = re.compile(r"""\b(?:toggleRow|sliderRow|selectRow|choiceRow)\(\s*[\w.]+\s*,\s*[\w.!]+\s*\?\s*'((?:[^'\\]|\\.)+)'\s*:\s*'((?:[^'\\]|\\.)+)'""")
SECTION = re.compile(r"""\b(?:section|labelBlock)\(\s*(?:[\w.]+\s*,\s*)?'((?:[^'\\]|\\.)+)'""")


def rows(path, sections=False):
    """Every setting title in a script's panel, its counters as "counter: <key>", and with sections=True its section
    and label titles as "section: <title>" (for families whose differences are whole sections)."""
    s = open(os.path.join(R, path, os.path.basename(path) + '.user.js'), encoding='utf-8').read()
    un = lambda t: t.replace("\\'", "'")
    out = {un(m.group(1)) for m in ROW.finditer(s)}
    for m in TERN.finditer(s): out |= {un(m.group(1)), un(m.group(2))}
    out |= {'counter: ' + k for k in COUNTER.findall(s)}
    if sections: out |= {'section: ' + un(m.group(1)) for m in SECTION.finditer(s)}
    return out


def check(data=None):
    data = data if data is not None else json.load(open(LIST, encoding='utf-8'))
    bad = []
    for fam, spec in data.items():
        members, feats = spec['scripts'], spec['features']
        found = {m: rows(m, spec.get('sections', False)) for m in members}
        used = {m: set() for m in members}
        for name, how in feats.items():
            why = how.get('why')   # a feature only some siblings have: the rest go without, for this reason
            if why is not None and len(why.strip()) < 8: bad.append(f'{fam}: "{name}" gives no real reason in "why"')
            for m in members:
                v = how.get(m, ('no: ' + why) if why else None)
                if v is None: bad.append(f'{fam}: "{name}" says nothing about {m}'); continue
                if v.startswith(('no:', 'has:')):   # goes without it, or has it but not as a row this can read
                    if len(v.split(':', 1)[1].strip()) < 8: bad.append(f'{fam}: "{name}" says "{v}" for {m} without a reason')
                    continue
                for t in v.split(' + '):   # one feature can be two rows in a panel ("Match the title bar" + its tone)
                    if t not in found[m]: bad.append(f'{fam}: {m} lost "{t}" ("{name}"); bring it back or say why it goes without')
                    used[m].add(t)
            for m in how:
                if m != 'why' and m not in members: bad.append(f'{fam}: "{name}" names {m}, which isn\'t in the family')
        for m in members:
            for t in sorted(found[m] - used[m]):
                bad.append(f'{fam}: {m} has "{t}", which tools/siblings.json doesn\'t list: add it as a feature and say how each sibling has it')
    return bad


if __name__ == '__main__':
    data = json.load(open(LIST, encoding='utf-8'))
    if '--rows' in sys.argv:
        for fam, spec in data.items():
            for m in spec['scripts']: print(m, sorted(rows(m, spec.get('sections', False))))
        sys.exit(0)
    bad = check(data)
    print('== siblings: ' + ('clean (' + ', '.join(f'{f}: {len(s["features"])} features in {len(s["scripts"])} scripts' for f, s in data.items()) + ')' if not bad
                             else f'{len(bad)} issue(s)\n' + '\n'.join('   ' + b for b in bad)))
    sys.exit(1 if bad else 0)
