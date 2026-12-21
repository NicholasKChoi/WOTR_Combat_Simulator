import { describe, expect, it } from 'vitest'
import { listBuilds } from './builds'
import type { BuildOrder, BuildOrderIssue, BuildStep, NodeRef } from './model'
import { formatBuildOrderText, formatBuildStep, parseBuildOrderText, textCiv } from './parse-text'
import { SIM_INPUT_BOUNDS, buildOrderCatalog, checkBuildOrder } from './schema'
import { ENGLISH } from './test-helpers'

function parsed(text: string) {
    const result = parseBuildOrderText(text)
    if (result.ok === false) {
        throw new Error(`expected ok, got ${JSON.stringify(result.issues)}`)
    }
    return result
}

function issues(text: string): BuildOrderIssue[] {
    const result = parseBuildOrderText(text)
    if (result.ok === true) {
        throw new Error(`expected issues, got ${JSON.stringify(result.order)}`)
    }
    return result.issues
}

function onlyIssue(text: string): BuildOrderIssue {
    const found = issues(text)
    expect(found).toHaveLength(1)
    return found[0]
}

function step(text: string) {
    return parsed(text).order.steps[0]
}

// A node token that is not a catalog node: the grammar reads it, validation rejects it.
const X9 = 'x9' as NodeRef
const PASTED = 'Pasted build order'

function validationCode(text: string): string | undefined {
    const result = checkBuildOrder(parsed(`start -> sheep\n${text}`).order, buildOrderCatalog(ENGLISH))
    return result.ok === false ? result.issues[0].code : undefined
}

const representable: BuildOrder = {
    civ: 'english',
    name: 'Every action',
    start: { villagers: { sheep: 4, wood: 2, 'gold#2': 1 }, rally: 'sheep' },
    steps: [
        { action: 'produce', unit: 'villager', producer: 'capital-town-center', count: 3, rally: 'sheep', walkSeconds: 4 },
        { action: 'produce', unit: 'villager', producer: 'capital-town-center', rally: 'gold#3' },
        { action: 'build', building: 'mining-camp', from: 'wood', then: 'gold#2' },
        { trigger: { kind: 'depleted', node: 'berry' }, action: 'move', count: 6, from: 'berry', to: 'farm' },
        { trigger: { kind: 'depleted', node: 'gold' }, reaction: true, action: 'move', count: 'all', from: 'gold', to: 'gold#2', walkSeconds: 2 },
        { trigger: { kind: 'bank', resource: 'wood', atLeast: 400 }, action: 'build', building: 'lumber-camp', from: 'wood' },
        { trigger: { kind: 'depleted', node: 'gold#2' }, reaction: true, action: 'rally', producer: 'capital-town-center', to: 'gold#4' },
        { trigger: { kind: 'time', seconds: 45 }, action: 'build', building: 'house', builders: 2, from: 'wood', then: 'wood', walkSeconds: 6 },
        { trigger: { kind: 'villagers', count: 9 }, action: 'build', building: 'mill', from: 'sheep', then: 'berry' },
        { action: 'build', building: 'house', from: 'wood' },
        { action: 'research', tech: 'wheelbarrow', at: 'mill' },
        { action: 'research', tech: 'veteran-longbowmen' },
        { action: 'move', count: 3, from: 'sheep', to: 'berry', walkSeconds: 5 },
        { action: 'move', count: 0, from: 'gold', to: 'stone' },
        { trigger: { kind: 'time', seconds: 3600 }, action: 'produce', unit: 'longbowman', producer: 'archery-range', instance: 1, count: 5 },
        { action: 'produce', unit: 'villager', producer: 'capital-town-center', instance: 0 },
        { action: 'produce', unit: 'villager', producer: 'capital-town-center', walkSeconds: 4 },
        { action: 'pause', producer: 'capital-town-center', instance: 1 },
        { action: 'pause', producer: 'capital-town-center' },
        { action: 'build', building: 'farm', from: 'wood', repeat: 9 },
        { action: 'build', building: 'farm', builders: 2, from: 'wood', then: 'farm', walkSeconds: 3, repeat: 1 },
        { trigger: { kind: 'time', seconds: 90 }, action: 'build', building: 'farm', from: 'wood', repeat: 2 },
        { trigger: { kind: 'depleted', node: 'gold' }, reaction: true, action: 'move', count: 'all', from: 'gold', to: 'gold#2', walkSeconds: 2, repeat: 3 },
        { action: 'move', count: 1, from: 'sheep', to: 'berry', repeat: 3 },
        { action: 'research', tech: 'wheelbarrow', at: 'mill', repeat: 2 },
        { action: 'rally', producer: 'capital-town-center', instance: 1, to: 'wood', walkSeconds: 3 },
        { trigger: { kind: 'villagers', count: 0 }, action: 'rally', producer: 'kings-palace', to: 'farm' },
    ],
}

describe('round trip', () => {
    it('re-parses a paste-representable order to equal start and steps', () => {
        const result = parsed(formatBuildOrderText(representable))
        expect(result.order.start).toStrictEqual(representable.start)
        expect(result.order.steps).toStrictEqual(representable.steps)
    })

    // The formatter is a function of the order, so an equal re-parsed order formats to the same text.
    it('re-parses a formatted Abbasid order to the same civ, start and steps', () => {
        const abbasid: BuildOrder = { ...representable, civ: 'abbasid', name: PASTED }
        expect(parsedOrPartial(formatBuildOrderText(abbasid)).order).toStrictEqual(abbasid)
    })

    it('drops an explicit civ: english line when formatting the parsed order', () => {
        const order = parsed('civ: english\nstart -> sheep\npause capital-town-center').order
        expect(formatBuildOrderText(order)).toBe('start -> sheep\npause capital-town-center')
    })
})

