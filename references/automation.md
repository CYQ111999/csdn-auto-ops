# 定时自主运行（用户配一次后不再管）

## 目标形态

用户配好账号与方向后，剩下的交给 WorkBuddy automation：每天定时唤起 agent，agent 调 `run-cycle.mjs prepare` → 按 brief 写文 → 调 `run-cycle.mjs execute`。人不再参与。

## 一次性设置 automation

在 WorkBuddy 里创建循环任务（schema 见工具 `automation_update`）：

- scheduleType: `recurring`
- rrule: `FREQ=DAILY;BYHOUR=<publish_hour-1>;BYMINUTE=30`（提前 30 分钟写好文）
- prompt（自包含，未来运行无当前对话上下文）：

```
用 csdn-auto-ops skill 自主经营 CSDN 账号。skill 目录：~/.workbuddy/skills/csdn-auto-ops（或用户实际安装路径）。
每天执行：
1. 运行 `node <skill>/scripts/run-cycle.mjs prepare`，读末行 RESULT=BRIEF 和 draft 路径。
2. 按 brief 的 topic/title_pattern/column/tags/tone/audience，用文章方向写出一篇完整技术文章到 draft 路径：
   - 正文不带首行 H1，用 ## 分节，代码块必须带语言标识
   - 内容原创、有可运行代码或具体步骤，禁止 AI 腔
   - 标题要具体，避免「聊聊XX」这类泛标题
3. 运行 `node <skill>/scripts/run-cycle.mjs execute`，读末行 RESULT=CYCLE。
4. 若任一步 FAIL，读 state/<date>.report 定位，不要重试超过 1 次；遇验证码停并说明。
5. 只报告一行 RESULT 和必要的失败原因，不要粘贴页面 HTML。
```

## 为什么分两段

写文是生成任务（需要模型），其余是确定性任务（脚本）。分开后：
- 脚本段零 token 浪费，Agent 只看 6 行结果
- 写文段可换任何模型，不影响自动化链路

## 手动触发（调试用）

```bash
node scripts/run-cycle.mjs status       # 看今日 brief/draft 是否就绪
node scripts/run-cycle.mjs prepare      # 登录 + 生成 brief
node scripts/run-cycle.mjs execute      # 发布+互动+数据+学习+投券
```

## 前置条件

- 常驻 Chrome 已用 `scripts/start-chrome.*` 拉起（CDP 9222）
- `config.local.json` 已配置且 `vault` 已存凭据（或首跑已扫码登录）
- 所有路径在 D 盘（用户约定）
