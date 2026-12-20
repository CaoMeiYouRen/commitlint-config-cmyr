<h1 align="center">commitlint-config-cmyr </h1>
<p>
  <a href="https://www.npmjs.com/package/commitlint-config-cmyr" target="_blank">
    <img alt="Version" src="https://img.shields.io/npm/v/commitlint-config-cmyr.svg">
  </a>
  <a href="https://www.npmjs.com/package/commitlint-config-cmyr" target="_blank">
    <img alt="npm publish" src="https://img.shields.io/npm/dt/commitlint-config-cmyr?label=npm%20downloads&color=yellow">
  </a>
  <a href="https://github.com/CaoMeiYouRen/commitlint-config-cmyr/actions?query=workflow%3ARelease" target="_blank">
    <img alt="GitHub Workflow Status" src="https://img.shields.io/github/actions/workflow/status/CaoMeiYouRen/commitlint-config-cmyr/release.yml?branch=master">
  </a>
  <img src="https://img.shields.io/badge/node-%3E%3D26.13-blue.svg" />
  <a href="https://github.com/CaoMeiYouRen/commitlint-config-cmyr#readme" target="_blank">
    <img alt="Documentation" src="https://img.shields.io/badge/documentation-yes-brightgreen.svg" />
  </a>
  <a href="https://github.com/CaoMeiYouRen/commitlint-config-cmyr/graphs/commit-activity" target="_blank">
    <img alt="Maintenance" src="https://img.shields.io/badge/Maintained%3F-yes-green.svg" />
  </a>
  <a href="https://github.com/CaoMeiYouRen/commitlint-config-cmyr/blob/master/LICENSE" target="_blank">
    <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow.svg" />
  </a>
</p>

> 草梅友仁自定义的 commitlint 配置 - 一个更符合中文环境使用习惯的提交信息规范

## 🚀 特性

-   🌏 **中文友好**: 完整的中文提示和描述
-   🎨 **表情符号**: 为每种提交类型配置了对应的 emoji
-   🔧 **合理默认**: 基于 Conventional Commits 规范，但更加宽松
-   ⚡ **开箱即用**: 简单配置即可使用
-   📝 **交互式提交**: 支持 commitizen 交互式提交

## 🎯 支持的提交类型

| 类型       | 描述         | Emoji |
| ---------- | ------------ | ----- |
| `feat`     | 新功能       | ✨    |
| `fix`      | 错误修复     | 🐛    |
| `docs`     | 文档更改     | 📝    |
| `style`    | 代码样式更改 | 💎    |
| `refactor` | 代码重构     | 📦    |
| `perf`     | 性能优化     | ⚡    |
| `test`     | 测试相关     | ✅    |
| `build`    | 构建相关     | 👷    |
| `ci`       | CI/CD 相关   | 🔧    |
| `chore`    | 其他杂项     | 🎫    |
| `revert`   | 回退提交     | ⏪    |

## 📋 依赖要求

-   Node.js >=26.13.0（满足 `@commitlint/cli` 21、`tsdown`、`lint-staged`、`semantic-release` 等直接开发/发布工具链要求；CI 固定 Node 26.13.1）

## 📦 安装

### npm

```bash
npm install --save-dev commitlint-config-cmyr
```

### yarn

```bash
yarn add --dev commitlint-config-cmyr
```

### pnpm

```bash
pnpm add --save-dev commitlint-config-cmyr
```

## ⚙️ 配置使用

### 1. 安装 commitlint CLI

```bash
npm install --save-dev @commitlint/cli
```

### 2. 创建配置文件

在项目根目录下创建 `commitlint.config.js` 或 `commitlint.config.ts` 文件：

#### JavaScript 配置

```javascript
// commitlint.config.js
export default {
    extends: ["cmyr"],
};
```

#### TypeScript 配置

```typescript
// commitlint.config.ts
const Configuration: UserConfig = {
    extends: ["cmyr"],
};

export default Configuration;
```

### 3. 添加 Git Hooks（可选但推荐）

#### 使用 husky

安装 husky：

```bash
npm install --save-dev husky
npx husky install
```

添加 commit-msg hook：

```bash
npx husky add .husky/commit-msg 'npx commitlint --edit $1'
```

### 4. 配置交互式提交（可选）

如果想要使用交互式提交，需要安装 commitizen：

```bash
npm install --save-dev commitizen cz-conventional-changelog-cmyr
```

在 `package.json` 中添加：

```json
{
    "config": {
        "commitizen": {
            "path": "cz-conventional-changelog-cmyr"
        }
    },
    "scripts": {
        "commit": "cz"
    }
}
```

然后使用以下命令进行交互式提交：

```bash
npm run commit
```

## 📝 使用示例

### 有效的提交信息示例