describe('order metadata', () => {
    it.each(['', '# only a comment\n\n', 'start -> sheep', 'pause capital-town-center'])('is fixed for %j', (text) => {
        const { order } = parsed(text)
        expect(order.civ).toBe('english')
        expect(order.name).toBe('Pasted build order')
        expect('source' in order).toBe(false)
    })

    it('treats empty and comment-only text as no steps and no start', () => {
        for (const text of ['', '  \n\t\n# c\n   # indented comment']) {
            const result = parsed(text)
            expect(result.order.steps).toEqual([])
            expect('start' in result.order).toBe(false)
            expect(result.lines).toStrictEqual({ steps: [] })
        }
    })
})

// The order and lines a parse gives, from the ok result or the partial order.
function parsedOrPartial(text: string) {
    const result = parseBuildOrderText(text)
    return result.ok ? result : result.partial
}

// Each civ line's issue, as [line, message after the line prefix], with the issues of other lines. Every text that
// gives english names abbasid somewhere, so a civ read by substring gets it wrong.
const CIV_CASES: [string, string, 'english' | 'abbasid', [number, string][]][] = [
    ['valid', 'civ: abbasid\nstart -> sheep', 'abbasid', []],
    ['explicit english', 'civ: english\n# not abbasid\nstart -> sheep', 'english', []],
    ['absent', 'start -> sheep\n# not abbasid\npause a', 'english', []],
    ['after blank, comment and #search lines', '\n# opener\n#search hole A 1..2\nciv: abbasid\npause a', 'abbasid', []],
    ['unknown', 'civ: french\n# not abbasid\npause a', 'english', [[1, 'unknown civ "french"']]],
    ['a prototype name', 'civ: constructor\n# not abbasid\npause a', 'english', [[1, 'unknown civ "constructor"']]],
    ['no id', 'civ:\n# not abbasid\npause a', 'english', [[1, 'expected a civ id, got end of line']]],
    ['an extra token', 'civ: abbasid extra\npause a', 'english', [[1, "unexpected token 'extra'"]]],
    ['after the start line', 'start -> sheep\nciv: abbasid', 'english', [[2, 'the civ line must come before the start line and every step']]],
    ['after a step', 'pause a\nciv: abbasid', 'english', [[2, 'the civ line must come before the start line and every step']]],
    ['after a line that fails syntax', 'fly\nciv: abbasid', 'english', [[1, "expected a trigger or action, got 'fly'"], [2, 'the civ line must come before the start line and every step']]],
    ['a duplicate after a valid first', 'civ: abbasid\nciv: english\npause a', 'abbasid', [[2, 'only one civ line is allowed']]],
    ['a valid second after an invalid first', 'civ: french\nciv: abbasid\npause a', 'english', [[1, 'unknown civ "french"'], [2, 'only one civ line is allowed']]],
    ['glued civ:abbasid', 'civ:abbasid\npause a', 'english', [[1, "expected a trigger or action, got 'civ:abbasid'"]]],
]

describe('civ line', () => {
    it('sets the civ and its line, keeping the other lines numbered as written', () => {
        const result = parsed('civ: abbasid\nstart -> sheep\n\npause a')
        expect(result.order.civ).toBe('abbasid')
        expect(result.lines).toStrictEqual({ civ: 1, start: 2, steps: [4] })
    })

    it('gives english and no civ line without one', () => {
        const result = parsed('start -> sheep\npause a')
        expect(result.order.civ).toBe('english')
        expect('civ' in result.lines).toBe(false)
    })

    it('accepts an explicit civ: english as the civ line', () => {
        const result = parseBuildOrderText('civ: english\nstart -> sheep')
        expect(result.ok).toBe(true)
        expect(parsedOrPartial('civ: english\nstart -> sheep').lines).toStrictEqual({ civ: 1, start: 2, steps: [] })
    })

    it('allows blank, comment and #search lines before it, which keep their line numbers', () => {
        const result = parsedOrPartial('\n# opener\n#search hole A 1..2\nciv: abbasid\nstart -> sheep\npause a')
        expect(result.order.civ).toBe('abbasid')
        expect(result.lines).toStrictEqual({ civ: 4, start: 5, steps: [6] })
    })

    it.each(CIV_CASES)('gives the civ and one syntax issue per bad civ line for %s', (_label, text, civ, expected) => {
        const result = parseBuildOrderText(text)
        const found = result.ok ? [] : result.issues
        expect(found).toStrictEqual(expected.map(([line, message]) => ({ code: 'syntax', message: `line ${line}: ${message}`, line })))
        expect(parsedOrPartial(text).order.civ).toBe(civ)
    })
})

describe('textCiv', () => {
    const TEMPLATE_ROW: [string, string, 'english', [number, string][]] = ['a hole step line before the civ line', '#search hole A 1..2\nbuild house from wood x{A}\nciv: abbasid', 'english', []]

    it.each([...CIV_CASES, TEMPLATE_ROW])('agrees with the parsed civ for %s', (_label, text, civ) => {
        expect(textCiv(text)).toBe(civ)
        expect(textCiv(text)).toBe(parsedOrPartial(text).order.civ)
    })
})

