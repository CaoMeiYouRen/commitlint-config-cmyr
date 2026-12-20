import load from '@commitlint/load'
import lint from '@commitlint/lint'
import type { LintOptions } from '@commitlint/types'
import { describe, expect, it } from 'vitest'

import config from '../src/index'
import {
    analyzeBreakingReview,
    BREAKING_REVIEW_ERROR_MESSAGE,
    BREAKING_REVIEW_PATTERN,
    breakingReviewRule,
} from '../src/breaking-review'

const normalMessage = 'docs(readme): 更新说明文档'

const validBreakingMessage = `feat(api): 移除 v1 响应包装

- 响应体改为直接返回业务数据

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE: 移除 { code, message, data } 包装，客户端需按新结构解析。`

const validFooterOnlyMessage = `feat(api): 调整默认行为

Breaking-Review: owner 2026-11-21 approved-with-migration @abc1234
BREAKING CHANGE: 默认值改为 false，迁移路径见项目文档。`

describe('analyzeBreakingReview', () => {
    it('普通提交无需 Breaking-Review', () => {
        const result = analyzeBreakingReview(normalMessage)
        expect(result.valid).toBe(true)
        expect(result.isBreaking).toBe(false)
        expect(result.errors).toEqual([])
    })

    it('header 含 ! 且缺少授权记录时失败', () => {
        const result = analyzeBreakingReview('feat(api)!: 移除 v1 包装\n\nBREAKING CHANGE: 移除旧结构。')
        expect(result.valid).toBe(false)
        expect(result.isBreaking).toBe(true)
        expect(result.hasBangHeader).toBe(true)
        expect(result.errors).toContain('缺少 Breaking-Review: 人工确认记录')
    })

    it('footer 含 BREAKING CHANGE 且缺少授权记录时失败', () => {
        const result = analyzeBreakingReview('feat(api): 移除 v1 包装\n\nBREAKING CHANGE: 移除旧结构。')
        expect(result.valid).toBe(false)
        expect(result.hasBreakingChange).toBe(true)
        expect(result.errors).toContain('缺少 Breaking-Review: 人工确认记录')
    })

    it('合规的 Breaking-Review + header ! + BREAKING CHANGE footer 通过', () => {
        const result = analyzeBreakingReview(validBreakingMessage.replace('feat(api):', 'feat(api)!:'))
        expect(result.valid).toBe(true)
        expect(result.hasBangHeader).toBe(true)
        expect(result.hasBreakingChange).toBe(true)
    })

    it('仅 footer 的破坏性提交带合规记录也通过', () => {
        const result = analyzeBreakingReview(validFooterOnlyMessage)
        expect(result.valid).toBe(true)
        expect(result.isBreaking).toBe(true)
    })

    it('支持 approved-with-migration 与可选短哈希后缀', () => {
        expect(BREAKING_REVIEW_PATTERN.test('owner 2026-11-21 approved-with-migration @abc1234')).toBe(true)
        expect(analyzeBreakingReview(validFooterOnlyMessage).valid).toBe(true)
    })

    it('Breaking-Review 格式不合法时失败', () => {
        const result = analyzeBreakingReview(`feat(api)!: 移除 v1 包装

Breaking-Review: owner 2026-11-21 maybe
BREAKING CHANGE: 移除旧结构。`)
        expect(result.valid).toBe(false)
        expect(result.errors.some((error) => error.includes('格式不合法'))).toBe(true)
    })

    it('Breaking-Review 位于 BREAKING CHANGE 之后时失败', () => {
        const result = analyzeBreakingReview(`feat(api)!: 移除 v1 包装

BREAKING CHANGE: 移除旧结构。
Breaking-Review: owner 2026-11-21 approved`)
        expect(result.valid).toBe(false)
        expect(result.errors).toContain('Breaking-Review: 必须位于第一个 BREAKING CHANGE: 之前')
    })

    it('header 含 ! 但缺少 BREAKING CHANGE footer 时失败', () => {
        const result = analyzeBreakingReview(`feat(api)!: 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved`)
        expect(result.valid).toBe(false)
        expect(result.errors).toContain('header 含 ! 但缺少 BREAKING CHANGE: footer')
    })

    it('BREAKING-CHANGE 连字符写法被拒绝且仍提示缺少人工确认', () => {
        const result = analyzeBreakingReview(`feat(api): 移除 v1 包装

BREAKING-CHANGE: 移除旧结构。`)
        expect(result.valid).toBe(false)
        expect(result.hasHyphenatedBreakingChange).toBe(true)
        expect(result.errors.some((error) => error.includes('BREAKING-CHANGE'))).toBe(true)
        expect(result.errors).toContain('缺少 Breaking-Review: 人工确认记录')
    })

    it('允许配置开启 BREAKING-CHANGE 兼容模式', () => {
        const result = analyzeBreakingReview(`feat(api)!: 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved
BREAKING-CHANGE: 移除旧结构。`, { allowHyphenatedBreakingChange: true })
        expect(result.valid).toBe(true)
        expect(result.hasBreakingChange).toBe(true)
        expect(result.hasHyphenatedBreakingChange).toBe(true)
    })

    it('BREAKING CHANGE 描述为空时失败', () => {
        const result = analyzeBreakingReview(`feat(api): 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE:`)
        expect(result.valid).toBe(false)
        expect(result.errors.some((error) => error.includes('描述为空'))).toBe(true)
    })

    it('BREAKING CHANGE 空行后接正文不能被当作描述', () => {
        const result = analyzeBreakingReview(`feat(api): 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE:

这段其实是正文，不应算作 footer 描述。`)
        expect(result.valid).toBe(false)
        expect(result.errors.some((error) => error.includes('描述为空'))).toBe(true)
    })

    it('BREAKING CHANGE 空描述后接其他合法 footer token 仍失败', () => {
        for (const footer of ['Acked-by: Someone <a@example.com>', 'Tested-by: Someone', 'Changelog: 记录']) {
            const result = analyzeBreakingReview(`feat(api): 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE:
${footer}`)
            expect(result.valid).toBe(false)
            expect(result.errors.some((error) => error.includes('描述为空'))).toBe(true)
        }
    })

    it('BREAKING CHANGE 下一行描述含冒号不被误判为 footer token', () => {
        const result = analyzeBreakingReview(`feat(api): 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE:
Remove foo: bar 的旧行为已移除。`)
        expect(result.valid).toBe(true)
    })

    it('正文中形似 footer 的行不能让 Breaking-Review 混入 footer 区', () => {
        const result = analyzeBreakingReview(`feat!: x

正文
Note: blah
Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE: y`)
        expect(result.valid).toBe(false)
        expect(result.errors.some((error) => error.includes('位于 footer 区'))).toBe(true)
    })

    it('非法日历日期被拒绝，合法闰日通过', () => {
        for (const date of ['2026-02-30', '2026-99-99', '2026-04-31']) {
            const result = analyzeBreakingReview(`feat(api): 移除 v1 包装

Breaking-Review: owner ${date} approved
BREAKING CHANGE: 移除旧结构。`)
            expect(result.valid).toBe(false)
            expect(result.errors.some((error) => error.includes('不是真实日历日期'))).toBe(true)
        }
        const leapResult = analyzeBreakingReview(`feat(api): 移除 v1 包装

Breaking-Review: owner 2024-02-29 approved
BREAKING CHANGE: 移除旧结构。`)
        expect(leapResult.valid).toBe(true)
    })

    it('小写 breaking-review 记录行按格式错误处理', () => {
        const result = analyzeBreakingReview(`feat(api): 移除 v1 包装

breaking-review: owner 2026-11-21 approved
BREAKING CHANGE: 移除旧结构。`)
        expect(result.valid).toBe(false)
        expect(result.errors.some((error) => error.includes('格式不合法'))).toBe(true)
    })

    it('前导空白 / * / | 变形的 Breaking-Review 记录行按格式错误处理', () => {
        for (const variant of ['  Breaking-Review: owner 2026-11-21 approved', '* Breaking-Review: owner 2026-11-21 approved', '| Breaking-Review: owner 2026-11-21 approved']) {
            const result = analyzeBreakingReview(`docs(readme): 更新说明

${variant}`)
            expect(result.valid).toBe(false)
            expect(result.errors.some((error) => error.includes('格式不合法'))).toBe(true)
        }
    })

    it('支持 <token> #issue 作为 footer 区起始行', () => {
        for (const footer of ['Refs #123', 'Closes #123']) {
            const result = analyzeBreakingReview(`feat!: x

${footer}
Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE: y`)
            expect(result.valid).toBe(true)
        }
    })

    it('footer note 多行/多段内容不影响 footer 区识别', () => {
        const result = analyzeBreakingReview(`feat!: x

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE: first paragraph

second paragraph`)
        expect(result.valid).toBe(true)
    })

    it('正文中行首 BREAKING CHANGE 也会被识别为破坏性标记', () => {
        const result = analyzeBreakingReview('feat(api): 调整\n\n正文说明\nBREAKING CHANGE: 移除旧结构。')
        expect(result.isBreaking).toBe(true)
        expect(result.valid).toBe(false)
        expect(result.errors).toContain('缺少 Breaking-Review: 人工确认记录')
    })

    it('允许 BREAKING-CHANGE 兼容模式时仍校验记录顺序', () => {
        const result = analyzeBreakingReview(`feat(api)!: x

BREAKING-CHANGE: y
Breaking-Review: owner 2026-11-21 approved`, { allowHyphenatedBreakingChange: true })
        expect(result.valid).toBe(false)
        expect(result.errors).toContain('Breaking-Review: 必须位于第一个 BREAKING CHANGE: 之前')
    })

    it('Breaking-Review 必须位于 footer 区（与正文以空行分隔）', () => {
        const result = analyzeBreakingReview(`feat(api)!: x

正文段落
Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE: y`)
        expect(result.valid).toBe(false)
        expect(result.errors.some((error) => error.includes('位于 footer 区'))).toBe(true)
    })

    it('BREAKING CHANGE 描述写在下一行时可通过', () => {
        const result = analyzeBreakingReview(`feat(api): 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE:
移除旧结构。`)
        expect(result.valid).toBe(true)
    })

    it('大小写、前导空白、* / | 形态的 breaking footer 也能识别', () => {
        const variants = [
            '  breaking change: 移除旧结构。',
            '* BREAKING CHANGE: 移除旧结构。',
            '| BREAKING CHANGE : 移除旧结构。',
        ]
        for (const variant of variants) {
            const result = analyzeBreakingReview(`feat(api): 调整\n\n${variant}`)
            expect(result.isBreaking).toBe(true)
            expect(result.valid).toBe(false)
            expect(result.errors).toContain('缺少 Breaking-Review: 人工确认记录')
        }
    })

    it('多条 footer 行与可选 footer 共存时可通过', () => {
        const result = analyzeBreakingReview(`feat(api)!: 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE: 移除旧结构。
Refs: #123
Signed-off-by: CaoMeiYouRen <test@example.com>`)
        expect(result.valid).toBe(true)
    })

    it('多条 Breaking-Review 记录时失败', () => {
        const result = analyzeBreakingReview(`feat(api)!: 移除 v1 包装

Breaking-Review: owner 2026-11-21 approved
Breaking-Review: owner 2026-11-22 approved
BREAKING CHANGE: 移除旧结构。`)
        expect(result.valid).toBe(false)
        expect(result.errors).toContain('破坏性提交只能包含一条 Breaking-Review: 记录')
    })

    it('非破坏性提交包含 Breaking-Review 时失败', () => {
        const result = analyzeBreakingReview(`docs(readme): 更新说明

Breaking-Review: owner 2026-11-21 approved`)
        expect(result.valid).toBe(false)
        expect(result.errors.some((error) => error.includes('非破坏性提交不应包含 Breaking-Review'))).toBe(true)
    })

    it('确认人标识不能包含空格', () => {
        expect(BREAKING_REVIEW_PATTERN.test('owner name 2026-11-21 approved')).toBe(false)
    })

    it('可选短哈希后缀格式不合法时失败', () => {
        expect(BREAKING_REVIEW_PATTERN.test('owner 2026-11-21 approved @xyz')).toBe(false)
        expect(BREAKING_REVIEW_PATTERN.test('owner 2026-11-21 approved @abc123')).toBe(false)
    })

    it('revert 默认消息保留原 ! 主题时不按破坏性 header 处理', () => {
        const result = analyzeBreakingReview('Revert "feat(api)!: 移除 v1 包装"\n\nThis reverts commit abcdef0.')
        expect(result.valid).toBe(true)
        expect(result.hasBangHeader).toBe(false)
        expect(result.isBreaking).toBe(false)
    })

    it('merge commit 不被误判为破坏性提交', () => {
        const result = analyzeBreakingReview('Merge branch \'feat/api\' into master')
        expect(result.valid).toBe(true)
        expect(result.isBreaking).toBe(false)
    })

    it('scope 含冒号时仍识别 ! header', () => {
        const result = analyzeBreakingReview(`feat(a:b)!: 调整行为

Breaking-Review: owner 2026-11-21 approved
BREAKING CHANGE: 调整行为。`)
        expect(result.hasBangHeader).toBe(true)
        expect(result.valid).toBe(true)
    })

    it('空消息不崩溃且不视为破坏性提交', () => {
        const result = analyzeBreakingReview('   \n')
        expect(result.valid).toBe(true)
        expect(result.isBreaking).toBe(false)
    })

    it('支持 CRLF 提交消息', () => {
        const result = analyzeBreakingReview(
            'feat(api)!: 移除 v1 包装\r\n\r\nBreaking-Review: owner 2026-11-21 approved\r\nBREAKING CHANGE: 移除旧结构。\r\n',
        )
        expect(result.valid).toBe(true)
    })
})