```
feat: 添加用户登录功能

fix(auth): 修复登录验证失败的问题

docs: 更新API文档

style: 修复代码格式问题

refactor: 重构用户管理模块

perf: 优化数据库查询性能

test: 添加单元测试

build: 升级webpack配置

ci: 更新GitHub Actions工作流

chore: 更新依赖包版本

revert: 回退"添加用户登录功能"
```

## 🔧 自定义配置

如果需要自定义规则，可以在配置文件中覆盖默认规则：

```typescript
// commitlint.config.ts
import type { UserConfig } from "@commitlint/types";

const Configuration: UserConfig = {
    extends: ["cmyr"],
    rules: {
        // 自定义提交类型
        "type-enum": [
            2,
            "always",
            [
                "feat",
                "fix",
                "docs",
                "style",
                "refactor",
                "perf",
                "test",
                "build",
                "ci",
                "chore",
                "revert",
                "custom", // 添加自定义类型
            ],
        ],
        // 自定义标题最大长度
        "header-max-length": [2, "always", 100],
        // 强制要求作用域
        "scope-empty": [2, "never"],
    },
};

export default Configuration;
```

## 📋 默认规则

此配置包含以下默认规则：

| 规则                     | 级别     | 配置   | 说明                        |
| ------------------------ | -------- | ------ | --------------------------- |
| `type-enum`              | error    | always | 限制提交类型在预定义列表中  |
| `subject-full-stop`      | disabled | never  | 不强制要求主题以句号结尾    |
| `subject-case`           | disabled | never  | 不限制主题大小写            |
| `body-max-line-length`   | disabled | never  | 不限制正文行长度            |
| `footer-max-line-length` | disabled | never  | 不限制页脚行长度            |
| `header-max-length`      | error    | 140    | 限制标题最大长度为 140 字符 |
| `breaking-review`        | error    | always | 破坏性提交需人工授权记录    |

## 🚨 破坏性提交人工授权校验

本配置内置本地 plugin 规则 `breaking-review`（默认 `[2, 'always']`），在 commit-msg / commitlint 校验阶段识别破坏性提交并检查人工授权记录：

- **识别范围**：header 中的 `!`（`feat!: ...`、`feat(scope)!: ...`），以及提交消息全文逐行匹配的 `BREAKING CHANGE:` / `BREAKING-CHANGE:`（大小写不敏感，兼容前导空白、`*`、`|` 等 parser note 形态；包括正文中独立成行的标记，规范仍要求将其写在 footer）。
- **授权记录格式**：必须写入 footer，且位于第一个 `BREAKING CHANGE:` 之前（记录行必须使用标准大写 `Breaking-Review:`；小写 `breaking-review:` 或变形会按格式错误处理）：

  ```text
  Breaking-Review: <确认人标识> <YYYY-MM-DD> <approved|approved-with-migration> [@<7-40 位小写十六进制短哈希>]
  ```

- **完整示例**：

  ```text
  feat(api): 移除 v1 响应包装

  - 响应体改为直接返回业务数据

  Breaking-Review: owner 2026-11-21 approved
  BREAKING CHANGE: 移除 { code, message, data } 包装，客户端需按新结构解析。
  ```

- **失败提示示例**：

  ```text
  ✖ 检测到破坏性变更，需人工授权并在提交消息中写入 Breaking-Review 记录；AI 提交请避免破坏性变更。校验失败：缺少 Breaking-Review: 人工确认记录 [breaking-review]
  ```

规则约束：

- 破坏性提交必须同时提供合规的 `Breaking-Review:` 与**非空** `BREAKING CHANGE:` footer；只写 `!` 会失败。
- 破坏性提交只能包含一条 `Breaking-Review:`，必须位于消息末尾 footer 区（由空行与正文分隔，首行为 footer token），且位于第一个 `BREAKING CHANGE:` 之前。
- 默认禁止连字符写法 `BREAKING-CHANGE:`，请使用 `BREAKING CHANGE:`。
- 非破坏性提交不得包含 `Breaking-Review:` 记录（不同大小写/变形的不合规记录也会被判格式错误）。
- `Breaking-Review:` 记录按标准行首 `Breaking-Review: <...>` 书写，区分大小写；不支持前导空白 / `*` / `|` 变形；规则配置键为小写 `breaking-review`。
- 单条 commit 的破坏性判定与人工确认记录校验由 commitlint 完成；commitlint 本身不扫描历史提交，历史范围审计或 CI 门禁需另行配合 `git log` 扫描脚本。

### AI 与人工协作流程

