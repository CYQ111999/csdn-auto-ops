# 运行示例（SHOWCASE）

> 所有命令 stdout 只输出末行 `RESULT=`，便于 Agent 只读一行、节省 token。
> 下列为**接口示意**，真实结果依赖你的账号与页面版本；DOM 选择器需在真实账号首跑校准（见 `references/selectors.md`）。

## 0. 一次性配置

```
node scripts/onboard.mjs --profile '{...}'
RESULT=ONBOARD ok=1 user=yourname topics=3 columns=2 vault=sealed
```

之后不再问任何问题。

## 1. 每天自动跑一轮

```
node scripts/run-cycle.mjs prepare
RESULT=PREPARE auth=ok topic=Go并发 brief=.../briefs/2026-12-21.md

# 宿主 AI 按 brief 写文 → 保存为 Markdown

node scripts/run-cycle.mjs execute --draft <md路径>
RESULT=CYCLE publish=ok aid=12345 engage=ok metrics=5 promote=1 learn=ok
```

一行看完整个循环。失败阶段在 `RESULT=` 里带 `FAIL=` 字段，不影响其他阶段。

## 2. 学习闭环的真实效果（本地离线验证）

用 3 篇样本喂给 `learn.mjs`：

| 题材 | 样本 | 收藏率相对基线 | 学习后权重 |
|---|---|---|---|
| Go并发 | 2 篇 | 高于基线 | 1.16 |
| MySQL | 1 篇 | 低于基线 | 0.84 |

`best_hour=20`。样本 < 3 篇时自动跳过学习，避免噪声。下一轮 `brain.mjs` 按 1.16 / 0.84 加权采样选题。

## 3. 数据驱动投券

```
node scripts/promote.mjs
RESULT=PROMOTE considered=6 eligible=2 planned=1 reason=临期优先
```

只投热度分高于账号基线的近期新文，临期券优先。推广期间不改文章。

## 4. 凭据安全

```
node scripts/vault.mjs status
RESULT=VAULT sealed=true algo=AES-256-GCM bytes=...

node scripts/vault.mjs forget
RESULT=VAULT forgotten=true
```

密码不进配置、stdout、对话。密钥 0600，私钥数据全 gitignore。

## 5. 自学习策略结构（memory/strategy.json）

```json
{
  "topics": [{ "name": "Go并发", "weight": 1.16 }],
  "title_patterns": [{ "name": "实战复盘：从踩坑到落地", "weight": 1.12 }],
  "tags": [{ "name": "高并发", "weight": 1.08 }],
  "best_hour": 20,
  "promo_min_score": 0.6
}
```

策略文件运行时生成、gitignore，不随仓库分发。