describe('line map', () => {
    it('matches the design example with a start line', () => {
        const result = parsed('start 6 sheep -> sheep\n# opener\n@0:00 produce villager from capital-town-center x3')
        expect(result.lines).toStrictEqual({ start: 1, steps: [3] })
        expect(result.order.start).toStrictEqual({ villagers: { sheep: 6 }, rally: 'sheep' })
        expect(result.order.steps).toStrictEqual([
            { trigger: { kind: 'time', seconds: 0 }, action: 'produce', unit: 'villager', producer: 'capital-town-center', count: 3 },
        ])
    })

    it('matches the design example without a start line', () => {
        const text = ['pause a', 'pause b', 'pause c', 'pause d', 'pause e'].join('\n')
        const result = parsed(text)
        expect(result.lines).toStrictEqual({ steps: [1, 2, 3, 4, 5] })
        expect('start' in result.lines).toBe(false)
        expect('start' in result.order).toBe(false)
    })

    it('counts physical lines across CRLF, blanks, comments and indentation', () => {
        const text = '# header\r\n\r\npause a\r\n  \t\r\n\tresearch wheelbarrow\r\n#k comment\r\n  move 1 sheep to wood  \r\n'
        const result = parsed(text)
        expect(result.lines.steps).toEqual([3, 5, 7])
        expect(result.order.steps).toHaveLength(3)
        expect(result.order.steps[2]).toStrictEqual({ action: 'move', count: 1, from: 'sheep', to: 'wood' })
    })

    it('splits tokens on runs of spaces and tabs', () => {
        expect(step('produce \t villager   from\tcapital-town-center x2')).toStrictEqual({
            action: 'produce',
            unit: 'villager',
            producer: 'capital-town-center',
            count: 2,
        })
    })

    it.each([
        ['U+00A0', '\u00a0'],
        ['U+202F', '\u202f'],
    ])('treats %s as a space between tokens', (_, space) => {
        const spaced = parsed('produce villager from capital-town-center')
        const result = parsed(['produce', 'villager', 'from', 'capital-town-center'].join(space))
        expect(result).toStrictEqual(spaced)
        expect(parsed(`${space}pause a${space}${space}\npause b`).lines.steps).toEqual([1, 2])
    })

    it('does not split lines on a no-break space', () => {
        expect(onlyIssue('pause a\u00a0pause b').line).toBe(1)
    })
})

describe('triggers', () => {
    it('parses @m:ss with any minute digits', () => {
        expect(step('@1:30 pause a').trigger).toStrictEqual({ kind: 'time', seconds: 90 })
        expect(step('@60:00 pause a').trigger).toStrictEqual({ kind: 'time', seconds: 3600 })
        expect(step('@75:00 pause a').trigger).toStrictEqual({ kind: 'time', seconds: 4500 })
        expect(step('@0:59 pause a').trigger).toStrictEqual({ kind: 'time', seconds: 59 })
    })

    it('parses at N vils', () => {
        expect(step('at 17 vils pause a').trigger).toStrictEqual({ kind: 'villagers', count: 17 })
    })

    it('leaves no trigger key without a prefix', () => {
        expect('trigger' in step('pause a')).toBe(false)
    })

    it.each([
        ['@1:61 pause a', "'@1:61'"],
        ['@1:5 pause a', "'@1:5'"],
        ['@1:005 pause a', "'@1:005'"],
        ['@:30 pause a', "'@:30'"],
        ['at 9 villagers pause a', "'villagers'"],
        ['at nine vils pause a', "'nine'"],
        ['when 9 pause a', "'runs'"],
        ['@1:00', 'end of line'],
    ])('rejects %j', (text, token) => {
        const issue = onlyIssue(text)
        expect(issue.code).toBe('syntax')
        expect(issue.line).toBe(1)
        expect(issue.message).toContain('line 1')
        expect(issue.message).toContain(token)
    })
})

describe('node tokens', () => {
    it.each(['gold#2', 'gold#8'])('parses %s in every node position', (node) => {
        const result = parsed(
            [
                `start 1 ${node} -> ${node}`,
                `produce villager from tc -> ${node}`,
                `build house from ${node} then ${node}`,
                `move 1 ${node} to ${node}`,
                `rally tc -> ${node}`,
                `when ${node} runs out pause tc`,
            ].join('\n'),
        )
        expect(result.order.start).toStrictEqual({ villagers: { [node]: 1 }, rally: node })
        expect(result.order.steps).toStrictEqual([
            { action: 'produce', producer: 'tc', unit: 'villager', rally: node },
            { action: 'build', building: 'house', from: node, then: node },
            { action: 'move', count: 1, from: node, to: node },
            { action: 'rally', producer: 'tc', to: node },
            { trigger: { kind: 'depleted', node }, action: 'pause', producer: 'tc' },
        ])
    })

    it.each([
        ['gold#1', 'invalid'],
        ['gold#9', 'out-of-range'],
        ['gold#02', 'syntax'],
        ['gold#', 'syntax'],
        ['gold#x', 'syntax'],
        ['gold#2#3', 'syntax'],
        ['wood#2', 'invalid'],
    ])('parses %s and leaves it to validation as %s', (node, code) => {
        expect(step(`move 1 ${node} to wood`)).toMatchObject({ from: node })
        expect(validationCode(`move 1 ${node} to wood`)).toBe(code)
    })

    it('rejects an uppercase node token', () => {
        expect(onlyIssue('move 1 Gold#2 to wood').code).toBe('syntax')
    })
})

describe('move all', () => {
    it('parses all as the count', () => {
        expect(step('move all gold to gold#2')).toStrictEqual({ action: 'move', count: 'all', from: 'gold', to: 'gold#2' })
    })

    it.each(['move All gold to gold#2', 'move ALL gold to gold#2'])('rejects %j', (text) => {
        expect(onlyIssue(text).code).toBe('syntax')
    })

    it('parses a zero count and leaves it to validation', () => {
        expect(step('move 0 gold to wood')).toMatchObject({ count: 0 })
        expect(validationCode('move 0 gold to wood')).toBe('out-of-range')
    })
})

