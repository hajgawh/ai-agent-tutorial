/* 延伸资源 · 原书、配套代码与阅读清单（论文条目据 B 书 §12.2 整理） */
(function () {
  var C = (window.AI_AGENT_COURSE = window.AI_AGENT_COURSE || {});
  C.resources = [
    {
      group: "两本原书与在线阅读",
      desc: "课程的全部知识点与引用页码都来自这两本书；引用页码为书页（印刷页码）。",
      items: [
        {
          title: "《深入理解 AI Agent：设计原理与工程实践》· GitHub 仓库",
          url: "https://github.com/bojieli/ai-agent-book",
          desc: "李博杰著。全书正文、编译版 PDF/EPUB、按章配套代码与实验。本课程参考 A 版 v3.0 教学修订版（v3.1 发行，2026-11-22）。",
          tag: "书 A"
        },
        {
          title: "《深入理解 AI Agent》· 在线阅读",
          url: "https://bojieli.github.io/ai-agent-book/astro/",
          desc: "支持多语言切换、章节折叠、高亮与笔记；每次推送自动更新。",
          tag: "书 A"
        },
        {
          title: "《智能体 AI 权威指南》· GitHub 仓库",
          url: "https://github.com/yeasy/agentic_ai_guide",
          desc: "yeasy 著。体例覆盖单体智能、群体智能、工程实践、安全与附录。本课程参考 v1.5.4（2026-12-15）。",
          tag: "书 B"
        },
        {
          title: "《智能体 AI 权威指南》· 在线阅读（baohua.ai）",
          url: "https://baohua.ai/books/agentic_ai_guide/",
          desc: "官方在线阅读站，另有 English edition 与 GitBook 阅读入口。",
          tag: "书 B"
        },
        {
          title: "《智能体 AI 权威指南》· GitBook",
          url: "https://yeasy.gitbook.io/agentic_ai_guide",
          desc: "B 书 README 提供的 GitBook 阅读入口。",
          tag: "书 B"
        }
      ]
    },
    {
      group: "配套代码与动手材料",
      desc: "读完第 10 章想自己跑一遍时，从原书仓库开始。",
      items: [
        {
          title: "A 书配套实验（按章组织）",
          url: "https://github.com/bojieli/ai-agent-book",
          desc: "README 说明实验代码按章组织在 chapter1/、chapter2/ 等目录，包含章节实验与运行记录；先读对应章节再动手。",
          tag: "实验"
        },
        {
          title: "B 书离线冒烟测试",
          url: "https://github.com/yeasy/agentic_ai_guide/blob/main/tests/test_offline_smoke.py",
          desc: "仓库内的工具循环用例：一次加法调用如何记录结果、缺少结束动作时如何报错。",
          tag: "实验"
        },
        {
          title: "A 书 3.0 版变更清单",
          url: "https://github.com/bojieli/ai-agent-book/blob/main/docs/CHANGELOG-v3.0.md",
          desc: "想了解 v3.0 相对旧版改了什么、该重读哪些小节时看这份清单。",
          tag: "文档"
        }
      ]
    },
    {
      group: "必读论文（B 书 §12.2.1）",
      desc: "B 书建议优先阅读的几项奠基工作，覆盖逐步推理、推理与行动结合、工具学习、反思与生成式智能体。",
      items: [
        {
          title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models (2022)",
          url: "https://arxiv.org/abs/2201.11903",
          desc: "思维链提示：让模型在给出答案前展示中间推理步骤。",
          tag: "推理"
        },
        {
          title: "ReAct: Synergizing Reasoning and Acting in Language Models (2022)",
          url: "https://arxiv.org/abs/2210.03629",
          desc: "把推理与行动交替组织，是现代 Agent 循环的直接思想来源。",
          tag: "Agent"
        },
        {
          title: "Toolformer: Language Models Can Teach Themselves to Use Tools (2023)",
          url: "https://arxiv.org/abs/2302.04761",
          desc: "让模型自学调用外部工具，理解「工具使用」作为能力的方向。",
          tag: "工具"
        },
        {
          title: "Reflexion: Language Agents with Verbal Reinforcement Learning (2023)",
          url: "https://arxiv.org/abs/2303.11366",
          desc: "用语言化的反思从失败中学习并改进后续尝试。",
          tag: "反思"
        },
        {
          title: "Generative Agents: Interactive Simulacra of Human Behavior (2023)",
          url: "https://arxiv.org/abs/2304.03442",
          desc: "斯坦福「AI 小镇」：记忆驱动行为的生成式智能体社会模拟。",
          tag: "社会模拟"
        }
      ]
    },
    {
      group: "推理技术与多智能体（B 书 §12.2.2–§12.2.3）",
      desc: "想进一步了解规划、搜索式推理、推理模型与多 Agent 框架时可读。",
      items: [
        {
          title: "Tree of Thoughts: Deliberate Problem Solving with Large Language Models (2023)",
          url: "https://arxiv.org/abs/2305.10601",
          desc: "把推理过程组织成树结构，进行多路径探索与回溯。",
          tag: "推理"
        },
        {
          title: "Self-Consistency Improves Chain of Thought Reasoning in Language Models (2022)",
          url: "https://arxiv.org/abs/2203.11171",
          desc: "多样采样 + 一致性投票，改善思维链推理的可靠性。",
          tag: "推理"
        },
        {
          title: "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning (2025)",
          url: "https://arxiv.org/abs/2501.12948",
          desc: "通过强化学习激励推理能力的开源推理模型工作。",
          tag: "推理模型"
        },
        {
          title: "AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation (2023)",
          url: "https://arxiv.org/abs/2308.08155",
          desc: "以多智能体对话的方式组织应用。",
          tag: "多智能体"
        },
        {
          title: "MetaGPT: Meta Programming for A Multi-Agent Collaborative Framework (2023)",
          url: "https://arxiv.org/abs/2308.00352",
          desc: "面向软件开发的多智能体协作框架。",
          tag: "多智能体"
        },
        {
          title: "CAMEL: Communicative Agents for \"Mind\" Exploration of Large Language Model Society (2023)",
          url: "https://arxiv.org/abs/2303.17760",
          desc: "通过角色扮演与对话探索智能体之间的协作。",
          tag: "多智能体"
        }
      ]
    },
    {
      group: "检索、评估与安全（B 书 §12.2.4–§12.2.6）",
      desc: "对应本课程第 3、7、8 章，适合做技术选型或上线评审前补课。",
      items: [
        {
          title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks (2020)",
          url: "https://arxiv.org/abs/2005.11401",
          desc: "RAG 的经典论文：把检索器与生成器结合。",
          tag: "检索"
        },
        {
          title: "Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection (2023)",
          url: "https://arxiv.org/abs/2310.11511",
          desc: "让模型自学何时检索、并批判性检查检索结果与自身输出。",
          tag: "检索"
        },
        {
          title: "SWE-bench: Can Language Models Resolve Real-World GitHub Issues? (2023)",
          url: "https://arxiv.org/abs/2310.06770",
          desc: "用真实软件仓库中的 Issue 衡量代码修复能力，是 Coding Agent 常用基准。",
          tag: "评估"
        },
        {
          title: "AgentBench: Evaluating LLMs as Agents (2023)",
          url: "https://arxiv.org/abs/2308.03688",
          desc: "从多类交互环境综合评估模型作为 Agent 的表现。",
          tag: "评估"
        },
        {
          title: "Constitutional AI: Harmlessness from AI Feedback (2022)",
          url: "https://arxiv.org/abs/2212.08073",
          desc: "用原则约束与 AI 反馈训练无害性，是价值对齐方向的重要工作。",
          tag: "安全"
        },
        {
          title: "OWASP Top 10 for LLM Applications",
          url: "https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/",
          desc: "B 书 §11 引用的 LLM 应用风险清单入口（B 书正文已按 2026 版更新）。",
          tag: "安全"
        }
      ]
    },
    {
      group: "协议与标准",
      desc: "工具接入与跨 Agent 协作的公开规范。",
      items: [
        {
          title: "Model Context Protocol（MCP）官方文档",
          url: "https://modelcontextprotocol.io",
          desc: "对应第 4 章 §4.3：工具发现与调用的统一接入方式。",
          tag: "协议"
        }
      ]
    }
  ];
})();
