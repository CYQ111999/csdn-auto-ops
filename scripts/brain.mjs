// brain.mjs —— 自主决策层：按学习到的策略权重生成今日写作 brief
// 用法: node brain.mjs [date]   (date=YYYY-MM-DD，默认今天)
// 输出: memory/brief-<date>.json + 末行 RESULT=BRIEF ...
// 决策依据：strategy.json 的题材/标题/标签权重（由 learn.mjs 持续更新），不是固定规则。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, result } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const cfg = loadConfig(SKILL);
const memDir = cfg.paths.memory_dir || path.join(SKILL, 'memory');
const strategyPath = path.join(memDir, 'strategy.json');
const historyPath = path.join(memDir, 'history.jsonl');

function weightedPick(entries, fallback) {
  const list = (entries || []).filter(e => (e.weight || 0) > 0);
  if (!list.length) return fallback;
  const total = list.reduce((a, e) => a + e.weight, 0);
  let r = Math.random() * total;
  for (const e of list) { r -= e.weight; if (r <= 0) return e; }
  return list.at(-1);
}
function readJsonl(p) {
  if (!fs.existsSync(p)) return [];
  return fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

try {
  const strategy = fs.existsSync(strategyPath) ? JSON.parse(fs.readFileSync(strategyPath, 'utf8')) : {};
  const history = readJsonl(historyPath);
  const topics = strategy.topics || [{ name: cfg.profile.niche, weight: 1 }];
  const titles = strategy.title_patterns || [{ name: '实战复盘：从踩坑到落地', weight: 1 }];
  const tags = (strategy.tags || []).sort((a, b) => b.weight - a.weight).slice(0, 5).map(t => t.name);
  const topic = weightedPick(topics, { name: cfg.profile.niche });
  const title = weightedPick(titles, { name: '实战复盘：从踩坑到落地' });
  const column = (cfg.profile.topic_columns || {})[topic.name] || cfg.profile.columns?.[0] || '';

  // 避重：近 10 篇用过的题材降权（同一题材不连发）
  const recent = history.slice(-10).map(h => h.topic);
  const fresh = topics.filter(t => !recent.includes(t.name));
  const picked = fresh.length ? weightedPick(fresh, topic) : topic;
  const finalColumn = (cfg.profile.topic_columns || {})[picked.name] || column;

  const brief = {
    date, topic: picked.name, title_pattern: title.name, column: finalColumn,
    tags: tags.length ? tags : (cfg.profile.tags || []).slice(0, 5),
    tone: cfg.profile.style || '', audience: cfg.profile.audience || '',
    draft_dir: cfg.paths.drafts_dir || path.join(cfg.paths.data_dir, 'drafts'),
    learning_samples: history.length, generated_at: new Date().toISOString()
  };
  fs.mkdirSync(memDir, { recursive: true });
  fs.writeFileSync(path.join(memDir, `brief-${date}.json`), JSON.stringify(brief, null, 2));
  result(`RESULT=BRIEF date=${date} topic=${picked.name} column=${finalColumn} tags=${brief.tags.length} samples=${history.length}`);
} catch (e) { result('RESULT=BRIEF FAIL=' + e.message); }