describe('when and whenever triggers', () => {
    it('parses a depleted trigger without a reaction flag', () => {
        expect(step('when berry runs out move 6 berry to farm')).toStrictEqual({
            trigger: { kind: 'depleted', node: 'berry' },
            action: 'move',
            count: 6,
            from: 'berry',
            to: 'farm',
        })
    })

    it('parses whenever as a depleted reaction', () => {
        expect(step('whenever gold runs out move all gold to gold#2')).toStrictEqual({
            trigger: { kind: 'depleted', node: 'gold' },
            reaction: true,
            action: 'move',
            count: 'all',
            from: 'gold',
            to: 'gold#2',
        })
    })

    it('parses a bank trigger', () => {
        expect(step('when wood >= 400 build lumber-camp from wood').trigger).toStrictEqual({ kind: 'bank', resource: 'wood', atLeast: 400 })
    })

    it.each([
        ['when farm runs out pause capital-town-center', 'invalid'],
        ['when food runs out pause capital-town-center', 'unknown-id'],
        ['when gold#9 runs out pause capital-town-center', 'out-of-range'],
        ['when sheep >= 400 pause capital-town-center', 'unknown-id'],
        ['when wood >= 400000 pause capital-town-center', 'out-of-range'],
    ])('parses %j and leaves it to validation as %s', (text, code) => {
        expect(step(text)).toHaveProperty('trigger')
        expect(validationCode(text)).toBe(code)
    })

    it.each([
        ['when berry pause tc', "'runs'"],
        ['when berry runs pause tc', "'out'"],
        ['when berry', 'end of line'],
        ['when wood > 400 pause tc', ">="],
        ['when wood >= -5 pause tc', "'-5'"],
        ['when wood >= 4.5 pause tc', "'4.5'"],
        ['when wood>=400 pause tc', "'wood>=400'"],
        ['when Wood >= 400 pause tc', "'Wood'"],
        ['when gold#2 >= 400 pause tc', 'resource id'],
        ['whenever wood >= 400 pause tc', 'whenever takes only `<node> runs out`'],
        ['whenever berry pause tc', 'whenever takes only `<node> runs out`'],
        ['whenever', 'whenever takes only `<node> runs out`'],
        ['when berry runs out', 'expected an action'],
    ])('rejects %j', (text, expected) => {
        const issue = onlyIssue(text)
        expect(issue.code).toBe('syntax')
        expect(issue.line).toBe(1)
        expect(issue.message).toContain(expected)
    })

    it.each(['when gold runs out', 'whenever gold runs out'])('rejects a start line with the prefix %j', (prefix) => {
        const issue = onlyIssue(`${prefix} start 1 sheep`)
        expect(issue.message).toContain("'start' takes no trigger")
    })

    it('reports one issue per bad when line without hiding others', () => {
        const found = issues('pause a\nwhen wood > 400 pause a\nwhenever berry pause a\nwhen berry runs out pause a\nbogus')
        expect(found.map((i) => i.line)).toEqual([2, 3, 5])
    })
})

