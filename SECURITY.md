# Security Policy

## 支持范围

目前仅最新 release（`v0.2.0`）接受安全修复。

## 报告漏洞

**不要开公开 Issue。**

通过 [GitHub Security Advisory](https://github.com/CYQ111999/csdn-auto-ops/security/advisories/new) 私下报告，包含：

- 问题描述
- 复现步骤
- 影响范围（哪些脚本 / 什么数据）
- 建议修复（可选）

维护者 48h 内确认，7 天内给出修复或说明。

## 本项目的安全边界

以下是**设计上明确不做**的事，不属于漏洞：

- 不自动过验证码 / 滑块（命中即停）
- 不绕过 CSDN 接口鉴权
- 不刷量、不批量群发
- 不发站外链接 / 联系方式

以下属于安全问题，欢迎报告：

- 凭据（密码 / vault / 密钥）泄露到 stdout、日志、配置或对话
- 私有数据被写进 git 跟踪文件
- 脚本在 dry-run 下执行了真实写操作
- 私信 / 发文绕过 `--yes` 闸门
- 注入攻击（如文章内容被当命令执行）

## 凭据处理

- 密码只进 AES-256-GCM 加密的 `private/vault.bin`，密钥文件 0600。
- 所有私有目录（`private/` `memory/` `data/` `config.local.json`）已 gitignore。
- 一键清除：`node scripts/vault.mjs forget`。

详见 `references/security.md`。
