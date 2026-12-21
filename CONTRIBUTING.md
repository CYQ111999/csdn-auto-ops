# 贡献指南

> 这是一个**功能分支认领制**项目：先认领，再动手，避免重复 PR。
> 完整分支清单与验收标准见 [ROADMAP.md](ROADMAP.md)。邀请/角色说明见 [COMMUNITY.md](COMMUNITY.md)。

## 30 秒开始

```bash
git clone https://github.com/CYQ111999/csdn-auto-ops.git
cd csdn-auto-ops
git checkout -b feat/your-branch   # 名字必须和 ROADMAP 认领的一致
node --check scripts/<你改的脚本>.mjs
node scripts/doctor.mjs            # 需本地常驻 Chrome + CDP 9222
```

Node 22+，零 npm install（用全局 `fetch` / `WebSocket`）。

## 认领 → 提交流程

1. **认领**：在目标 Issue 评论 `/claim`，或开 `功能分支提案` Issue。维护者 24h 内置 🟡。
2. **开发**：从 `main` 切分支，命名 = ROADMAP 里的分支名。
3. **提交**： Conventional Commits：`feat:` / `fix:` / `docs:` / `refactor:` / `test:` / `chore:`。
   - 例：`feat(learn): add half-life decay to topic weights`
4. **PR**：用 PR 模板，填写：改了什么 / 在哪个页面版本验证 / 脱敏后的 `RESULT=` 末行 / 关联 Issue。
5. **评审**：维护者 48h 内首轮反馈。合并后进致谢墙。

## 硬性要求（违反即退回）

- **stdout 只输出一行 `RESULT=...`**；调试信息走 stderr。这是 token 经济性的基础。
- **写操作默认 dry-run**，`--yes` 才落地。新增写脚本必须遵守。
- **不提交私有数据**：`config.local.json`、`private/`、`memory/`、`data/`、`browser-profile/`、任何 cookie/登录态。全部已 gitignore。
- **不自动过验证码、不刷量、不发站外链接或联系方式**。
- 附**脱敏**的真实运行结果（末行 `RESULT=` 即可），说明验证时的页面版本/日期。
- 选择器变更必须同步更新 `references/selectors.md` 并写明改版日期。

## 欢迎的贡献类型

| 类型 | 例子 |
|---|---|
| 功能分支 | ROADMAP 中任一 🟢 项 |
| 选择器适配 | CSDN 改版后修 `publish/auth/promote` 的 DOM 选择器 |
| 学习算法 | A/B 标题、时间衰减、回测 |
| 平台适配 | Docker、GitHub Action、macOS/Linux 路径 |
| 文档 | 错误码表、多账号经验、非 Windows 踩坑 |
| 安全审计 | vault 加密、密钥权限、风控边界（见 `SECURITY.md`） |

## 本地验证清单

```bash
node --check scripts/*.mjs                       # 全部脚本语法
node scripts/onboard.mjs --profile '<测试JSON>'  # 配置写入（用假账号）
node scripts/brain.mjs                           # 选题
node scripts/learn.mjs                           # 学习（样本 <3 应跳过）
node scripts/promote.mjs                         # 投券 dry-run
node scripts/vault.mjs status                    # 凭据状态
```

测试后删除 `config.local.json`、`memory/`、`private/`、`data/` 再提交。

## 行为准则

参与即遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。安全风险走 [SECURITY.md](SECURITY.md) 的披露流程，不要公开 Issue。

## 致谢

每个合并的 PR 作者会写入 `COMMUNITY.md` 的贡献者墙与对应 Release Notes。首次贡献者也会被 @ 到合并评论里。
