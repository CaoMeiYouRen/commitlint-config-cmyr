/**
 * 破坏性提交人工授权门禁。
 *
 * 判定口径与 `conventional-committer` 技能的「破坏性提交」一致：
 * - 破坏性标记：header 含 `!`，或 footer 含 `BREAKING CHANGE:` / `BREAKING-CHANGE:`；
 * - 命中破坏性标记时必须同时含合规的 `Breaking-Review:` 人工确认记录；
 * - `BREAKING-CHANGE:` 默认视为禁用写法；
 * - header 含 `!` 时必须提供非空的 `BREAKING CHANGE:` footer；
 * - `Breaking-Review:` 必须位于第一个 `BREAKING CHANGE:` 之前；
 * - 非破坏性提交不应包含 `Breaking-Review:`。
 */

export const BREAKING_REVIEW_PATTERN = /^\S+ \d{4}-\d{2}-\d{2} (approved|approved-with-migration)(\s+@[0-9a-f]{7,40})?$/

export const BREAKING_REVIEW_ERROR_MESSAGE = '检测到破坏性变更，需人工授权并在提交消息中写入 Breaking-Review 记录；AI 提交请避免破坏性变更。'

// Conventional header：<type>(<scope>)!: <subject>；仅对合法 header 判定 `!`，
// 避免把 `Revert "feat!: x"` 等非 header 首行误判为破坏性提交。
const BANG_HEADER_PATTERN = /^\w+(?:\(.*\))?!: /

// 与 conventional-commits-parser 的 note 识别保持一致，并兼容大小写、前导空白与 `*` / `|`。
const BREAKING_CHANGE_PATTERN = /^[\s|*]*BREAKING\s+CHANGE\s*:(.*)$/i
const HYPHENATED_BREAKING_CHANGE_PATTERN = /^[\s|*]*BREAKING\s*-\s*CHANGE\s*:(.*)$/i
const BREAKING_REVIEW_LINE_PATTERN = /^Breaking-Review:(.*)$/
const BREAKING_REVIEW_VALUE_PATTERN = /^Breaking-Review: (.+)$/
const FOOTER_TOKEN_PATTERN = /^(?!https?:)[A-Za-z][A-Za-z-]*(?: [A-Z]+)?:/i

