# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

- 社区层：`ROADMAP.md` 可认领功能分支、`COMMUNITY.md` 邀请机制、Issue/PR 模板
- 宣传层：banner、SHOWCASE、首屏对比表

## [0.2.0] - 2026-12-21

完全重构：从「命令工具箱」改为「配置一次、AI 自主经营 + 数据自学习」。

### Added
- `vault.mjs`：账号密码 AES-256-GCM 加密，密钥 0600，支持 `forget`
- `auth.mjs`：会话失效自动重登
- `brain.mjs`：按学习权重选题，避开近 10 篇重复题材
- `publish.mjs`：自动建专栏 → 归类 → 导入 Markdown → 渲染门禁 → 标签/封面/摘要 → 发布
- `engage.mjs`：自点赞收藏 + 三连私信回链
- `metrics.mjs`：抓真实热度数据
- `promote.mjs`：热度分排序，只投高于基线的近期新文，临期优先
- `learn.mjs`：收藏率 lift → 指数加权更新题材/标题/标签/时段
- `run-cycle.mjs`：每日两步编排
- `references/`：architecture / learning-loop / security / automation / selectors / compliance / onboarding

### Removed
- 旧版「手动命令工具箱」脚本与定位：`dm-reply.mjs`、`self-like.mjs`、`commands.md`、`workflows.md`、`token-budget.md`
- v0.1.0 Release（定位错误，已撤回）

### Verified
- 全脚本 `node --check` 通过
- onboard 站外链接过滤生效
- 学习闭环离线验证：3 篇样本 → Go并发 1.16 / MySQL 0.84，`best_hour=20`，样本 < 3 自动跳过

### Known limits
- 真实 CSDN 页面端到端未跑；DOM 选择器需在真实账号首跑校准
- 写文由宿主 AI 按 brief 生成，非脚本硬编码
- 遇验证码需人工处理；不自动过码、不刷量

[0.2.0]: https://github.com/CYQ111999/csdn-auto-ops/releases/tag/v0.2.0