describe('breakingReviewRule', () => {
    it('通过时返回 valid', () => {
        const [valid, message] = breakingReviewRule({ raw: normalMessage })
        expect(valid).toBe(true)
        expect(message).toBe('')
    })

    it('缺少授权记录时返回清晰错误信息', () => {
        const [valid, message] = breakingReviewRule({ raw: 'feat(api)!: 移除 v1 包装\n\nBREAKING CHANGE: 移除旧结构。' })
        expect(valid).toBe(false)
        expect(message).toContain(BREAKING_REVIEW_ERROR_MESSAGE)
        expect(message).toContain('检测到破坏性变更，需人工授权并在提交消息中写入 Breaking-Review 记录；AI 提交请避免破坏性变更')
        expect(message).toContain('缺少 Breaking-Review: 人工确认记录')
    })

    it('when=never 不被当作放行开关', () => {
        const [valid, message] = breakingReviewRule(
            { raw: 'feat(api)!: 移除 v1 包装\n\nBREAKING CHANGE: 移除旧结构。' },
            'never',
        )
        expect(valid).toBe(false)
        expect(message).toContain('仅支持 always')
    })

    it('parser 未提供 raw 时使用 header/body/footer 兜底', () => {
        const [valid, message] = breakingReviewRule({
            raw: undefined,
            header: 'feat!: 破坏性调整',
            body: null,
            footer: null,
        })
        expect(valid).toBe(false)
        expect(message).toContain('缺少 Breaking-Review: 人工确认记录')
    })

    it('null/空 parsed 不崩溃', () => {
        const [valid] = breakingReviewRule({ raw: null, header: null, body: null, footer: null })
        expect(valid).toBe(true)
    })

    it('可通过 requireBreakingChangeFooter=false 放宽 footer 要求', () => {
        const [valid] = breakingReviewRule(
            {
                raw: `feat(api)!: 调整行为

Breaking-Review: owner 2026-11-21 approved`,
            },
            'always',
            { requireBreakingChangeFooter: false },
        )
        expect(valid).toBe(true)
    })
})

