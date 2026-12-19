import { ENGLISH } from '../test-helpers'
import { parseSearchTemplate } from './template'
import type { SearchTemplate, TemplateIssue } from './template'

export function templateOf(text: string): SearchTemplate {
    const result = parseSearchTemplate(text, ENGLISH)
    if (!result.ok) throw new Error(`template did not parse: ${JSON.stringify(result.issues)}`)
    return result.template
}

// A template that parses has no issues, so a check that wrongly accepts fails the caller's assertion.
export function templateIssues(text: string): TemplateIssue[] {
    const result = parseSearchTemplate(text, ENGLISH)
    return result.ok ? [] : result.issues
}