- **AI 提交**：默认避免产生破坏性变更；若必须产生，先向用户说明破坏面与迁移方式并请求人工授权，不自行填写授权记录。
- **人工授权**：确认对象是最终 diff 与最终提交消息；确认后按格式写入 `Breaking-Review:`（`approved-with-migration` 需在正文或项目文档给出迁移路径）。
- **重确认**：确认后提交树或提交消息发生变化（含 amend / rebase）需重新确认；合并时由合并者确保记录保留在落库消息中。
- **校验边界**：机器检查只能验证记录存在、格式与位置，不能验证确认人是否真实授权；AI 自检与 Review Gate 不替代人工确认。

### 配置与兼容性

本仓库通过 `.husky/commit-msg` 中的 `commitlint --edit "$1"` 在本地提交时生效；该目录不会随 npm 包发布（`files` 仅包含 `dist`），**消费方需要在自己的项目中配置 `commit-msg` hook**，例如 husky：

```sh
# .husky/commit-msg
npx --no-install commitlint --edit "$1"
```

commitlint 配置中使用短名称 `cmyr` 继承本配置（commitlint 会自动补全 `commitlint-config-` 前缀）：

```typescript
// commitlint.config.ts
export default {
    extends: ['cmyr'],
    rules: {
        // 如暂不需要门禁，可覆盖为关闭（共享配置默认开启，属于行为变更，建议在主版本中说明）
        // 'breaking-review': [0],
        'breaking-review': [2, 'always', {
            allowHyphenatedBreakingChange: false,
            requireBreakingChangeFooter: true,
        }],
    },
}
```

**导出形态**：`package.json` 通过 `main` / `module` / `types` / `exports` 提供双入口；CJS `require('commitlint-config-cmyr')` 直接返回配置对象，ESM `import config from 'commitlint-config-cmyr'` 使用 `default` 导出配置对象。

共享配置默认启用 `breaking-review`，如需关闭或放宽参数请在消费方配置中显式覆盖。该默认行为对既有消费方属于破坏性行为变更，同时最低 Node.js 要求上调至 26.13.0；升级时建议按主版本发布并在发布说明中提示。

## 🛠️ 开发相关

### 开发模式

```bash
npm run dev
```

### 构建项目

```bash
npm run build
```

### 代码检查

```bash
npm run lint
```

### 交互式提交

```bash
npm run commit
```

## 🤝 相关项目

-   [@commitlint/config-conventional](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional) - 本配置基于此扩展
-   [cz-conventional-changelog-cmyr](https://github.com/CaoMeiYouRen/cz-conventional-changelog-cmyr) - 配套的 commitizen 适配器
-   [conventional-changelog-cmyr-config](https://github.com/CaoMeiYouRen/conventional-changelog-cmyr-config) - 配套的 changelog 配置

## 💡 为什么选择这个配置？

-   **中文环境友好**: 所有提示信息都是中文，便于团队使用
-   **合理的默认值**: 基于实际项目经验优化的规则配置
-   **灵活性**: 可以根据项目需要轻松自定义规则
-   **完整的工具链**: 配合其他工具形成完整的提交规范解决方案

## 📚 相关资源

-   [Conventional Commits 规范](https://www.conventionalcommits.org/zh-hans/)
-   [commitlint 官方文档](https://commitlint.js.org/)
-   [commitizen 使用指南](https://github.com/commitizen/cz-cli)

## 🔍 常见问题

### Q: 如何在现有项目中集成？

A: 按照上述配置步骤操作，如果项目已有 commitlint 配置，只需要将 extends 改为 `['cmyr']` 即可。

### Q: 可以和其他 commitlint 配置同时使用吗？

A: 可以，配置会按照 extends 数组的顺序进行合并，后面的配置会覆盖前面的配置。

### Q: 如何禁用某些规则？

A: 在配置文件的 rules 中设置对应规则的级别为 0（禁用）即可。

## 👥 作者

👤 **CaoMeiYouRen**

-   Website: [https://blog.cmyr.ltd/](https://blog.cmyr.ltd/)
-   GitHub: [@CaoMeiYouRen](https://github.com/CaoMeiYouRen)

## 🤝 贡献

欢迎 贡献、提问或提出新功能！<br />如有问题请查看 [issues page](https://github.com/CaoMeiYouRen/commitlint-config-cmyr/issues). <br/>贡献或提出新功能可以查看[contributing guide](https://github.com/CaoMeiYouRen/commitlint-config-cmyr/blob/master/CONTRIBUTING.md).

## 💰 支持

如果觉得这个项目有用的话请给一颗 ⭐️，非常感谢

## 📝 License

Copyright © 2021 [CaoMeiYouRen](https://github.com/CaoMeiYouRen).<br />
This project is [MIT](https://github.com/CaoMeiYouRen/commitlint-config-cmyr/blob/master/LICENSE) licensed.

---

_This README was generated with ❤️ by [cmyr-template-cli](https://github.com/CaoMeiYouRen/cmyr-template-cli)_
