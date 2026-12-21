# 实测选择器与坑位表（2026-10 在真实页面钉死，CSDN 改版时先改这里）

## 文章页

| 元素 | 选择器 | 说明 |
|---|---|---|
| 未点赞按钮 | `#is-like-img-new` | 点击后变 active |
| 已点赞状态 | `#is-like-imgactive-new` | `offsetParent !== null` 才算可见 |
| 未收藏按钮 | `#blog_detail_zk_collection` | 自收藏可能无效 |
| 已收藏状态 | `#is-collection-imgactive` | 同上判可见 |
| 阅读/点赞/收藏 JSON-LD | `curl 文章页 \| grep "文章浏览阅读"` | 免浏览器的真值校验，限流时等 5-6s 重试 |

## 编辑器 / 发布弹窗

| 元素 | 选择器 | 坑 |
|---|---|---|
| 标题框 | `input.article-bar__title` | 默认 `display:none`，先点 `.article-bar__title-display` |
| 正文导入 | `#import-markdown-file-input` | **必须导入 Markdown**，禁 `keyboard inserttext`（会存成纯文本，排版报废） |
| 正文渲染容器 | `.preview` | 门禁：h2 数 = 正文 `##` 数、pre 数 = 代码块数 |
| 摘要 | `.modal__publish-article textarea.el-textarea__inner` | **在发布弹窗内**，编辑器页读不到 |
| 原创开关 | `label.lab-switch` 文本含「原创」 | |
| 标签按钮 | `button.tag__btn-tag` 文本精确等于「添加文章标签」 | 用 `===` 不用 includes，否则命中「新建分类专栏」。**只点一次** |
| 标签输入框 | `.form-tag-box input` | 填完回读 `.el-tag`（不是 `#tagList`，那是专栏区） |
| 封面上传 | `input.el-upload__input` 或 `input.cfw-file-input`（随版本变） | 弹「确认上传」是 `div.vicp-operate-btn`，不是 button |
| 发布按钮 | 弹窗内 `button.btn-b-red` | 编辑器另有 `button.btn-publish`，别选错 |
| 发文额度 | `.publish-quota-tip` | 读「还有 N 篇」的数字，N>0 可发；「已用完」才停 |

## 私信

| 项 | 值 |
|---|---|
| 会话页 | `https://im.csdn.net/chat/<用户名>` |
| 输入框 | `textarea#messageText` |
| 发送按钮 | `div.send button`（找不到按 Enter） |
| 会话列表接口 | `https://msg.csdn.net/v1/im/query/historySession3?page=1&pageSize=40`（同源 fetch，带 cookie） |
| 粉丝列表接口 | `https://mp-action.csdn.net/interact/wrapper/pc/fans/v1/api/getFansOffsetList?pageSize=500&username=<我>` |
| 发送成功判据 | 会话里出现本次正文标记（前 12 字），**不信乐观渲染** |

## 流量券

| 项 | 值 |
|---|---|
| 券页 | `https://mp.csdn.net/mp_blog/manage/traffic` |
| 可用券 | `p.btn` 文本「去使用」 |
| 推广弹窗 | `.el_mcm-dialog` → `div.traffic-dialog-item` → `p.success`「确定」 |
| 核验 | 重开券页，可用券数 -1 且「我的推广」新增记录 |

## 两条铁律

1. **千万不要按 Escape**——关掉整个发布弹窗，字段全白填。
2. 正文、评论、私信一律不放站外链接 / 联系方式。
