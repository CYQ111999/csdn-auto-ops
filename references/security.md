# 凭据安全

## 存什么、不存什么

| 数据 | 位置 | 加密 | 是否进 git |
|---|---|---|---|
| 账号密码 | `private/vault.bin` | AES-256-GCM | 否（gitignore） |
| 加密密钥 | `private/.key` | 文件权限 0600 | 否（gitignore） |
| 用户名 / 方向 / 路径 | `config.local.json` | 否（非敏感） | 否（gitignore） |
| 浏览器会话 | `user_data_dir` | 浏览器自身 | 否（gitignore） |

**密码绝不写进**：`config.local.json`、`config.example.json`、任何 `RESULT=`、stdout、日志、README、对话回显。

## 加密实现

`vault.mjs` 用 Node 内置 `crypto`：

- AES-256-GCM，随机 12 字节 IV，认证 tag 一起存。
- 密钥 32 字节随机，存 `private/.key`，权限 0600；也可用环境变量 `CSDN_VAULT_KEY`（base64）覆盖，适合 CI。
- 篡改密文会导致认证失败，`readCredentials()` 返回 null，不会拿错密码去登录。

## 用户控制

```bash
node scripts/vault.mjs status   # 只显示是否已存 + 更新时间，不显示密码
node scripts/vault.mjs forget   # 删除密文和密钥
```

## 登录流程中的密码

`auth.mjs` 从 `readCredentials()` 拿到明文后，只在浏览器 input 里 `dispatchEvent` 注入，不打印、不写 state。登录成功后立刻丢弃引用；后续靠 profile 会话。

## 分享给别人的安全边界

- 本仓库不含任何真实凭据；示例全是占位符。
- 使用者自己的 `private/` `memory/` `data/` `config.local.json` 全部 gitignore。
- 不要把这些目录打包发给别人；贡献 PR 前用 `git status` 确认无隐私文件。

## 已知限制

- 密钥和密文在同一台机器上：拿到磁盘访问权的人可解密。这是本地自动化的固有权衡。
- 如果在共享机器上跑，用 `CSDN_VAULT_KEY` 环境变量指向外部密钥管理服务，避免落盘。
- 会话过期且验证码出现时，agent 会停并提示人工处理，不自动过码。
