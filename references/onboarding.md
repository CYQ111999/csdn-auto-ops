# 一次性配置（只问一次，之后零管理）

> 目标：用户给完这些信息后再也不用管账号。所以这一轮要问全，不要分多轮挤牙膏。

## 必问清单

| # | 问题 | 用途 | 落到哪里 |
|---|---|---|---|
| 1 | CSDN 用户名 + 密码 | 首次登录；登录后靠 profile 会话，密码加密存 vault | `config.local.json` / `private/vault.bin` |
| 2 | 创作方向 + 受众（如「Go 后端 + 高并发，面向 1-3 年」） | 题材权重与写作 brief | `profile.niche` / `profile.audience` |
| 3 | 题材 → 专栏映射（如「Go并发→后端实战」「MySQL→数据库」） | agent 自动建专栏、自动归类 | `profile.topic_columns` |
| 4 | 标签池（5-10 个） | 发文标签与学习权重 | `profile.tags` |
| 5 | 三连私信回复链接（2-4 个自己的站内文章） | 自动回链 | `links`（非 `blog.csdn.net` 自动过滤） |
| 6 | 本机路径：Chrome 路径 / profile 目录 / 数据目录 | 启动 CDP 常驻浏览器 | `paths.*` |
| 7 | 每天写几篇 / 什么时段（默认 1 篇 20:00） | automation 排期 | `profile.publish_hour` |

密码处理：只在 `--profile` JSON 里传一次，`onboard.mjs` 立即写入加密 vault 并从进程内存消失。**不要回显密码，不要写进任何日志。**

## 收口

```bash
node scripts/onboard.mjs --profile '{
  "username":"...", "password":"...", "niche":"...", "audience":"...",
  "topic_columns":{"题材A":"专栏A","题材B":"专栏B"},
  "columns":["专栏A","专栏B"], "tags":["go","后端","高并发"],
  "links":["https://blog.csdn.net/.../article/details/..."],
  "data_dir":"D:/...", "chrome_path":"D:/...", "user_data_dir":"D:/...",
  "publish_hour":20
}'
```

`RESULT=ONBOARD ok=1` → 配置完成。随后跑 `node scripts/doctor.mjs` 与 `node scripts/auth.mjs --yes` 验证登录。

## 校验

- 链接白名单：非 `https://blog.csdn.net/` 自动过滤。
- `topic_columns` 的键要能被 `brain.mjs` 采样到；写「什么都发」等于没配。
- 密码可选：用户不愿给密码时，只扫码登录也行，但会话过期后需要人工介入一次。