describe('commitlint 集成', () => {
    it('导出配置默认启用 breaking-review 规则与本地 plugin', () => {
        expect(config.rules['breaking-review']).toEqual([2, 'always'])
        expect(config.plugins).toHaveLength(1)
        expect(typeof config.plugins[0].rules['breaking-review']).toBe('function')
    })

    it('通过 commitlint load/lint 校验普通提交与破坏性提交', async () => {
        const loaded = await load({}, { cwd: process.cwd(), file: 'commitlint.config.ts' })
        const options: LintOptions = {
            parserOpts: loaded.parserPreset?.parserOpts as LintOptions['parserOpts'],
            plugins: loaded.plugins,
        }
        expect(loaded.rules['breaking-review']).toEqual([2, 'always'])

        const normalResult = await lint(normalMessage, loaded.rules, options)
        expect(normalResult.valid).toBe(true)

        const breakingResult = await lint(
            'feat(api)!: 移除 v1 包装\n\nBREAKING CHANGE: 移除旧结构。',
            loaded.rules,
            options,
        )
        expect(breakingResult.valid).toBe(false)
        expect(breakingResult.errors.some((error) => error.name === 'breaking-review')).toBe(true)
        expect(breakingResult.errors.some((error) => error.message.includes('检测到破坏性变更'))).toBe(true)

        const approvedResult = await lint(
            validBreakingMessage.replace('feat(api):', 'feat(api)!:'),
            loaded.rules,
            options,
        )
        expect(approvedResult.valid).toBe(true)

        const disabledResult = await lint(
            'feat(api)!: 移除 v1 包装\n\nBREAKING CHANGE: 移除旧结构。',
            { ...loaded.rules, 'breaking-review': [0] },
            options,
        )
        expect(disabledResult.valid).toBe(true)

        const relaxedResult = await lint(
            'feat(api)!: 移除 v1 包装\n\nBreaking-Review: owner 2026-11-21 approved',
            { ...loaded.rules, 'breaking-review': [2, 'always', { requireBreakingChangeFooter: false }] },
            options,
        )
        expect(relaxedResult.valid).toBe(true)
    })
})
