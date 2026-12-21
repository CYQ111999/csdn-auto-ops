# 首轮对话：6 个问题（别人文章方向不同，必须问）

> 只在 `config.local.json` 不存在时执行。**问完之前不打开浏览器、不发任何请求。**
> 一次问完 6 个，不要分多轮。用户答不上来的给默认值并说明可后改。

## 问题清单

| # | 问什么 | 为什么需要 | 默认值 |
|---|---|---|---|
| 1 | 你的 CSDN 用户名 / 主页 URL？（`blog.csdn.net/<用户名>`） | 拼文章链接、判断自己文章、拉粉丝列表 | 必填 |
| 2 | 你的文章方向是什么？具体技术栈 + 受众（如「Java 后端 + Spring Cloud + MySQL，面向 1-3 年面试」） | 决定选题、标签池、标题公式、专栏归属 | 必填 |
| 3 | 你有哪些专栏？每个专栏放什么方向？（没有就报「无」，skill 会指导新建） | 发文必须归对专栏，漏归属事后补不回来 | 必填 |
| 4 | 每周发几篇、什么时段？（默认每天 1 篇，20:00） | 排期 + 额度判断 | 1 篇/天，20:00 |
| 5 | 三连私信要回哪些文章链接？（给 2-4 个你自己的 CSDN 文章 URL，只放站内） | `dm-reply.mjs` 的回复内容 | 必填（若不开此功能可填「不开启」） |
| 6 | 本机路径：工作数据目录 / Chrome 路径 / 浏览器 profile 目录？ | 脚本落盘与 CDP 启动 | 必填 |

## 收口动作

把答案拼成 JSON，调用：

```bash
node scripts/onboard.mjs --profile '{
  "username":"...","nickname":"...","niche":"...","columns":[...],
  "tags":[...],"publish_time":"20:00","daily_quota":1,"dm_daily_limit":5,
  "links":["https://blog.csdn.net/.../article/details/..."],
  "data_dir":"D:/...","chrome_path":"D:/...","user_data_dir":"D:/..."
}'
```

看到末行 `RESULT=ONBOARD ok=1` 即完成。之后**不再重复问**。

## 校验

- `links` 必须是 `https://blog.csdn.net/` 开头，其他域名会被 onboard.mjs 自动过滤掉（防营销导流）。
- `columns` 里写的是**账号里真实存在的专栏名**，不是你想要的栏目名。不确定就先去 `mp.csdn.net/mp_blog/manage/column` 看一眼。
- `niche` 决定后续所有策略；写「什么都发」等于没配，skill 会提示细化。