describe('actions', () => {
    it('parses produce with every suffix', () => {
        expect(step('produce villager from capital-town-center#2 x3 -> sheep walk 4s')).toStrictEqual({
            action: 'produce',
            unit: 'villager',
            producer: 'capital-town-center',
            instance: 2,
            count: 3,
            rally: 'sheep',
            walkSeconds: 4,
        })
    })

    it('parses walk on produce without a rally target', () => {
        expect(step('produce villager from capital-town-center walk 4s')).toStrictEqual({
            action: 'produce',
            unit: 'villager',
            producer: 'capital-town-center',
            walkSeconds: 4,
        })
    })

    it('parses build with and without optional parts', () => {
        expect(step('build house with 2 from wood then gold walk 6s')).toStrictEqual({
            action: 'build',
            building: 'house',
            builders: 2,
            from: 'wood',
            then: 'gold',
            walkSeconds: 6,
        })
        expect(step('build mill from sheep')).toStrictEqual({ action: 'build', building: 'mill', from: 'sheep' })
    })

    it('parses research with and without at', () => {
        expect(step('research wheelbarrow at mill')).toStrictEqual({ action: 'research', tech: 'wheelbarrow', at: 'mill' })
        expect(step('research veteran-longbowmen')).toStrictEqual({ action: 'research', tech: 'veteran-longbowmen' })
    })

    it.each<[string, BuildStep]>([
        ['build farm from wood x9', { action: 'build', building: 'farm', from: 'wood', repeat: 9 }],
        ['build farm from wood x09', { action: 'build', building: 'farm', from: 'wood', repeat: 9 }],
        [
            'build farm with 2 from wood then farm walk 3s x9',
            { action: 'build', building: 'farm', builders: 2, from: 'wood', then: 'farm', walkSeconds: 3, repeat: 9 },
        ],
        ['move 1 sheep to berry x3', { action: 'move', count: 1, from: 'sheep', to: 'berry', repeat: 3 }],
        ['research wheelbarrow x2', { action: 'research', tech: 'wheelbarrow', repeat: 2 }],
        ['research wheelbarrow at mill x2', { action: 'research', tech: 'wheelbarrow', at: 'mill', repeat: 2 }],
        ['pause capital-town-center x2', { action: 'pause', producer: 'capital-town-center', repeat: 2 }],
        ['rally capital-town-center -> wood x2', { action: 'rally', producer: 'capital-town-center', to: 'wood', repeat: 2 }],
        ['@1:30 build farm from wood x2', { trigger: { kind: 'time', seconds: 90 }, action: 'build', building: 'farm', from: 'wood', repeat: 2 }],
        [
            'whenever gold runs out move all gold to gold#2 x2',
            { trigger: { kind: 'depleted', node: 'gold' }, reaction: true, action: 'move', count: 'all', from: 'gold', to: 'gold#2', repeat: 2 },
        ],
        ['move 3 sheep to x9', { action: 'move', count: 3, from: 'sheep', to: X9 }],
        ['build farm from x9', { action: 'build', building: 'farm', from: X9 }],
        ['build farm from wood then x9', { action: 'build', building: 'farm', from: 'wood', then: X9 }],
        ['produce villager from capital-town-center x3', { action: 'produce', unit: 'villager', producer: 'capital-town-center', count: 3 }],
    ])('parses %j with the trailing xN as a repeat only in last position', (text, expected) => {
        expect(step(text)).toStrictEqual(expected)
    })

    it.each(['build farm from wood x0', 'build farm from wood x201'])('parses %j and validation reports out-of-range', (text) => {
        expect(step(text).repeat).toBe(Number(text.split(' x')[1]))
        expect(validationCode(text)).toBe('out-of-range')
    })

    it('reports a node x9 as unknown-id and a repeat on research as invalid at validation', () => {
        expect(validationCode('move 3 sheep to x9')).toBe('unknown-id')
        expect(validationCode('research wheelbarrow x2')).toBe('invalid')
    })

    it('parses move, rally and pause', () => {
        expect(step('move 3 sheep to berry walk 5s')).toStrictEqual({ action: 'move', count: 3, from: 'sheep', to: 'berry', walkSeconds: 5 })
        expect(step('rally capital-town-center#1 -> wood walk 3s')).toStrictEqual({
            action: 'rally',
            producer: 'capital-town-center',
            instance: 1,
            to: 'wood',
            walkSeconds: 3,
        })
        expect(step('pause capital-town-center')).toStrictEqual({ action: 'pause', producer: 'capital-town-center' })
    })

    it('reads numbers as decimal integers, leading zeros included', () => {
        expect(step('produce villager from tc#007 x03 walk 010s')).toStrictEqual({
            action: 'produce',
            unit: 'villager',
            producer: 'tc',
            instance: 7,
            count: 3,
            walkSeconds: 10,
        })
    })

    it('passes a huge number through as Number gives it', () => {
        const digits = '9'.repeat(400)
        expect(step(`move ${digits} sheep to wood`)).toStrictEqual({ action: 'move', count: Infinity, from: 'sheep', to: 'wood' })
    })

    it('does no id, bound or cross-field checks', () => {
        expect(step('produce villager from capital-town-center -> nowhere walk 4s')).toStrictEqual({
            action: 'produce',
            unit: 'villager',
            producer: 'capital-town-center',
            rally: 'nowhere',
            walkSeconds: 4,
        })
        expect(step('@75:00 produce villager from nowhere x999')).toStrictEqual({
            trigger: { kind: 'time', seconds: 4500 },
            action: 'produce',
            unit: 'villager',
            producer: 'nowhere',
            count: 999,
        })
        expect(step('produce longbowman from archery-range x0 -> wood')).toStrictEqual({
            action: 'produce',
            unit: 'longbowman',
            producer: 'archery-range',
            count: 0,
            rally: 'wood',
        })
    })

    it.each([
        ['build farm x9 from wood', "'x9'"],
        ['build farm from wood x9 then farm', "'then'"],
        ['build farm from wood x9 walk 3s', "'walk'"],
        ['build farm from wood x9 x2', "'x2'"],
        ['build farm from wood X9', "'X9'"],
        ['build farm from wood x 9', "'x'"],
        ['build farm from wood x-1', "'x-1'"],
        ['build farm from wood x1.5', "'x1.5'"],
        ['produce villager from capital-town-center x3 x2', "'x2'"],
        ['produce villager from tc walk 4s x3', "'x3'"],
        ['produce villager from tc -> sheep x3', "'x3'"],
        ['produce villager from tc walk 4s -> sheep', "'->'"],
        ['produce villager from tc walk 4 s', "'4'"],
        ['produce villager from tc walk 4.5s', "'4.5s'"],
        ['produce villager from tc walk', 'end of line'],
        ['produce Villager from tc', "'Villager'"],
        ['produce villager from Capital-Town-Center', "'Capital-Town-Center'"],
        ['produce villager from tc x-3', "'x-3'"],
        ['produce villager from tc x1.5', "'x1.5'"],
        ['produce villager from tc x 3', "'x'"],
        ['produce villager from tc#-1', "'tc#-1'"],
        ['produce villager from tc #1', "'#1'"],
        ['produce villager tc', "'tc'"],
        ['produce villager', 'end of line'],
        ['move -3 sheep to berry', "'-3'"],
        ['move 2.5 sheep to berry', "'2.5'"],
        ['move +3 sheep to berry', "'+3'"],
        ['move 3 sheep berry', "'berry'"],
        ['build house with 2 wood', "'wood'"],
        ['build house with -2 from wood', "'-2'"],
        ['build house from wood walk 6s then gold', "'then'"],
        ['build house from Wood', "'Wood'"],
        ['rally capital-town-center ->', 'end of line'],
        ['rally capital-town-center wood', "'wood'"],
        ['research wheelbarrow at', 'end of line'],
        ['research wheelbarrow at mill now', "'now'"],
        ['pause capital-town-center now', "'now'"],
        ['pause tc-', "'tc-'"],
        ['pause tc--a', "'tc--a'"],
        ['Produce villager from tc', "'Produce'"],
        ['train villager from tc', "'train'"],
        ['@1:00 train villager from tc', "'train'"],
    ])('rejects %j as syntax naming the token', (text, token) => {
        const issue = onlyIssue(`# comment\n${text}`)
        expect(issue).toStrictEqual({ code: 'syntax', message: expect.stringContaining(token), line: 2 })
        expect(issue.message).toContain('line 2')
    })

    it('ignores inherited object keys as action words', () => {
        expect(onlyIssue('constructor x').message).toContain("'constructor'")
        expect(onlyIssue('toString x').message).toContain("'toString'")
    })

    it('truncates a long token in the message', () => {
        const message = onlyIssue(`pause ${'A'.repeat(500)}`).message
        expect(message.length).toBeLessThan(120)
        expect(message).toContain(`'${'A'.repeat(40)}...'`)
    })
})

