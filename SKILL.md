---
name: csdn-auto-ops
description: 通用 CSDN 博客全托管运营 skill（发布/定时/点赞收藏/流量券/评论/三连私信自动回复/数据复盘）。适用于任意技术方向账号，首轮对话采集账号配置后写入 config.local.json，之后每日一条命令完成运营。当用户要求打理 CSDN 博客、发文、定时发布、投券、点赞收藏、回复三连私信、查阅读数据时使用。零第三方依赖，Node 22+ 直连 Chrome CDP 9222。
whenToUse: 需要真实驱动浏览器操作 CSDN——发文、定时、导入 Markdown、标签封面摘要、自己点赞收藏、投流量券、评论维护、三连私信自动回链接、数据复盘。纯选题讨论不需要。
user-invocable: true
agent_created: true
---

# CSDN 全托管运营（通用版）

> 账号无关的运营配方。首轮对话确定「你是谁、写什么、发多少、回什么」，落到 `config.local.json`，之后每天只跑一条命令。
> **设计目标：单次运营 Agent 上下文 ≤ 800 tokens**（做法见 `references/token-budget.md`）。

## 0. 首次运行门禁（未配置禁止任何写操作）

执行任何 CSDN 写操作前，先检查 `<skill目录>/config.local.json` 是否存在且 `profile.onboarded === true`。

- **不存在 / onboarded=false** → 进入首轮对话，严格按 `references/onboarding.md` 问 6 个问题，用 `scripts/onboard.mjs` 写配置。**问完之前不打开浏览器、不发任何请求。**
- **已存在** → 直接读 `config.local.json`（一次），跳到 §2 命令路由。**不要重复问用户已回答的问题。**

关键：别人的文章方向不同 → 文章方向、专栏、标签池、文风、回复链接全部以 `config.local.json` 为准，**不得套用本 skill 里的示例值**。示例值只在 `assets/config.example.json`。

## 1. 铁律（违反＝整轮作废）

1. **一切 CSDN 数据走浏览器**。CSDN 对非浏览器客户端返回 HTTP 521。脚本统一连本地常驻 Chrome 的 CDP 端口 9222。
2. **写操作默认 dry-run**。任何会发布/发送/点赞/投券的脚本，不带 `--yes` 只打印「将要做什么」+ `RESULT=DRY_RUN`，绝不落地。这是防误发与防风控的硬闸门。
3. **遇滑块/安全验证立刻停**，不关浏览器，报告用户手动处理。**严禁自动过验证码。**
4. **所有等待用轮询，禁止硬 sleep 固定秒数**（脚本内已封装 `waitFor`）。
5. **每条命令只看末行 `RESULT=`**。不要读脚本的调试日志进上下文（这是 token 大头）。
6. **只操作自己的文章**；点赞/收藏只给自己文章；私信只回站内链接，**严禁微信/QQ/二维码/站外链接**（判营销导流，轻则限流重则降权）。
7. **额度以页面实时提示为准**，不信等级页数字；读不到就停，不反复重试。

## 2. 命令路由（Agent 只需记住这张表）

所有脚本：`node <skill目录>/scripts/<脚本> [--yes] [参数]`。脚本共用 `scripts/cdp.mjs` 里的 CDP 客户端。

| 用户意图 | 脚本 | 参数 | 成功末行 |
|---|---|---|---|
| 环境自检 / 登录检查 | `doctor.mjs` | 无 | `RESULT=DOCTOR ok=1` |
| 首轮配置 | `onboard.mjs` | `--profile '<json>'` | `RESULT=ONBOARD ok=1` |
| 发文（从草稿箱取） | `publish.mjs` | `<articleId> <专栏名>` | `RESULT=PUBLISHED id=...` |
| 导入 Markdown 备稿 | `prepare.mjs` | `NEW <md> <封面> <标题> <摘要> <tags...>` | `RESULT=PREPARED id=...` |
| **自己点赞+收藏** | `self-like.mjs` | `<articleId\|latest>` | `RESULT=SELF_LIKE aid=... like=ON fav=ON/OFF` |
| 投流量券 | `coupon.mjs` | `[<关键词> <券数>]` | `RESULT=COUPON n=...` |
| 评论维护 | `comment.mjs` | `[<条数>]` | `RESULT=COMMENT n=...` |
| **三连私信自动回链接** | `dm-reply.mjs` | `[--limit N]` | `RESULT=DM_REPLY n=... skipped=...` |
| 数据回填 | `metrics.mjs` | 无 | `RESULT=METRICS n=...` |
| 每日一条龙 | `daily.mjs` | 无 | `RESULT=DAILY ...` |

> ⚠️ **本仓库已实现 `self-like.mjs` 与 `dm-reply.mjs`**（原作者账号缺失的两项）。其余脚本给出可直接跑的骨架 + 实测选择器，需在目标账号上首跑校准一次。

## 3. 五个高频决策

**发文时段**：默认 20:00 前后（技术读者晚间空闲）。配置 `profile.publish_time` 可改。**发后 30 分钟内**必须完成点赞/收藏/投券，首小时互动直接影响推荐权重。

**收藏权重**：CSDN 排序 **收藏 > 评论 > 点赞 > 阅读**。文末要「一句能答的提问 + 带具体理由的收藏引导」，只喊收藏会杀掉评论。

**自己收藏**：平台可能禁止自收藏（点击无效）。`self-like.mjs` 试一次，`fav=OFF` 就记录，不重复点。

**三连私信**：只回「确实三连过 + 主动来问链接」的人，模板按 `config.links` 生成，3 套轮换防营销判定。**24h 内陌生人私信上限 5 个**（会员 10 个），脚本自带去重与限流。

**文章方向**：首轮对话确定后写进 `profile.niche` 与 `profile.columns`，所有发文/标签/专栏归属都查这张表，不要凭示例猜。

## 4. 失败处理（统一）

- 任一脚本末行出现 `RESULT=... FAIL=...` → 停止当前阶段，记一行异常，跳到下一阶段；**同一操作最多重试 1 次**。
- 未登录 / 验证码 / 风控 → 停，说一句话让用户手动登录或过验证，不反复重试。
- 浏览器断连 → 跑 `scripts/start-chrome.*` 重新拉起常驻 Chrome，再重试 1 次。

## 5. 详细资料按需加载（不要一次读完）

| 什么时候读 | 文件 |
|---|---|
| 首轮对话（配置采集） | `references/onboarding.md` |
| 需要具体 DOM 选择器 / 踩坑 | `references/selectors.md` |
| 想进一步压 token | `references/token-budget.md` |
| 合规红线 / 什么不能做 | `references/compliance.md` |
| 某项运营的完整 SOP | `references/workflows.md` |
| 命令参数全集 | `references/commands.md` |

## 6. 后台常驻 Chrome（所有脚本的前提）

脚本默认连 `http://127.0.0.1:9222`。Windows 用 `scripts/start-chrome.bat`（双击，前台阻塞常驻），或:
```bash
"<chrome.exe路径>" --remote-debugging-port=9222 --remote-allow-origins=* --no-sandbox \
  --no-first-run --user-data-dir="<你的profile目录>" \
  --disable-blink-features=AutomationControlled --no-proxy-server \
  "https://mp.csdn.net/mp_blog/manage/article"
```
路径全部来自 `config.local.json.paths`，不写死。
