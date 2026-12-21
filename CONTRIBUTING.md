# 贡献指南

## 欢迎的 PR

1. **补齐 🟡 骨架脚本**：`publish/prepare/coupon/comment/metrics/daily.mjs`。接口约定见 `references/commands.md`。
2. **适配 CSDN 改版**：选择器变了就改脚本 + 更新 `references/selectors.md`，附改版日期。
3. **新功能**：定时发布、专栏巡检、旧文迭代等，先开 Issue 讨论再 PR。
4. **文档**： Err 例子、多账号适配经验、非 Windows 适配。

## PR 要求（硬性）

- 每个脚本 stdout **只输出一行 `RESULT=...`**，调试走 stderr；这是 token 经济性的基础。
- 写操作默认 dry-run，`--yes` 才落地。
- 附一段**脱敏**后的真实运行结果（末行 `RESULT=` 即可），说明在哪个页面版本上验证的。
- 不提交 `config.local.json`、`state/`、`browser-profile/`、任何 cookie/登录态文件。
- 不发站外链接/联系方式，不自动过验证码，不刷量。

## 开发环境

Node 22+（用全局 `fetch` / `WebSocket`），无需 npm install。本地起一个带 `--remote-debugging-port=9222` 的 Chrome 并登录 CSDN，然后：

```bash
node scripts/doctor.mjs        # 自检
node scripts/self-like.mjs latest   # dry-run 预览
node scripts/dm-reply.mjs           # dry-run 预览
```

## 提交流程

Fork → 分支 → PR。描述里写清「改了什么 / 在哪验证 / 脱敏结果」。维护者会在真实账号上复验后合并。
