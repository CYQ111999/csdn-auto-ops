// learn.mjs —— 学习闭环：把文章热度数据转成策略权重，让 agent 越跑越懂读者
// 用法: node learn.mjs
// 输入: memory/history.jsonl（每篇：topic/title_pattern/tags/hour + metrics）
// 输出: memory/strategy.json（题材/标题/标签/时段权重 + 投券阈值）+ memory/lessons.jsonl
// 算法：相对账号基线的超额收藏率 lift → 指数加权更新 w = 0.7*w_old + 0.3*lift（归一化）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, result } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const cfg = loadConfig(SKILL);
const memDir = cfg.paths.memory_dir || path.join(SKILL, 'memory');
const historyPath = path.join(memDir, 'history.jsonl');
const strategyPath = path.join(memDir, 'strategy.json');
const lessonsPath = path.join(memDir, 'lessons.jsonl');
const ALPHA = 0.3;

function rows() {
  if (!fs.existsSync(historyPath)) return [];
  return fs.readFileSync(historyPath, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(r => r && r.metrics && r.metrics.views > 0);
}
function upd(map, key, lift) {
  const old = map[key] || { name: key, weight: 1, samples: 0 };
  old.weight = Math.max(0.05, (1 - ALPHA) * old.weight + ALPHA * lift);
  old.samples++;
  map[key] = old;
}
function normalize(map) {
  const vals = Object.values(map);
  const sum = vals.reduce((a, e) => a + e.weight, 0) || 1;
  vals.forEach(e => { e.weight = +(e.weight / sum * vals.length).toFixed(4); });
}

try {
  const data = rows();
  if (data.length < 3) { result(`RESULT=LEARN skipped=not_enough_samples n=${data.length}`); process.exit(0); }
  const favRates = data.map(r => (r.metrics.favs || 0) / r.metrics.views);
  const baseline = favRates.sort((a, b) => a - b)[Math.floor(favRates.length / 2)] || 0.01;
  const topics = {}, titles = {}, tags = {}, hours = {};
  for (const r of data) {
    const lift = Math.max(0.1, Math.min(5, ((r.metrics.favs || 0) / r.metrics.views) / Math.max(baseline, 0.001)));
    if (r.topic) upd(topics, r.topic, lift);
    if (r.title_pattern) upd(titles, r.title_pattern, lift);
    if (r.hour != null) upd(hours, String(r.hour), lift);
    for (const t of r.tags || []) upd(tags, t, lift);
  }
  [topics, titles, tags, hours].forEach(normalize);
  const bestHour = Object.entries(hours).sort((a, b) => b[1].weight - a[1].weight)[0]?.[0];
  const strategy = {
    updated_at: new Date().toISOString(), samples: data.length, baseline_fav_rate: +baseline.toFixed(4),
    topics: Object.values(topics), title_patterns: Object.values(titles),
    tags: Object.values(tags).sort((a, b) => b.weight - a.weight).slice(0, 20),
    best_hour: bestHour != null ? Number(bestHour) : (cfg.profile.publish_hour || 20),
    promo_min_score: +(baseline * 1.2).toFixed(4)
  };
  fs.mkdirSync(memDir, { recursive: true });
  fs.writeFileSync(strategyPath, JSON.stringify(strategy, null, 2));
  const lesson = { date: new Date().toISOString().slice(0, 10), samples: data.length, baseline: +baseline.toFixed(4), best_hour: strategy.best_hour, top_topic: strategy.topics[0]?.name, top_title: strategy.title_patterns[0]?.name };
  fs.appendFileSync(lessonsPath, JSON.stringify(lesson) + '\n');
  result(`RESULT=LEARN n=${data.length} baseline=${lesson.baseline} best_hour=${strategy.best_hour} top_topic=${lesson.top_topic}`);
} catch (e) { result('RESULT=LEARN FAIL=' + e.message); }
