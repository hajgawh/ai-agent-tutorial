/* AI Agent 设计入门 · 课程元数据（课程结构、两本参考书、分组） */
(function () {
  var C = (window.AI_AGENT_COURSE = window.AI_AGENT_COURSE || {});

  C.meta = {
    title: "AI Agent 设计入门",
    subtitle: "从 LLM + 上下文 + 工具，到能交付的智能体",
    description:
      "一门围绕《深入理解 AI Agent》与《智能体 AI 权威指南》组织的交互式入门课：10 章、39 个小节，每节配有可视化实验与 QA 自测，所有知识点都标注了出处页码。",
    version: "1.0",
    updated: "2026-12-23",
    storageKey: "ai-agent-course-v1",
    books: {
      A: {
        code: "A",
        short: "《深入理解 AI Agent》",
        title: "深入理解 AI Agent：设计原理与工程实践",
        author: "李博杰",
        edition: "v3.0 教学修订版（v3.1 发行）· 2026-11-22 · PDF 321 页",
        role: "主参考：设计原理与工程实践",
        url: "https://github.com/bojieli/ai-agent-book",
        online: "https://bojieli.github.io/ai-agent-book/astro/",
        pageRule: "书页（印刷页码）= PDF 页码 − 8",
        license: "Apache-2.0（© 2025 Bojie Li）"
      },
      B: {
        code: "B",
        short: "《智能体 AI 权威指南》",
        title: "智能体 AI 权威指南",
        author: "yeasy",
        edition: "v1.5.4 · 2026-12-15 · PDF 385 页",
        role: "互补参考：体系全景与工程落地",
        url: "https://github.com/yeasy/agentic_ai_guide",
        online: "https://baohua.ai/books/agentic_ai_guide/",
        pageRule: "书页（印刷页码）= PDF 页码",
        license: "CC BY-NC-SA 4.0（© yeasy）"
      }
    }
  };

  C.parts = [
    {
      id: "p1",
      tag: "PART 01",
      title: "基础：认识 Agent 的零件",
      desc: "先建立一张地图：Agent 由什么组成、每一轮决策看到什么、跨会话记住什么。"
    },
    {
      id: "p2",
      tag: "PART 02",
      title: "构建：让 Agent 跑起来",
      desc: "把零件装成系统：工具接口、运行循环、Harness，以及多个 Agent 之间的分工协作。"
    },
    {
      id: "p3",
      tag: "PART 03",
      title: "打磨：评估、安全与落地",
      desc: "从能跑到跑得稳：评估与进化、安全护栏、框架与 AgentOps，最后亲手搭一个最小 Agent。"
    }
  ];

  C.chapterOrder = ["ch01", "ch02", "ch03", "ch04", "ch05", "ch06", "ch07", "ch08", "ch09", "ch10"];
  C.chapters = C.chapters || {};
  C.glossary = C.glossary || [];
  C.resources = C.resources || [];
})();
