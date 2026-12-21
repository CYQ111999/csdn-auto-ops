# Token 最小化：这套 skill 为什么便宜

## 目标

单次每日运营 Agent 上下文 **≤ 800 tokens**；批量写稿 **每篇 ≤ 300 tokens**（对标 web-publish 的公开基准：CLI 模式 ~300 vs eval 模式 5-14k）。

## 五个杠杆（按收益排序）

### 1. CLI 边界：Agent 只看一行 RESULT（收益最大）
把「浏览器操作 → DOM 读取 → 判断 → 下一步」整段封进脚本。Agent 的输入只有：
- 一条命令（约 20 tokens）
- 末行 `RESULT=...`（约 30 tokens）

**不要**把 eval 返回的 JSON、页面 HTML、调试日志读进上下文。脚本里所有调试输出走 `stderr`（`cdp.mjs` 的 `log()`），stdout 只留一行结果。

反例（贵）：Agent 逐轮 `eval` 读 DOM → 每轮 500-2000 tokens × 20 轮 = 10k+。
正例（便宜）：`node dm-reply.mjs --yes` → `RESULT=DM_REPLY n=3 skipped=1`。

### 2. 渐进式披露：SKILL.md 只放路由
SKILL.md 保持 < 200 行，只放「门禁 + 铁律 + 命令表」。详细选择器、SOP、红线放 `references/`，**遇到具体问题才读**。盲目一次读完所有 reference 是本末倒置。

### 3. 配置单一来源：首轮问一次，之后不再问
账号方向、专栏、标签、链接全在 `config.local.json`，脚本自己读。Agent 不需要在对话里重复这些信息，也不需要每次重新推断「这篇归哪个专栏」。

### 4. 状态文件代替重读
断点续跑靠 `state/YYYY-MM-DD.log` 与 `ckpt`，不靠「重新读一遍所有资料搞清楚做到哪」。每步脚本末尾写一行状态，下次直接 grep。

### 5. 批处理：一个命令 = 一个阶段
`daily.mjs` 一条命令跑完「自检 → 发布 → 点赞 → 投券 → 评论 → 私信回复 → 回填」，Agent 只读 6 行 RESULT。任何阶段失败只影响那一行，不整轮重来。

## 实测对照（用户自己的账号数据，2026-10 ~ 12）

| 阶段 | 旧（Agent 逐 eval） | 新（脚本化） |
|---|---|---|
| 每日发布 | 20+ 次模型往返 | 1 条 `s_daily.sh` + 1 行 RESULT |
| 断网重续 | 19 分钟零浏览器操作（反复重读 SKILL.md） | 读 state 一行，从断点续 |
| 周批量写稿 | 15 篇 × 读资料 + 往返 | 15 条 `s1_prepare.sh` + 15 行 RESULT |

## 不要为了省 token 牺牲这些

- 不要跳过渲染门禁（导入 Markdown 后必须校验 h2/pre 数）——发布报废的代价远大于几百 token。
- 不要跳过 dry-run 默认闸门——误发/误私信不可撤回。
- 不要自动过验证码——账号风险不可逆。
