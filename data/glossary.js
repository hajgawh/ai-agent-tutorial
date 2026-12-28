/* 术语表 · 来自两本书的术语与概念（主要依据 B 书 §12.1 与 A 书正文） */
(function () {
  var C = (window.AI_AGENT_COURSE = window.AI_AGENT_COURSE || {});
  C.glossary = [
    {
      term: "智能体",
      en: "Agent",
      def: "具有自主决策能力的 AI 系统：能够感知环境、制定计划并执行行动以达成目标。A 书用「LLM + 上下文 + 工具」概括其功能组成，用「Model + Harness」描述生产实现。",
      source: "B §12.1 p.363；A 第1章 §1.1 p.6",
      chapter: "ch01"
    },
    {
      term: "智能体 AI",
      en: "Agentic AI",
      def: "从「能对话的 AI」走向「能行动的 AI」的范式：不再只做一次输入输出，而是围绕目标规划步骤、调用工具，并根据结果调整下一步。",
      source: "B 前言 p.5；B §1.1 p.7",
      chapter: "ch01"
    },
    {
      term: "Harness",
      en: "Agent Harness",
      def: "包裹在模型外围的运行支撑系统，负责上下文管理、工具接口、约束、验证与纠正，把 Model 的能力组织成可持续运行的任务过程。",
      source: "A 第1章 §1.2 p.19；B §12.1 p.364",
      chapter: "ch01"
    },
    {
      term: "ReAct",
      en: "Reasoning + Acting",
      def: "把推理与行动交替进行的架构模式：模型先分析当前信息，选择行动，再根据工具返回的观测调整计划，形成「思考 → 行动 → 观察」的循环。",
      source: "A 第1章 §1.1.5 p.13；B §12.1 p.365",
      chapter: "ch01"
    },
    {
      term: "轨迹",
      en: "Trajectory",
      def: "智能体完成任务过程中的完整执行路径，包含每一步的决策、行动与观测。它既是上下文里的消息历史，也是评估与失败归因的重要材料。",
      source: "A 第1章 §1.1.5 p.14；B §12.1 p.366",
      chapter: "ch01"
    },
    {
      term: "上下文窗口",
      en: "Context Window",
      def: "模型单次请求能处理的最大 Token 数量。Agent 的每轮上下文 = 相对稳定的前缀 + 累积的消息历史，窗口有限且注意力会随无关信息稀释。",
      source: "B §12.1 p.364；A §1.1.4 p.12",
      chapter: "ch02"
    },
    {
      term: "上下文工程",
      en: "Context Engineering",
      def: "组织模型当前能看到的全部信息（系统指令、工具定义、历史、记忆、状态栏、检索结果）的工程方法；比提示词工程范围更广，目标是让模型在有限窗口里看到「这一步真正需要的东西」。",
      source: "B §12.1 p.364；A 第2章 p.31；B §3.6 p.74",
      chapter: "ch02"
    },
    {
      term: "KV Cache",
      en: "Key-Value Cache",
      def: "Transformer 推理时缓存已计算的 Key-Value 对，避免重复计算前缀 Token。它是提示词缓存（Prompt Caching）的底层机制。",
      source: "B §12.1 p.365；A §2.3.2 p.48",
      chapter: "ch02"
    },
    {
      term: "提示词缓存",
      en: "Prompt Caching",
      def: "服务商按相同前缀复用已计算内容的计费与加速机制。前缀越稳定、改动越靠后，命中越多；改动越靠前，后续缓存失效范围越大。",
      source: "A §2.3.3 p.50",
      chapter: "ch02"
    },
    {
      term: "Agent Skills",
      en: "Skills",
      def: "封装领域知识的可复用知识包。元数据常驻上下文，正文按需加载——先给目录或摘要，再在需要时展开细节，即渐进式披露。",
      source: "A §2.5 p.56–59；B §12.1 p.365",
      chapter: "ch04"
    },
    {
      term: "渐进式披露",
      en: "Progressive Disclosure",
      def: "先提供可检索的目录或摘要，再按需加载细节的做法。用于 Skills、分层检索、主动工具发现与 Agent 发现，既控制上下文开销，也帮模型先缩小选择范围。",
      source: "A 第1章 §1.3 p.29",
      chapter: "ch04"
    },
    {
      term: "用户记忆",
      en: "User Memory",
      def: "跨会话保存并取用的用户信息与偏好。设计时要回答三件事：该记什么、何时更新、取回后是否仍然适用；还要处理敏感信息脱敏与隐私。",
      source: "A 第3章 §3.1 p.71–80；B §3.1 p.51–54",
      chapter: "ch03"
    },
    {
      term: "检索增强生成",
      en: "RAG",
      def: "通过检索外部知识来增强生成质量：按问题从知识库中取回相关片段，连同出处放进上下文，再让模型依据材料回答。",
      source: "B §12.1 p.365；A §3.2 p.80–88",
      chapter: "ch03"
    },
    {
      term: "嵌入向量",
      en: "Embedding",
      def: "将文本转换为高维向量表示，用于语义相似度计算。稠密向量检索擅长语义相近，稀疏检索（如 BM25）擅长关键词字面匹配。",
      source: "B §12.1 p.364；A §3.2.2 p.82–85",
      chapter: "ch03"
    },
    {
      term: "混合检索",
      en: "Hybrid Retrieval",
      def: "把关键词检索与向量检索两路结果合并再重排：例如用 RRF（Reciprocal Rank Fusion）融合排名，或再交给重排模型，避免单路盲目。",
      source: "A §3.2.4 p.86–88",
      chapter: "ch03"
    },
    {
      term: "Agentic RAG",
      en: "Agentic RAG",
      def: "由 Agent 控制检索过程：不再一次检索定生死，而是根据结果决定是否改写查询、继续检索或换数据源，并核对证据是否足够。",
      source: "A §3.3.4 p.93–95；B §3.4 p.66–69",
      chapter: "ch03"
    },
    {
      term: "图记忆",
      en: "Graph Memory",
      def: "用节点与边组织记忆和知识（如实体—关系图），把分散的事实关联起来，支持多跳检索与冲突检查；通常与向量检索互补。",
      source: "B §3.5 p.69–74；A §3.3.1 p.89",
      chapter: "ch03"
    },
    {
      term: "工具调用",
      en: "Tool Calling / Function Calling",
      def: "模型以约定格式提出操作请求的能力：用工具名称与结构化参数表达请求，由 Harness 校验、调度执行，再把结果回传到上下文。",
      source: "A §1.1.2 p.9；B §12.1 p.364",
      chapter: "ch04"
    },
    {
      term: "Agent—计算机接口",
      en: "ACI",
      def: "Agent-Computer Interface：从 Agent 的使用方式设计工具——名称直观、参数配有例子、返回值便于决策，容易误用处加上可执行约束（防呆）。",
      source: "A §1.2.2 p.22；A §4.2 p.102",
      chapter: "ch04"
    },
    {
      term: "模型上下文协议",
      en: "MCP",
      def: "Model Context Protocol：为模型与工具交互提供统一接入方式的开放协议，减少不同系统之间的适配工作，让工具发现与调用有共同标准。",
      source: "B §12.1 p.365；A §4.3 p.105–107；B §4.3 p.98–101",
      chapter: "ch04"
    },
    {
      term: "主动工具发现",
      en: "Active Tool Discovery",
      def: "工具很多时不把全部 schema 塞进上下文：按层次组织工具，保留简要目录，让模型按需查阅、分页加载或通过搜索发现工具。",
      source: "A §4.4 p.107–111；B §4.4 p.101–106",
      chapter: "ch04"
    },
    {
      term: "Coding Agent",
      en: "Coding Agent",
      def: "以代码为工作媒介的 Agent：搜索、读取、编辑文件，运行命令与测试，再根据输出调整。A 书认为 Coding 是 Agent 的基础能力，也是通用 Agent 的内核。",
      source: "A 第5章 §5.1 p.121–135",
      chapter: "ch05"
    },
    {
      term: "Computer Use",
      en: "Computer Use",
      def: "AI 直接控制鼠标、键盘操作桌面或手机界面的能力。动作空间包括点击、输入、滚动、截图；关键是视觉定位（Grounding）与执行后的验证。",
      source: "B §12.1 p.364；A §6.4 p.172–178；B §4.5 p.106–115",
      chapter: "ch05"
    },
    {
      term: "事件驱动",
      en: "Event-driven",
      def: "把外部事件（新邮件、定时到达、Webhook 回调）接入运行过程：事件适配器把输入转为可处理的观测，调度机制负责启动或恢复执行。",
      source: "A §6.2 p.154–163",
      chapter: "ch05"
    },
    {
      term: "编排器",
      en: "Orchestrator",
      def: "负责协调多个智能体或工具调用顺序的控制组件；决定谁在何时做什么、结果怎样汇总。",
      source: "B §12.1 p.365；A §10.4.4 p.289",
      chapter: "ch06"
    },
    {
      term: "工作流",
      en: "Workflow",
      def: "通过预定义的代码路径组织模型与工具：开发者规定节点、连接和分支条件，节点内部可以使用 LLM。流程控制明确、便于限定权限，但例外多时分支维护成本高。",
      source: "A §1.2.4 p.23–24；B §1.5 p.19–20",
      chapter: "ch06"
    },
    {
      term: "自主 Agent",
      en: "Autonomous Agent",
      def: "根据任务进展和环境反馈选择下一步的 Agent，适合难以预先列全执行路径的问题；由 Harness 管理预算、验证与退出条件。",
      source: "A §1.2.4.2 p.24",
      chapter: "ch06"
    },
    {
      term: "多智能体",
      en: "Multi-Agent",
      def: "多个 AI 智能体协作完成任务的系统架构。可按「上下文是否共享」与「协作拓扑」分类；并不总是优于单 Agent，需要看任务是否可并行、是否值得分工。",
      source: "B §12.1 p.365；A 第10章 §10.1–10.2 p.278–281",
      chapter: "ch06"
    },
    {
      term: "智能体对智能体协议",
      en: "A2A",
      def: "Agent-to-Agent Protocol：一类用于智能体间通信和协作的协议标准；配合 Agent Card（智能体名片）发布身份与能力信息，支持跨组织的任务委托。",
      source: "B §12.1 p.363；A §10.4.6 p.299–300；B §6.5 p.164–171",
      chapter: "ch06"
    },
    {
      term: "人机协作",
      en: "Human-in-the-Loop, HITL",
      def: "在智能体工作流的关键决策点引入人类审核与干预的设计模式，用于高风险操作、不确定性较高的决策或合规要求；触发条件应写进执行规则。",
      source: "B §12.1 p.364；A §1.2.5.2 p.27",
      chapter: "ch08"
    },
    {
      term: "护栏",
      en: "Guardrails",
      def: "对智能体输入输出施加约束的安全机制，用于控制敏感信息暴露、越权操作和不符合产品要求的输出；A 书按生效位置分为上下文层、执行层与数据层。",
      source: "B §12.1 p.364；A §1.2.5 p.26–28",
      chapter: "ch08"
    },
    {
      term: "提示词注入",
      en: "Prompt Injection",
      def: "把输入数据当作指令来操纵模型：既可能来自用户输入，也可能通过网页、文档、邮件或工具结果间接进入上下文。防御不能只靠提示词，要靠来源标注与独立执行边界。",
      source: "A §2.4.7 p.55；B §11.1 p.336–348",
      chapter: "ch08"
    },
    {
      term: "工具返回注入",
      en: "Tool Return Injection",
      def: "一种间接提示词注入：攻击者在工具返回结果中隐蔽嵌入恶意指令，诱导智能体执行非预期操作；防御需在指令层级与执行边界上同时加强。",
      source: "B §12.1 p.366",
      chapter: "ch08"
    },
    {
      term: "记忆投毒",
      en: "Memory Poisoning",
      def: "间接提示词注入的变种：攻击者试图污染智能体的长期记忆（例如向量检索知识库），让错误内容在后续会话中持续生效。",
      source: "B §12.1 p.365",
      chapter: "ch08"
    },
    {
      term: "指令层级",
      en: "Instruction Hierarchy",
      def: "定义智能体在冲突指令间如何选择优先级的机制，通常遵循 system ≻ developer ≻ user ≻ tool 的信任顺序，减少低可信来源命令覆盖高优先级规则。",
      source: "B §12.1 p.365",
      chapter: "ch08"
    },
    {
      term: "沙箱",
      en: "Sandbox",
      def: "隔离执行环境，限制代码与命令对系统造成危害：网络访问默认关闭、文件访问限于授权目录，并为执行时间、CPU、内存和输出大小设置上限。",
      source: "B §12.1 p.365；A §1.1.2 p.10",
      chapter: "ch05"
    },
    {
      term: "最小权限",
      en: "Least Privilege",
      def: "只按完成任务所需的最小范围开放能力：涉及敏感资源或外部副作用的能力默认关闭，获得明确授权后再开放，并在执行前检查参数与授权范围。",
      source: "A §1.2 p.19",
      chapter: "ch08"
    },
    {
      term: "评估环境",
      en: "Evaluation Environment",
      def: "让 Agent 在可复现条件下接受任务测试的环境，由五个要素组成：任务、初始状态、工具或用户模拟、评分器与运行预算；分为人机交互型与工具调用型。",
      source: "A §7.3 p.190–192；B §7.2 p.177–187",
      chapter: "ch07"
    },
    {
      term: "pass@k",
      en: "Pass@k",
      def: "多次尝试中至少一次成功的概率：1 − (1 − p)^k。它衡量「用尝试次数换机会」，适合技术能力展示。",
      source: "A §7.2.1 p.189",
      chapter: "ch07"
    },
    {
      term: "pass^k",
      en: "Pass^k",
      def: "连续 k 次尝试都成功的概率：p^k。它更接近业务对可靠性的要求——用户不希望同一个问题每次结果不一样。",
      source: "A §7.2.2 p.189",
      chapter: "ch07"
    },
    {
      term: "大模型作为评审",
      en: "LLM-as-a-Judge",
      def: "利用大语言模型对其他模型或智能体的输出进行评估、打分或合规判断的范式；关键是先定清晰的评分规则与检查项，并校准评审者的偏差。",
      source: "B §12.1 p.365；A §7.5.1 p.195–200",
      chapter: "ch07"
    },
    {
      term: "失败归因",
      en: "Failure Attribution",
      def: "沿着任务执行轨迹定位「第一个出错」的步骤，而不是只看最终结果；找到首个错误才能决定是改提示、改工具还是改校验。",
      source: "A §7.5.2 p.200–203；B §7.3 p.187–193",
      chapter: "ch07"
    },
    {
      term: "边界集与保留集",
      en: "Boundary Set + Retention Set",
      def: "评估修改的两个方向：边界集收录希望这次修好的问题，保留集收录旧版已经做对的任务。只测前者容易过拟合，只测后者可能接受无效改动。",
      source: "A §1.3 p.29",
      chapter: "ch07"
    },
    {
      term: "RLHF",
      en: "Reinforcement Learning from Human Feedback",
      def: "基于人类反馈的强化学习：用偏好数据优化模型行为。后训练还包括监督微调（SFT）与面向工具调用、推理的强化学习，用来把经验内化到模型参数。",
      source: "B §12.1 p.365；A 第8章 p.220–260；B §7.1 p.173–177",
      chapter: "ch07"
    },
    {
      term: "持续学习",
      en: "Continuous Learning",
      def: "把运行经验转化为下一版能力：既可以在上下文中适应、更新外部产物（知识文档、Skills、程序），也可以通过后训练更新参数，并经过评估、灰度与回滚。",
      source: "A 第9章 p.261–277；B §7.4 p.193–196",
      chapter: "ch07"
    },
    {
      term: "AgentOps",
      en: "AgentOps",
      def: "把 Agent 从实验推进到生产的一整套运营实践：可观测性、评估与回归、成本与延迟优化、故障韧性、治理与上线检查。",
      source: "B 第9章 p.231–289",
      chapter: "ch09"
    },
    {
      term: "追踪",
      en: "Trace / Tracing",
      def: "记录智能体从接收任务到产出结果全过程中每个步骤的技术，包括推理轨迹、工具调用、中间状态等，用于调试、优化与审计。",
      source: "B §12.1 p.366；B §9.3 p.245–250",
      chapter: "ch09"
    },
    {
      term: "预算熔断",
      en: "Budget Circuit Breaker",
      def: "基于 Token 累积消耗或执行时间设置的硬阈值机制，超额时立即阻断执行，防止失控的循环消耗大量资源。",
      source: "B §12.1 p.364；A §1.2 p.20",
      chapter: "ch09"
    },
    {
      term: "模型路由",
      en: "Model Router",
      def: "根据任务复杂度或置信度评估，将请求动态分发到不同规格模型的策略组件，用于在成本与质量之间取得平衡。",
      source: "B §12.1 p.365",
      chapter: "ch09"
    },
    {
      term: "对齐",
      en: "Alignment",
      def: "确保 AI 系统的行为与人类意图和价值观一致的过程；在 Agent 场景还包括权限边界、可撤销性与责任归属。",
      source: "B §12.1 p.363；B §11.2 p.348–352",
      chapter: "ch08"
    },
    {
      term: "结构化输出",
      en: "Structured Output",
      def: "让模型按照指定数据格式（如 JSON Schema）生成内容的技术，提高输出的可解析性，减少格式修复与容错代码。",
      source: "B §12.1 p.366",
      chapter: "ch04"
    },
    {
      term: "只增不改",
      en: "Append-only",
      def: "用追加记录表达变化，为缓存、重放与审计保留历史。稳定的前缀有利于复用 KV Cache；需要压缩或更新状态时生成新版本并保存追溯记录。",
      source: "A §1.3 p.29",
      chapter: "ch02"
    },
    {
      term: "提议者—审核者",
      en: "Proposer–Reviewer",
      def: "把产出与评判交给两个独立角色的模式：一个起草修改，另一个拿着原文或证据核对。审核者使用独立上下文，减少产出方结论对判断的影响。",
      source: "A §1.3 p.28",
      chapter: "ch06"
    }
  ];
})();
