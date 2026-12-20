import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

describe('构建产物导出形态', () => {
    it('package.json 保留 CJS/ESM 双入口与类型声明', () => {
        const packageJson = JSON.parse(readFileSync(path.resolve('package.json'), 'utf8'))
        expect(packageJson.main).toBe('dist/index.cjs')
        expect(packageJson.module).toBe('dist/index.mjs')
        expect(packageJson.types).toBe('dist/index.d.mts')
        expect(packageJson.exports['.'].require).toBe('./dist/index.cjs')
        expect(packageJson.exports['.'].import).toBe('./dist/index.mjs')
        expect(packageJson.engines.node).toBe('>=26.13.0')
    })

    it('CJS require 直接返回配置对象，ESM 使用 default 导出配置', async () => {
        const require = createRequire(import.meta.url)
        const cjsConfig = require('../dist/index.cjs')
        expect(cjsConfig.rules['breaking-review']).toEqual([2, 'always'])
        expect(typeof cjsConfig.plugins[0].rules['breaking-review']).toBe('function')

        const esmModule = await import(pathToFileURL(path.resolve('dist/index.mjs')).href)
        expect(esmModule.default.rules['breaking-review']).toEqual([2, 'always'])
        expect(typeof esmModule.default.plugins[0].rules['breaking-review']).toBe('function')
    })
})