const NOTE_END_PATTERN = /^(?:[\s|*]*(?:BREAKING\s+CHANGE|BREAKING\s*-\s*CHANGE)\s*:|[\s|*]*Breaking-Review:|[\s|*]*(?:Refs|Closes|Fixes)(?::\s*#|\s+#)|[\s|*]*(?:Signed-off-by|Reviewed-by|Co-authored-by)\s*:)/i

export interface BreakingReviewOptions {
    /** 是否允许 `BREAKING-CHANGE:` 连字符写法；默认为 false（禁止）。 */
    allowHyphenatedBreakingChange?: boolean
    /** header 含 `!` 时是否必须提供 `BREAKING CHANGE:` footer；默认为 true。 */
    requireBreakingChangeFooter?: boolean
}

export interface BreakingReviewAnalysis {
    isBreaking: boolean
    hasBangHeader: boolean
    hasBreakingChange: boolean
    hasHyphenatedBreakingChange: boolean
    hasBreakingReview: boolean
    valid: boolean
    errors: string[]
}

export interface ParsedCommitLike {
    raw?: string | null
    header?: string | null
    body?: string | null
    footer?: string | null
}

function hasBreakingDescription(lines: string[], index: number, sameLine: string): boolean {
    if (sameLine) {
        return true
    }
    const nextLine = lines[index + 1]
    if (nextLine === undefined || nextLine.trim() === '') {
        return false
    }
    return !NOTE_END_PATTERN.test(nextLine) && !FOOTER_TOKEN_PATTERN.test(nextLine.trim())
}

export function analyzeBreakingReview(
    message: unknown,
    options: BreakingReviewOptions = {},
): BreakingReviewAnalysis {
    const normalized = String(message ?? '').replace(/\r\n?/g, '\n')
    const lines = normalized.split('\n')
    const header = lines[0] ?? ''
    const hasBangHeader = BANG_HEADER_PATTERN.test(header)
    const errors: string[] = []
    const breakingChangeIndexes: number[] = []
    const hyphenatedIndexes: number[] = []
    const hyphenatedDescriptions = new Map<number, string>()
    const reviewEntries: Array<{ index: number, valid: boolean }> = []

    lines.forEach((line, index) => {
        const breakingMatch = line.match(BREAKING_CHANGE_PATTERN)
        if (breakingMatch) {
            breakingChangeIndexes.push(index)
            const description = (breakingMatch[1] ?? '').trim()
            if (!hasBreakingDescription(lines, index, description)) {
                errors.push(`第 ${index + 1} 行：BREAKING CHANGE: 描述为空`)
            }
        }
        const hyphenatedMatch = line.match(HYPHENATED_BREAKING_CHANGE_PATTERN)
        if (hyphenatedMatch) {
            hyphenatedIndexes.push(index)
            hyphenatedDescriptions.set(index, (hyphenatedMatch[1] ?? '').trim())
        }
        if (BREAKING_REVIEW_LINE_PATTERN.test(line)) {
            const valueMatch = line.match(BREAKING_REVIEW_VALUE_PATTERN)
            const value = valueMatch ? valueMatch[1] : ''
            const valid = valueMatch !== null && BREAKING_REVIEW_PATTERN.test(value)
            reviewEntries.push({ index, valid })
            if (!valid) {
                errors.push(`第 ${index + 1} 行：Breaking-Review 格式不合法，应为 Breaking-Review: <确认人标识> <YYYY-MM-DD> <approved|approved-with-migration> [@<7-40 位小写十六进制>]`)
            }
            if (index > 0) {
                const previousLine = lines[index - 1]
                if (previousLine.trim() !== '' && !FOOTER_TOKEN_PATTERN.test(previousLine)) {
                    errors.push(`第 ${index + 1} 行：Breaking-Review: 必须与正文以空行分隔，位于 footer 区`)
                }
            }
        }
    })

    const allowHyphenated = options?.allowHyphenatedBreakingChange === true
    const requireBreakingFooter = options?.requireBreakingChangeFooter !== false
    const hasBreakingChange = breakingChangeIndexes.length > 0 || (allowHyphenated && hyphenatedIndexes.length > 0)
    const hasHyphenatedBreakingChange = hyphenatedIndexes.length > 0
    const hasBreakingReview = reviewEntries.length > 0
    const isBreaking = hasBangHeader || breakingChangeIndexes.length > 0 || hasHyphenatedBreakingChange

    if (hasHyphenatedBreakingChange) {
        for (const index of hyphenatedIndexes) {
            if (!allowHyphenated) {
                errors.push(`第 ${index + 1} 行：禁止使用连字符 BREAKING-CHANGE:，请改为 BREAKING CHANGE:`)
            } else if (!hasBreakingDescription(lines, index, hyphenatedDescriptions.get(index) ?? '')) {
                errors.push(`第 ${index + 1} 行：BREAKING-CHANGE: 描述为空`)
            }
        }
    }

    if (hasBangHeader && requireBreakingFooter && !hasBreakingChange) {
        errors.push('header 含 ! 但缺少 BREAKING CHANGE: footer')
    }

    if (isBreaking) {
        if (!hasBreakingReview) {
            errors.push('缺少 Breaking-Review: 人工确认记录')
        } else {
            if (reviewEntries.length > 1) {
                errors.push('破坏性提交只能包含一条 Breaking-Review: 记录')
            }
            const breakingNoteIndexes = allowHyphenated
                ? [...breakingChangeIndexes, ...hyphenatedIndexes].sort((a, b) => a - b)
                : breakingChangeIndexes
            if (breakingNoteIndexes.length > 0) {
                const firstBreakingChangeIndex = breakingNoteIndexes[0]
                if (reviewEntries.some((entry) => entry.index > firstBreakingChangeIndex)) {
                    errors.push('Breaking-Review: 必须位于第一个 BREAKING CHANGE: 之前')
                }
            }
        }
    } else if (hasBreakingReview) {
        for (const entry of reviewEntries) {
            errors.push(`第 ${entry.index + 1} 行：非破坏性提交不应包含 Breaking-Review: 记录`)
        }
    }

    const uniqueErrors = [...new Set(errors)]
    return {
        isBreaking,
        hasBangHeader,
        hasBreakingChange,
        hasHyphenatedBreakingChange,
        hasBreakingReview,
        valid: uniqueErrors.length === 0,
        errors: uniqueErrors,
    }
}

function resolveMessage(parsed: ParsedCommitLike): string {
    if (typeof parsed.raw === 'string' && parsed.raw.length > 0) {
        return parsed.raw
    }
    return [parsed.header, parsed.body, parsed.footer]
        .filter((part): part is string => typeof part === 'string' && part.length > 0)
        .join('\n\n')
}

export function breakingReviewRule(
    parsed: ParsedCommitLike,
    when: 'always' | 'never' = 'always',
    options: BreakingReviewOptions | null = {},
): readonly [boolean, string] {
    const normalizedOptions = typeof options === 'object' && options !== null ? options : {}
    const analysis = analyzeBreakingReview(resolveMessage(parsed ?? {}), normalizedOptions)

    if (when !== 'always') {
        return [false, 'breaking-review 规则仅支持 always；如需关闭请将规则级别设为 0']
    }
    if (analysis.valid) {
        return [true, '']
    }

    const details = analysis.errors.join('；')
    if (analysis.isBreaking) {
        return [false, `${BREAKING_REVIEW_ERROR_MESSAGE}校验失败：${details}`]
    }
    return [false, `校验失败：${details}`]
}

export const breakingReviewPlugin = {
    rules: {
        'breaking-review': breakingReviewRule,
    },
}
