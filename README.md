# AI Agent 设计入门 · 交互式学习站（非官方）

参考《深入理解 AI Agent：设计原理与工程实践》（李博杰）与《智能体 AI 权威指南》（yeasy）两本**开源书**，整理成的一门可以边读、边玩、边测的交互式入门课。

**在线访问**：<https://hajgawh.github.io/ai-agent-tutorial/>

- **10 章 · 39 个小节 · 117 道 QA · 13 种交互实验**
- 每个小节：精炼正文 → 交互实验 → 三点要点 → 本节来源 → 本节 QA（3 题）
- 所有知识点标注出处（书 A / 书 B + 章节 + 书页），引用块为原文短摘录（≤ 80 字）
- 零构建、零依赖、无外部网络请求；学习进度只保存在本机浏览器 `localStorage`

## 版权与许可（重要）

本站是**独立、非官方、非营利**的个人学习整理项目，与两位作者及原书出版方无关联，未获其背书。

| 代号 | 原书 | 作者 | 许可 | 版权 |
| --- | --- | --- | --- | --- |
| **A** | 《深入理解 AI Agent：设计原理与工程实践》 | 李博杰（Bojie Li） | [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) | © 2025 Bojie Li |
| **B** | 《智能体 AI 权威指南》 | yeasy | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | © yeasy |

两本书均允许转载与改编，但须满足各自许可条件：

- **书 A（Apache-2.0）**：允许复制、改编与再分发（含商业用途）；本站保留其版权与许可声明、附上完整许可文本，并在 [ATTRIBUTION.md](ATTRIBUTION.md) 说明修改。
- **书 B（CC BY-NC-SA 4.0）**：允许分享与演绎，但须**署名、非商业性使用、相同方式共享**；本站免费公开、无广告、无付费内容，相关改编内容以 **CC BY-NC-SA 4.0** 相同许可共享。
- 本站原创的课程组织、交互实验、自测题与代码同样以 **CC BY-NC-SA 4.0** 共享。

- 原书完整许可文本：[`LICENSES/Apache-2.0.txt`](LICENSES/Apache-2.0.txt)、[`LICENSES/CC-BY-NC-SA-4.0.txt`](LICENSES/CC-BY-NC-SA-4.0.txt)
- 来源、修改说明与逐项署名：[`ATTRIBUTION.md`](ATTRIBUTION.md)
- 站内「来源与说明」页（`#/sources`）也列出版本、页码规则、各章取材与版权许可声明

如权利人认为某处引用不妥，请通过 GitHub Issues 联系，我们会尽快修改或删除。

## 本地运行

纯静态站点，任意静态服务器都可以：

```bash
# 在仓库根目录
python3 -m http.server 4330
# 打开 http://127.0.0.1:4330/
```

或 `npx serve .`。请通过本地 HTTP 服务访问，不要直接双击 `index.html`。

## 目录结构

```text
.
├── index.html            # 页面入口（hash 路由）
├── styles.css            # 样式（浅色 / 深色主题、响应式）
├── app.js                # 路由、渲染、QA、搜索、进度存储
├── widgets.js            # 13 种交互实验组件
├── data/
│   ├── course.js         # 课程元数据、分组、两本参考书信息
│   ├── ch01.js … ch10.js # 各章内容（正文 block / widget / 来源 / QA）
│   ├── glossary.js       # 术语表（53 个术语）
│   └── resources.js      # 延伸阅读与链接
├── LICENSES/             # Apache-2.0 与 CC BY-NC-SA 4.0 许可全文
├── ATTRIBUTION.md        # 来源、修改说明与版权声明
└── README.md
```

## 页面与路由

| 路由 | 内容 |
| --- | --- |
| `#/` | 首页：课程介绍、学习方式、课程地图、参考书 |
| `#/learn/:chapterId` | 章阅读页（`#/learn/ch02/ch02-s3` 可直达某节） |
| `#/review` | 自测与错题（错题重练 + 随机自测） |
| `#/glossary` | 术语表（支持 `#/glossary/:term` 定位） |
| `#/progress` | 学习档案（进度、笔记、导出/重置） |
| `#/sources` | 来源与说明（版本、页码换算、引用读法、各章取材、版权与许可声明） |

## 技术说明

- 纯原生 HTML / CSS / ES2017+ JavaScript，无框架、无构建、无 npm 依赖；图标全部内联 SVG；字体使用系统中文字体。
- 响应式：≥1280px 三栏（侧栏 + 正文 + 章内目录）；<1000px 抽屉式侧栏；390px 手机宽度无横向滚动。
- 支持浅色 / 深色主题、键盘搜索（`/` 或 `⌘K`）、跳转链接、`aria` 标注与 `prefers-reduced-motion`。
- 数据与状态：`window.AI_AGENT_COURSE`（内容数据）、`window.AI_AGENT_WIDGETS.render(widget, ctx)`（交互组件）、`localStorage["ai-agent-course-v1"]`（学习状态）。
