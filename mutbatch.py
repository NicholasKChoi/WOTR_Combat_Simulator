import re, subprocess, sys

M = '/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/mutate-SGS-229'
RUN = '/home/choin/git/code-factory/scripts/run.sh'
CR = 'components/apps/aoe4-build-order/chart-runs.ts'
LC = 'components/apps/aoe4-build-order/line-chart.tsx'
RS = 'components/apps/aoe4-build-order/results.tsx'
SP = 'components/apps/aoe4-build-order/set-member-picker.tsx'
CL = 'components/apps/aoe4-build-order/chart-legend.tsx'
ZOOM = 'acceptance/aoe4-chart-zoom.spec.ts'
LAB = 'acceptance/aoe4-marker-labels.spec.ts'
POP = 'acceptance/aoe4-population-cap-mark.spec.ts'
ZG = 'zoom set members'
LG = 'marker control on a set'
PG = 'population cap marks of a set'
CAPB = "['ENG 1TC', 'ENG Spear/Longbow into MAA/Crossbow', \"ENG Knight/Longbow (King's Palace)\"]"

BREAKS = {
    'E629': (LC, "const zoom = useChartZoom(end, () => readGridBox(plotElement.current))", "const zoom = useChartZoom(end, () => readGridBox(plotElement.current))\n    useEffect(() => zoom.reset(), [collapsed])", ZOOM, "survives collapse, reorder"),
    'E196': (RS, "const [hoverKind, setHoverKind]", "useEffect(() => setHiddenKinds(new Set()), [result])\n    const [hoverKind, setHoverKind]", LAB, "hidden kinds survive collapsing"),
    'E110': (LC, "const timeMarks = timeMarksToDraw(runs, activePosition, shown, zoomed)", "const timeMarks = markerView.hidden.size > 0 ? [] : timeMarksToDraw(runs, activePosition, shown, zoomed)", POP, "hiding every marker kind and hovering an entry leave the one mark"),
    'Q409': (LC, "mark !== null && (!zoomed || inWindow(mark.at, shown))", "mark !== null && !zoomed", POP, PG),
    'Q356d': (LC, "strokeDasharray={RUN_STROKE_DASH[position]}\n                                                    data-testid=\"chart-time-mark\"", "data-testid=\"chart-time-mark\"", POP, PG),
    'Q355': (RS, "timeMark: chart.timeMark?.(run.result) ?? null,", "timeMark: populationCapMark(run.result),", POP, PG),
    'Q3run': (RS, "timeMark: chart.timeMark?.(run.result) ?? null,", "timeMark: run.position === 3 ? { at: 100, label: 'Population cap' } : (chart.timeMark?.(run.result) ?? null),", POP, PG),
    'Q397': (RS, "const [hoverKind, setHoverKind]", "useEffect(() => setHiddenKinds(new Set()), [activePosition])\n    const [hoverKind, setHoverKind]", POP, PG),
    'PBL': (CR, "    if (hiddenKinds.has('age-up') && ageUpMarkers", "    if (hiddenKinds.size > 0) return []\n    if (hiddenKinds.has('age-up') && ageUpMarkers", LAB, LG),
    'PDASH': (LC, "strokeDasharray={RUN_STROKE_DASH[position]}\n                                                    data-testid=\"chart-run-marker\"", "data-testid=\"chart-run-marker\"", LAB, LG),
    'PCHART': (LC, "{otherAgeUps.map(", "{(testId === 'chart-population' ? [] : otherAgeUps).map(", LAB, LG),
    'P3L': (LC, "drawnRuns.length >= 2 &&", "drawnRuns.length >= 2 && !markerView.hidden.has('age-up') &&", LAB, LG),
    'PTXT': (LC, "data-label={marker.label}\n                                                    data-at={marker.at}\n                                                >\n                                                    <title>{`${marker.label} (${position}.", "data-label={marker.label}\n                                                    data-at={marker.at}\n                                                >\n                                                    <text>x</text><title>{`${marker.label} (${position}.", ZOOM, ZG),
    'PTXTL': (LC, "data-label={marker.label}\n                                                    data-at={marker.at}\n                                                >\n                                                    <title>{`${marker.label} (${position}.", "data-label={marker.label}\n                                                    data-at={marker.at}\n                                                >\n                                                    <text>x</text><title>{`${marker.label} (${position}.", LAB, LG),
    'P794': (CR, "    if (hiddenKinds.has('age-up') && ageUpMarkers", "    if (shown) return []\n    if (hiddenKinds.has('age-up') && ageUpMarkers", ZOOM, ZG),
    'P849': (CR, ".filter((run) => run.position !== activePosition)\n        .flatMap", ".filter((run) => run.position !== activePosition && !(activePosition === 2 && run.position === 1))\n        .flatMap", ZOOM, ZG),
    'P1': (CR, "(shown ? markers.filter((m) => inWindow(m.at, shown)) : [...markers])", "[...markers]", ZOOM, ZG),
    'P2': (CR, ".filter((run) => run.position !== activePosition)\n        .flatMap", ".filter(() => true)\n        .flatMap", ZOOM, ZG),
    'P2L': (CR, ".filter((run) => run.position !== activePosition)\n        .flatMap", ".filter(() => true)\n        .flatMap", LAB, LG),
    'P1L': (CR, "if (hiddenKinds.has('age-up') && ageUpMarkers(active?.markers ?? []).length > 0) return []", "if (false) return []", LAB, LG),
    'P1M': (CR, "if (hiddenKinds.has('age-up') && ageUpMarkers(active?.markers ?? []).length > 0) return []", "if (hiddenKinds.has('age-up')) return []", LAB, LG),
    'P3': (LC, "drawnRuns.length >= 2 &&", "drawnRuns.length >= 1 &&", ZOOM, ZG),
    'P3b': (LC, "{collapsed ? null : (", "{false ? null : (", ZOOM, ZG),
    'D811': (ZOOM, "[0.54, 0.6, 1]", "[0.54, 0.6, 2]", ZOOM, ZG),
    'D784': (ZOOM, "await select(page, RATES, 0.2, 0.58)", "await select(page, RATES, 0.5, 0.58)", ZOOM, ZG),
    'D785': (ZOOM, "await select(page, RATES, 0.2, 0.58)", "await select(page, RATES, 0.2, 0.99)", ZOOM, ZG),
    'D786': (ZOOM, "await select(page, RATES, 0.2, 0.58)", "await select(page, RATES, 0.22, 0.25)", ZOOM, ZG),
    'D834': (ZOOM, "await select(page, RATES, 0.2, 0.7)\n    const shown = await zoomed(page, RATES)\n    const stays", "await select(page, RATES, 0.02, 0.1)\n    const shown = await zoomed(page, RATES)\n    const stays", ZOOM, ZG),
    'P835': (LC, "const drawn = (list: readonly ChartMarker[]) => (zoomed ? list.filter((m) => inWindow(m.at, shown)) : list)", "const drawn = (list: readonly ChartMarker[]) => (zoomed ? [] : list)", ZOOM, ZG),
    'P848': (LC, "const active = activeRun(runs, activePosition)", "const active = runs[0]", ZOOM, ZG),
    'P846': (SP, "aria-pressed={pressed}", "aria-pressed={false}", ZOOM, ZG),
    'P846L': (SP, "aria-pressed={pressed}", "aria-pressed={false}", LAB, LG),
    'P846P': (SP, "aria-pressed={pressed}", "aria-pressed={false}", POP, PG),
    'P831': (LC, "const zoom = useChartZoom(end, () => readGridBox(plotElement.current))", "const zoom = useChartZoom(end, () => readGridBox(plotElement.current))\n    useEffect(() => zoom.reset(), [activePosition])", ZOOM, ZG),
    'L295': (LAB, "const ofOther = members[0].result.markers.filter((m) => m.kind === 'blacksmith').length", "const ofOther = members[0].result.markers.filter((m) => m.kind === 'other').length", LAB, LG),
    'L296': (LAB, "new Set(drawnFor(members, [2, 3]).map((m) => m.dash))", "new Set(drawnFor(members, [2]).map((m) => m.dash))", LAB, LG),
    'L312': (LAB, "setMemberBody('No age-up member', 600, 2)", "shipped(councilHall)", LAB, LG),
    'L321': (CL, "const kinds = CHART_MARKER_KINDS.filter((kind) => markers.some((m) => m.kind === kind))", "const kinds = CHART_MARKER_KINDS.filter((kind) => kind === 'age-up' || markers.some((m) => m.kind === kind))", LAB, LG),
    'L329': (LAB, "const ofKind = (member: SetMember) => member.result.markers.filter((m) => m.kind === 'blacksmith').length", "const ofKind = (member: SetMember) => member.result.markers.filter((m) => m.kind === 'other').length", LAB, LG),
    'L330': (LAB, "const ofKind = (member: SetMember) => member.result.markers.filter((m) => m.kind === 'blacksmith').length", "const ofKind = (member: SetMember) => member.result.markers.filter((m) => m.kind === 'economy').length", LAB, LG),
    'P335': (RS, "const [hoverKind, setHoverKind]", "useEffect(() => setHiddenKinds(new Set()), [activePosition])\n    const [hoverKind, setHoverKind]", LAB, LG),
    'C343': (POP, CAPB, CAPB.replace("'ENG 1TC'", "\"ENG Knight/Longbow (King's Palace)\""), POP, PG),
    'C344': (POP, CAPB, CAPB.replace("'ENG Spear/Longbow into MAA/Crossbow'", "\"ENG Knight/Longbow (King's Palace)\""), POP, PG),
    'C345': (POP, CAPB, CAPB.replace("'ENG 1TC'", "'ENG Spear/Longbow into MAA/Crossbow'"), POP, PG),
    'C346': (POP, CAPB, CAPB.replace("\"ENG Knight/Longbow (King's Palace)\"", "'ENG 1TC'"), POP, PG),
    'Q4': (LC, "labelled: run.position === activePosition,", "labelled: true,", POP, PG),
    'Q6': (LC, "labelled: run.position === activePosition,", "labelled: run.position === 1,", POP, PG),
    'Q370': (LC, "{markLabelled ? null : <title>{markTitle}</title>}", "<title>{markTitle}</title>", POP, PG),
    'Q371': (LC, "{markLabelled ? null : <title>{markTitle}</title>}", "{null}", POP, PG),
    'Q369': (LC, "offset: 0,\n                                                                  dy: -4,", "offset: 40,\n                                                                  dy: -4,", POP, PG),
    'Q8': (LC, "mark !== null && (!zoomed || inWindow(mark.at, shown))", "mark !== null", POP, PG),
    'Q385': (LC, "labelled: run.position === activePosition,", "labelled: run.position === activePosition,", POP, PG),
    'Q422': (LC, "return runs.flatMap((run) =>\n        timeMarkDrawn", "if (runs.find((r) => r.position === activePosition)?.timeMark === null) return []\n    return runs.flatMap((run) =>\n        timeMarkDrawn", POP, PG),
    'Q394': (LC, "const timeMarks = timeMarksToDraw(runs, activePosition, shown, zoomed)", "const timeMarks = markerView.hidden.size > 0 ? [] : timeMarksToDraw(runs, activePosition, shown, zoomed)", POP, PG),
    'Q398': (LC, "const timeMarks = timeMarksToDraw(runs, activePosition, shown, zoomed)", "const timeMarks = markerView.hidden.size > 0 && activePosition === 2 ? [] : timeMarksToDraw(runs, activePosition, shown, zoomed)", POP, PG),
    'Q391': (LC, "const timeMarks = timeMarksToDraw(runs, activePosition, shown, zoomed)", "const timeMarks = markerView.labelKind ? [] : timeMarksToDraw(runs, activePosition, shown, zoomed)", POP, PG),
    'Q385b': (LC, "const timeMarks = timeMarksToDraw(runs, activePosition, shown, zoomed)", "const timeMarks = timeMarksToDraw(runs, activePosition, shown, zoomed).filter((m) => m.position !== 2)", POP, PG),
    'Q388': (LC, "const visible = drawn(visibleMarkers(active.markers, markerView.hidden))", "const visible = drawn(visibleMarkers([], markerView.hidden))", POP, PG),
    'Q393': (LC, "const visible = drawn(visibleMarkers(active.markers, markerView.hidden))", "const visible = drawn(active.markers)", POP, PG),
    'Q390': (CL, "data-active={kind === active ? 'true' : undefined}", "data-active={undefined}", POP, PG),
    'Q410': (LC, "data-zoom-from={zoomed ? shown.from : undefined}", "data-zoom-from={shown.from}", POP, PG),
    'Q411': (LC, "const timeMarks = timeMarksToDraw(runs, activePosition, shown, zoomed)", "const timeMarks = testId === 'chart-population' ? [] : timeMarksToDraw(runs, activePosition, shown, zoomed)", POP, PG),
    'Q413': ('components/apps/aoe4-build-order/use-chart-zoom.ts', "reset: () => setStored(null)", "reset: () => undefined", POP, PG),
    'Q408': (POP, "[[0.833, 0.933, [1]], [0.925, 0.99, [2]]]", "[[0.833, 0.933, [1, 2]], [0.925, 0.99, [2]]]", POP, PG),
    'F815': (LC, "{collapsed ? null : (", "{false ? null : (", ZOOM, ZG),
    'Q424': (LC, "{markLabelled ? null : <title>{markTitle}</title>}", "{null}", POP, PG),
}