describe('start line', () => {
    it('parses villagers and rally', () => {
        const result = parsed('start 4 sheep 2 wood -> sheep\npause a')
        expect(result.order.start).toStrictEqual({ villagers: { sheep: 4, wood: 2 }, rally: 'sheep' })
        expect(result.lines).toStrictEqual({ start: 1, steps: [2] })
    })

    it('parses rally alone and villagers alone', () => {
        expect(parsed('start -> sheep').order.start).toStrictEqual({ rally: 'sheep' })
        expect(parsed('start 6 sheep').order.start).toStrictEqual({ villagers: { sheep: 6 } })
    })

    it('may follow comments and blanks', () => {
        expect(parsed('# a\n\nstart -> wood\npause a').lines).toStrictEqual({ start: 3, steps: [4] })
    })

    it('does not check node names', () => {
        expect(parsed('start 6 nowhere -> elsewhere').order.start).toStrictEqual({ villagers: { nowhere: 6 }, rally: 'elsewhere' })
    })

    it.each([
        ['start', 1, 'end of line'],
        ['start 2 sheep 3 sheep', 1, "'sheep'"],
        ['start -> sheep\nstart -> wood', 2, "'start'"],
        ['pause a\nstart -> sheep', 2, "'start'"],
        ['@0:00 start 6 sheep', 1, "'@0:00'"],
        ['at 6 vils start 6 sheep', 1, "'at'"],
        ['start -> sheep 6 wood', 1, "'6'"],
        ['start 6', 1, 'end of line'],
        ['start 6 Sheep', 1, "'Sheep'"],
        ['start sheep', 1, "'sheep'"],
    ])('rejects %j on line %i', (text, line, token) => {
        const issue = onlyIssue(text)
        expect(issue).toStrictEqual({ code: 'syntax', message: expect.stringContaining(token), line })
        expect(issue.message).toContain(`line ${line}`)
    })

    it('does not count a failed step line as a step for start ordering', () => {
        expect(onlyIssue('bogus\nstart -> sheep').line).toBe(1)
        expect(onlyIssue('pause B\nstart -> sheep').line).toBe(1)
    })

    it('still rejects a start after a parsed step when an earlier line failed', () => {
        const found = issues('bogus\npause a\nstart -> sheep')
        expect(found.map((i) => i.line)).toEqual([1, 3])
        expect(found[1].message).toContain('before every step')
    })

    it('treats a failed start line as a start for the second-start rule', () => {
        const found = issues('start 2 sheep 2 sheep\nstart -> sheep')
        expect(found.map((i) => i.line)).toEqual([1, 2])
        expect(found[1].message).toContain('second')
    })
})

describe('skip after', () => {
    it.each<[string, BuildStep]>([
        [
            'at 12 vils produce villager from capital-town-center#2 x3 -> gold#2 walk 4s skip after 30s',
            { trigger: { kind: 'villagers', count: 12 }, action: 'produce', producer: 'capital-town-center', instance: 2, unit: 'villager', count: 3, rally: 'gold#2', walkSeconds: 4, skipAfterSeconds: 30 },
        ],
        ['@1:30 pause barracks#2 skip after 10s', { trigger: { kind: 'time', seconds: 90 }, action: 'pause', producer: 'barracks', instance: 2, skipAfterSeconds: 10 }],
        [
            'when wood >= 150 build barracks with 2 from wood then gold walk 5s x3 skip after 60s',
            { trigger: { kind: 'bank', resource: 'wood', atLeast: 150 }, action: 'build', building: 'barracks', builders: 2, from: 'wood', then: 'gold', walkSeconds: 5, repeat: 3, skipAfterSeconds: 60 },
        ],
        ['research wheelbarrow at mill skip after 45s', { action: 'research', tech: 'wheelbarrow', at: 'mill', skipAfterSeconds: 45 }],
        [
            'whenever sheep runs out move all sheep to wood walk 3s x2 skip after 30s',
            { trigger: { kind: 'depleted', node: 'sheep' }, reaction: true, action: 'move', count: 'all', from: 'sheep', to: 'wood', walkSeconds: 3, repeat: 2, skipAfterSeconds: 30 },
        ],
        ['rally capital-town-center -> gold walk 2s skip after 20s', { action: 'rally', producer: 'capital-town-center', to: 'gold', walkSeconds: 2, skipAfterSeconds: 20 }],
    ])('parses %j and prints it back in the same place', (text, expected) => {
        expect(step(text)).toStrictEqual(expected)
        expect(formatBuildStep(step(text))).toBe(text)
    })

    it.each([
        ['move 2 sheep to wood skip after 30s walk 4s', "unexpected token 'walk'"],
        ['build farm from wood skip after 30s x3', "unexpected token 'x3'"],
        ['produce villager from capital-town-center skip after 30s x3', "unexpected token 'x3'"],
        ['move 2 sheep to wood skip after 30s now', "unexpected token 'now'"],
        ['move 2 sheep to wood skip after', 'expected skip seconds like 30s, got end of line'],
        ['move 2 sheep to wood skip after 30', "expected skip seconds like 30s, got '30'"],
        ['move 2 sheep to wood skip after 1.5s', "expected skip seconds like 30s, got '1.5s'"],
        ['move 2 sheep to wood skip 30s', "expected 'after', got '30s'"],
    ])('rejects %j on its line', (line, reason) => {
        expect(parseBuildOrderText(`start -> sheep\n${line}`)).toMatchObject({ ok: false, issues: [{ code: 'syntax', message: `line 2: ${reason}`, line: 2 }] })
    })

    it.each([0, 3601])('parses skip after %is and validation reports out-of-range', (seconds) => {
        const text = `move 2 sheep to wood skip after ${seconds}s`
        expect(step(text).skipAfterSeconds).toBe(seconds)
        expect(validationCode(text)).toBe('out-of-range')
    })

    it('rejects it on a start line', () => {
        expect(parseBuildOrderText('start 6 sheep -> sheep skip after 30s')).toMatchObject({ ok: false, issues: [{ code: 'syntax', message: "line 1: 'start' takes no 'skip after'", line: 1 }] })
    })
})

