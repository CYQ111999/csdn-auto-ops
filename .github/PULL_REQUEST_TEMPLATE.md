## 关联

- Issue / 认领分支：#___
- 分支名：`feat/...` 或 `fix/...`（须与 ROADMAP 一致）

## 改了什么

<!-- 一句话 -->

## 验证证据

- 验证页面/日期：
- 脱敏后的末行 `RESULT=`：
  ```
  RESULT=...
  ```
- 跑过的检查：`node --check` / `doctor` / 其他：

## 红线自查

- [ ] stdout 只输出一行 `RESULT=`，调试走 stderr
- [ ] 写操作默认 dry-run，`--yes` 才落地
- [ ] 未提交 `config.local.json` / `private/` / `memory/` / `data/` / cookie / 登录态
- [ ] 未引入站外链接 / 联系方式 / 自动过码 / 刷量
- [ ] 选择器变更已同步 `references/selectors.md` 并写明改版日期

## 致谢署名

希望以哪种身份被致谢（可选）：Feature Owner / Reviewer / Advisor / 不署名

<!-- 合并后维护者会写入 COMMUNITY.md 贡献者墙 + Release Notes -->