def run(name):
    path, old, new, spec, grep = BREAKS[name]
    full = f'{M}/{path}'
    s = open(full).read()
    if old not in s:
        print(name, 'OLD NOT FOUND')
        return
    open(full, 'w').write(s.replace(old, new, 1))
    cmd = f'timeout 300 npx playwright test {spec} --reporter=line --retries=0 -g "{grep}" 2>&1'
    r = subprocess.run(['bash', RUN, M, cmd], capture_output=True, text=True)
    out = r.stdout + r.stderr
    subprocess.run(['git', 'checkout', '--', path], cwd=M)
    d = subprocess.run(['git', 'diff', '--exit-code', '--quiet'], cwd=M).returncode
    blocks = re.split(r'\n\s+\d+\) \[chromium\]', out)[1:]
    fails = []
    for b in blocks:
        t = re.search(r'(aoe4-[\w.-]+\.spec\.ts):(\d+)', b)
        frames = re.findall(r'at [^\n]*?(aoe4-[\w.-]+\.spec\.ts:\d+):\d+', b)
        caret = re.findall(r'^\s*>\s*(\d+) \|', b, re.M)
        em = re.search(r'Error: ([^\n]*)', b)
        fails.append((t.group(2) if t else '?', frames[:1], 'caret', caret[:1], (em.group(1)[:70] if em else '')))
    print(name, 'reset', d, fails, re.findall(r'\d+ (?:passed|failed)', out))
    sys.stdout.flush()


for n in sys.argv[1:]:
    run(n)