describe('multiple issues', () => {
    it('reports one issue per bad line in line order', () => {
        const found = issues('pause a\nbogus\n@1:61 pause a\n\npause B extra\nmove 1 sheep to wood\nstart -> sheep')
        expect(found.map((i) => i.line)).toEqual([2, 3, 5, 7])
        for (const issue of found) {
            expect(issue.code).toBe('syntax')
            expect('step' in issue).toBe(false)
            expect(issue.message).toContain(`line ${issue.line}`)
        }
    })
})

describe('formatBuildStep', () => {
    it.each<[BuildStep, string]>([
        [{ trigger: { kind: 'depleted', node: 'gold' }, reaction: true, action: 'move', count: 'all', from: 'gold', to: 'gold#2' }, 'whenever gold runs out move all gold to gold#2'],
        [{ trigger: { kind: 'depleted', node: 'berry' }, action: 'move', count: 6, from: 'berry', to: 'farm' }, 'when berry runs out move 6 berry to farm'],
        [{ trigger: { kind: 'bank', resource: 'wood', atLeast: 400 }, action: 'pause', producer: 'tc' }, 'when wood >= 400 pause tc'],
        [{ trigger: { kind: 'time', seconds: 65 }, action: 'pause', producer: 'tc' }, '@1:05 pause tc'],
        [{ trigger: { kind: 'time', seconds: 65.4 }, action: 'pause', producer: 'tc' }, '@1:05 pause tc'],
        [{ trigger: { kind: 'time', seconds: 65.5 }, action: 'pause', producer: 'tc' }, '@1:06 pause tc'],
        [{ trigger: { kind: 'time', seconds: 59.6 }, action: 'pause', producer: 'tc' }, '@1:00 pause tc'],
        [{ trigger: { kind: 'villagers', count: 9 }, action: 'pause', producer: 'tc' }, 'at 9 vils pause tc'],
        [{ action: 'move', count: 3, from: 'sheep', to: 'wood' }, 'move 3 sheep to wood'],
        [{ action: 'build', building: 'farm', from: 'wood', walkSeconds: 3, repeat: 9 }, 'build farm from wood walk 3s x9'],
        [{ action: 'build', building: 'farm', from: 'wood', repeat: 1 }, 'build farm from wood x1'],
        [{ action: 'move', count: 2, from: 'sheep', to: 'wood', walkSeconds: 1, repeat: 4 }, 'move 2 sheep to wood walk 1s x4'],
        [{ action: 'research', tech: 'wheelbarrow', at: 'mill', repeat: 2 }, 'research wheelbarrow at mill x2'],
        [{ action: 'pause', producer: 'tc', repeat: 2 }, 'pause tc x2'],
        [{ action: 'rally', producer: 'tc', to: 'wood', walkSeconds: 3, repeat: 2 }, 'rally tc -> wood walk 3s x2'],
        [{ trigger: { kind: 'time', seconds: 90 }, action: 'build', building: 'farm', from: 'wood', repeat: 2 }, '@1:30 build farm from wood x2'],
    ])('prints %j as one line', (input, text) => {
        expect(formatBuildStep(input)).toBe(text)
        expect(formatBuildStep(input)).not.toContain('\n')
    })

    it('prints a reaction flag without whenever unless the trigger is depleted, and never throws', () => {
        const odd: unknown[] = [
            { trigger: { kind: 'time', seconds: 5 }, reaction: true, action: 'pause', producer: 'tc' },
            { reaction: true, action: 'pause', producer: 'tc' },
            { trigger: { kind: 'bank', resource: 'wood', atLeast: 1 }, reaction: true, action: 'pause', producer: 'tc' },
        ]
        expect(odd.map((o) => formatBuildStep(o as BuildStep))).toEqual(['@0:05 pause tc', 'pause tc', 'when wood >= 1 pause tc'])
        expect(() => formatBuildStep({ trigger: { kind: 'mystery' }, action: 'pause', producer: 'tc' } as unknown as BuildStep)).not.toThrow()
        expect(formatBuildStep({ trigger: { kind: 'mystery' }, action: 'pause', producer: 'tc' } as unknown as BuildStep)).toBe('pause tc')
    })

    it('makes formatBuildOrderText the start line then one step line each', () => {
        const text = formatBuildOrderText(representable)
        const lines = text.split('\n')
        expect(lines[0]).toBe('start 4 sheep 2 wood 1 gold#2 -> sheep')
        expect(lines.slice(1)).toEqual(representable.steps.map(formatBuildStep))
    })
})

