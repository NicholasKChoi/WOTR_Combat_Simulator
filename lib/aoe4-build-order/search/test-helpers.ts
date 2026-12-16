import { ENGLISH } from '../test-helpers'
import { parseSearchTemplate } from './template'
import type { SearchTemplate } from './template'

export function templateOf(text: string): SearchTemplate {
    const result = parseSearchTemplate(text, ENGLISH)
    if (!result.ok) throw new Error(`template did not parse: ${JSON.stringify(result.issues)}`)
    return result.template
}
