---
name: csdn-auto-ops
slug: csdn-auto-ops
displayName: "CSDN 自主经营 Agent"
display_name: "CSDN 自主经营 Agent"
display_name_en: "CSDN Auto Ops Agent"
version: 0.3.0
summary: "配置一次账号与创作方向，之后 AI 自己选题、写文、发文、建专栏归类、按热度投流量券、抓数据并优化策略，零第三方依赖。"
description: "自主经营 CSDN 账号的 Agent 技能。用户只配置一次账号凭据与创作方向，之后 Agent 自动按学习权重选题、写文、发文、自动建专栏归类、按热度投流量券、抓取真实数据并自我学习优化策略；所有写操作默认 dry-run，凭据用 AES-256-GCM 加密存在本机 vault，遇验证码停下让用户处理。当用户说「帮我运营 CSDN / 自动发文 / 让 AI 自己经营博客 / 管我的 CSDN 账号」时使用。"
description_zh: "配置一次后 AI 自主经营 CSDN 账号：自动选题、写文、发文、建专栏归类、按热度投券、抓数据并自学习优化策略。"
description_en: "An autonomous agent for your CSDN blog: configure credentials and niche once, then it picks topics, writes and publishes posts, organizes columns, promotes by real performance and improves its own strategy."
tags: [csdn, blog, automation, agent, content, publishing, 运营, 自媒体]
license: MIT
homepage: "https://github.com/CYQ111999/csdn-auto-ops"
author: "陈弈全"
whenToUse: "需要 agent 长期自主经营 CSDN 账号——自动写文、自动发文、自动建专栏归类、按热度投券、三连私信回链、数据驱动自学习。纯选题聊天不需要。"
user-invocable: true
examples_zh: ["用 csdn-auto-ops 帮我打理 CSDN 账号", "帮我自动排这周的 CSDN 发文并发布", "看看我的 CSDN 账号最近数据，下一篇该写什么"]
examples_en: ["Run my CSDN account with csdn-auto-ops", "Plan and publish this week's CSDN posts automatically", "Review my recent CSDN stats and suggest the next topic"]
agent_created: true
---

# CSDN 自主经营 Agent

> **人只配置一次，之后 agent 自己经营。** 账号密码 + 创作方向 → 自动写文 → 自动发文建专栏归类 → 按热度投券 → 抓数据 → 自我学习 → 下一篇更好。

## 0. 一次性配置（只做一次）

检查 `<skill目录>/config.local.json`。不存在 → 按 `references/onboarding.md` 收集：

1. CSDN 用户名 / 密码（密码进加密 vault，不进配置、不进对话）
2. 创作方向 + 受众（题材拆成可切换的 `topic_columns` 映射）
3. 专栏清单（agent 会自动创建不存在的专栏并归类文章）
4. 回复链接（三连私信用，只收 `blog.csdn.net` 站内）
5. 本机路径（Chrome / profile / 数据目录）

调用 `node scripts/onboard.mjs --profile '<json>'`，看到 `RESULT=ONBOARD ok=1` 即完成。**之后不再问用户任何问题。**

## 1. 自主循环（每天，无需人参与）

Agent 通过 WorkBuddy automation 每天定时执行两步（见 `references/automation.md`）：

```bash
# 第一步：自动登录 + 生成今日写作 brief
node scripts/run-cycle.mjs prepare
# → RESULT=BRIEF ... draft=<路径>

# 第二步：agent 按 brief 写出草稿到 draft 路径，然后：
node scripts/run-cycle.mjs execute
# → RESULT=CYCLE ok=1 steps=5 report=<路径>
```

`execute` 内部按序自动完成：`publish`（建专栏/归类/发文）→ `engage`（自点赞收藏 + 三连回链）→ `metrics`（抓真实热度）→ `learn`（更新策略权重）→ `promote`（按热度投券）。单步失败写进日报，不影响后续。

## 2. 自学习闭环（这是"逐渐学会"的实现）

`memory/strategy.json` 存题材 / 标题模板 / 标签 / 时段的权重。`learn.mjs` 每轮读 `history.jsonl` 的真实数据，算相对账号基线的超额收藏率 lift，指数加权更新权重（`w = 0.7*w_old + 0.3*lift`）。`brain.mjs` 下次按权重采样选题，并避开近 10 篇重复题材。详见 `references/learning-loop.md`。

**样本少于 3 篇时 learn 跳过**，不拿噪声当规律。

## 3. 命令表

| 意图 | 命令 | 成功末行 |
|---|---|---|
| 一次性配置 | `onboard.mjs --profile '<json>'` | `RESULT=ONBOARD ok=1` |
| 凭据管理 | `vault.mjs set\|status\|forget` | `RESULT=VAULT ok=1` |
| 自动登录 | `auth.mjs --yes` | `RESULT=AUTH ok=1` |
| 今日选题 | `brain.mjs [date]` | `RESULT=BRIEF ...` |
| 自动发文 | `publish.mjs <draft.md> [--yes]` | `RESULT=PUBLISHED id=...` |
| 自动互动 | `engage.mjs [--yes]` | `RESULT=ENGAGE ...` |
| 抓热度 | `metrics.mjs [ids...]` | `RESULT=METRICS n=...` |
| 学习更新 | `learn.mjs` | `RESULT=LEARN ...` |
| 按热度投券 | `promote.mjs [--yes]` | `RESULT=PROMOTE n=...` |
| 循环编排 | `run-cycle.mjs prepare\|execute\|status` | `RESULT=CYCLE ...` |

## 4. 铁律

1. **密码只进加密 vault**（`private/vault.bin`，AES-256-GCM，密钥文件 0600）。绝不写进 config / stdout / RESULT / 对话。见 `references/security.md`。
2. **写操作默认 dry-run**：`--yes` 才落地。`run-cycle.mjs execute` 是唯一全自动入口，仅在完成配置后使用。
3. **渲染门禁**：Markdown 导入后 h2/pre 数不匹配 → 不发。排版报废的代价远大于几百 token。
4. **遇验证码 / 滑块立刻停**，不自动过码，报告用户手动处理。
5. **只投高于基线的近期新文**，临期券优先；投后核验券数 -1 + 推广记录。
6. **只回站内链接**，不群发、不刷量、不发站外联系方式。24h 陌生人上限 5。
7. **脚本 stdout 只输出一行 `RESULT=`**，调试走 stderr。Agent 不读页面 HTML。

## 5. 失败处理

- 单步 `FAIL=` → 写进 `state/<date>.report`，继续下一步，不整轮重来。
- 登录失效 → `auth.mjs` 从 vault 自动重登；重登失败才停。
- 浏览器断连 → 重启 `scripts/start-chrome.*`，重试 1 次。

## 6. 按需加载

| 场景 | 文件 |
|---|---|
| 首次配置 | `references/onboarding.md` |
| 理解自主循环 / 架构 | `references/architecture.md` |
| 学习算法细节 | `references/learning-loop.md` |
| 凭据安全 | `references/security.md` |
| 定时托管配置 | `references/automation.md` |
| DOM 选择器 / 改版校准 | `references/selectors.md` |
| 红线 | `references/compliance.md` |
