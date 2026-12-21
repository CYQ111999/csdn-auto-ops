# 学习闭环：怎么「逐渐学会经营」

## 输入

每篇文章发布后，`metrics.mjs` 抓真实数据追加到 `memory/history.jsonl`：

```json
{"id":"123","date":"2026-12-21","topic":"Go并发","title_pattern":"实战复盘：从踩坑到落地",
 "tags":["go","并发"],"hour":20,
 "metrics":{"views":3200,"likes":45,"favs":38},
 "captured_at":"..."}
```

## 算法

1. **基线**：近 N 篇收藏率 `favs/views` 的中位数（账号自己的水平，不用行业均值）。
2. **lift**：每篇的 `收藏率 / 基线`，截断到 `[0.1, 5]` 防异常值。
3. **指数加权**：对每个特征（题材 / 标题模式 / 标签 / 时段）`w = 0.7*w_old + 0.3*lift`，再归一化到均值 1。
4. **输出**：`strategy.json` 的 `topics / title_patterns / tags / best_hour / promo_min_score`。
5. **采样**：`brain.mjs` 按权重随机选题材与标题模式，避开近 10 篇用过的题材。

## 为什么用收藏率当主信号

CSDN 排序权重近似：收藏 > 评论 > 点赞 > 阅读。收藏率最能预测「内容对读者有用」，且比阅读数更难被标题党污染。阅读数只用于算比率和热度分。

## 保护机制

- 样本 < 3 篇：`learn.mjs` 跳过，不拿噪声当规律。
- 权重有下界 0.05：任何题材不会被彻底饿死，保留探索。
- lift 截断 `[0.1, 5]`：一篇爆款不会把策略带偏。
- 每次学习写一条 `lessons.jsonl`，可追溯策略怎么变的。

## 投券联动

`promote.mjs` 读 `strategy.promo_min_score`（= 基线收藏率 * 1.2），只投高于基线的近期新文。热度分：

```
score = 0.4 * min(views/1000, 5) + 0.4 * (favs/views)*10 + 0.2 * (likes/views)*5
```

临期券优先，投后核验券数 -1 且推广记录新增；推广期间不改文章。

## 怎么验证学习真的生效

跑几轮后看 `lessons.jsonl`：`top_topic` / `top_title` / `best_hour` 应随数据变化；`brain.mjs` 输出的 `topic` 分布应逐渐集中到高权重题材。若三轮后权重完全不变，说明样本数据没写进去 —— 检查 `metrics.mjs` 的 `RESULT=METRICS n=` 是否 > 0。