describe('formatBuildOrderText', () => {
    it('emits start first with nodes in gather node order', () => {
        const text = formatBuildOrderText({
            civ: 'english',
            name: 'x',
            start: { rally: 'wood', villagers: { stone: 1, wood: 2, sheep: 3, berry: 0 } },
            steps: [{ action: 'pause', producer: 'tc' }],
        })
        expect(text).toBe('start 3 sheep 0 berry 2 wood 1 stone -> wood\npause tc')
    })

    it('prints start deposits in gather node order whatever the key order', () => {
        const text = formatBuildOrderText({
            civ: 'english',
            name: 'x',
            start: { villagers: { stone: 1, 'gold#3': 1, gold: 2, 'gold#2': 1 } },
            steps: [],
        })
        expect(text).toBe('start 2 gold 1 gold#2 1 gold#3 1 stone')
    })

    it('omits start when it is empty or absent', () => {
        const steps: BuildOrder['steps'] = [{ action: 'pause', producer: 'tc' }]
        expect(formatBuildOrderText({ civ: 'english', name: 'x', start: {}, steps })).toBe('pause tc')
        expect(formatBuildOrderText({ civ: 'english', name: 'x', start: { villagers: {} }, steps })).toBe('pause tc')
        expect(formatBuildOrderText({ civ: 'english', name: 'x', steps })).toBe('pause tc')
    })

    it('prints time triggers with two-digit seconds and uncapped minutes', () => {
        const at = (seconds: number) =>
            formatBuildOrderText({ civ: 'english', name: 'x', steps: [{ trigger: { kind: 'time', seconds }, action: 'pause', producer: 'tc' }] })
        expect(at(0)).toBe('@0:00 pause tc')
        expect(at(65)).toBe('@1:05 pause tc')
        expect(at(3600)).toBe('@60:00 pause tc')
        expect(at(4500)).toBe('@75:00 pause tc')
    })

    it('prints zero-valued optional numbers instead of dropping them', () => {
        const text = formatBuildOrderText({
            civ: 'english',
            name: 'x',
            steps: [
                { action: 'produce', unit: 'villager', producer: 'tc', instance: 0, count: 0, rally: 'sheep', walkSeconds: 0 },
                { action: 'build', building: 'house', builders: 0, from: 'wood' },
            ],
        })
        expect(text).toBe('produce villager from tc#0 x0 -> sheep walk 0s\nbuild house with 0 from wood')
    })

    it('drops civ, name and source', () => {
        const text = formatBuildOrderText({ civ: 'english', name: 'Secret Name', source: 'https://example.com/src', steps: [] })
        expect(text).toBe('')
        expect(text).not.toContain('english')
    })

    it('writes a civ: line first, before the start line, for an Abbasid order', () => {
        const text = formatBuildOrderText({ civ: 'abbasid', name: 'x', start: { rally: 'sheep' }, steps: [{ action: 'pause', producer: 'tc' }] })
        expect(text).toBe('civ: abbasid\nstart -> sheep\npause tc')
    })

    it('formats every shipped English build as its start line then one formatBuildStep line per step', () => {
        const english = listBuilds().filter((build) => build.civ === 'english')
        expect(english.length).toBeGreaterThan(0)
        for (const build of english) {
            const lines = formatBuildOrderText(build).split('\n')
            const stepLines = build.start === undefined ? lines : lines.slice(1)
            if (build.start !== undefined) expect(lines[0]).toMatch(/^start /)
            expect(stepLines).toStrictEqual(build.steps.map(formatBuildStep))
        }
    })

    it('prints a decimal as is, which re-parses as syntax on that line', () => {
        const text = formatBuildOrderText({
            civ: 'english',
            name: 'x',
            start: { rally: 'sheep' },
            steps: [
                { action: 'pause', producer: 'tc' },
                { action: 'produce', unit: 'villager', producer: 'tc', rally: 'sheep', walkSeconds: 4.5 },
            ],
        })
        expect(text).toContain('walk 4.5s')
        const issue = onlyIssue(text)
        expect(issue.line).toBe(3)
        expect(issue.message).toContain("'4.5s'")
    })

    it('does not throw on values the grammar cannot represent', () => {
        const odd = {
            civ: 'english',
            name: 'x',
            start: { villagers: { sheep: -1 } },
            steps: [
                { trigger: { kind: 'time', seconds: -5.5 }, action: 'move', count: NaN, from: 'sheep', to: 'wood' },
                { trigger: { kind: 'later' }, action: 'pause', producer: 'tc' },
                { action: 'dance' },
            ],
        } as unknown as BuildOrder
        expect(() => formatBuildOrderText(odd)).not.toThrow()
        expect(formatBuildOrderText(odd).split('\n')).toHaveLength(4)
    })
})

describe('bounded work on long input', () => {
    const TEXT_CAP = SIM_INPUT_BOUNDS.textChars.max

    function elapsed(text: string): number {
        const begin = performance.now()
        parseBuildOrderText(text)
        return performance.now() - begin
    }

    it('parses a long valid paste quickly', () => {
        const line = 'produce villager from capital-town-center x3 -> sheep walk 4s\n'
        const valid = line.repeat(Math.floor(TEXT_CAP / line.length))
        expect(parsed(valid).order.steps.length).toBeGreaterThan(300)
        expect(elapsed(valid)).toBeLessThan(1000)
    })

    it.each([
        ['one long id-like token', `pause ${'a'.repeat(TEXT_CAP - 10)}!`],
        ['one long dash run', `pause ${'a-'.repeat((TEXT_CAP - 10) / 2)}`],
        ['one long trigger', `@${'1'.repeat(TEXT_CAP - 10)}:6`],
        ['one long word with no spaces', 'x'.repeat(TEXT_CAP)],
    ])('rejects %s quickly', (_, text) => {
        expect(issues(text)).toHaveLength(1)
        expect(elapsed(text)).toBeLessThan(1000)
    })
})

describe('parseBuildOrderText partial order', () => {
    it('holds only the lines that parsed, with their paste lines', () => {
        const result = parseBuildOrderText('start -> sheep\nfly\npause capital-town-center\nbuild')
        if (result.ok) throw new Error('expected issues')
        expect(result.issues.map((found) => found.line)).toEqual([2, 4])
        expect(result.partial.order.steps).toEqual([{ action: 'pause', producer: 'capital-town-center' }])
        expect(result.partial.order.start).toEqual({ rally: 'sheep' })
        expect(result.partial.lines).toEqual({ start: 1, steps: [3] })
    })
})
