/* 第 4 章 · 工具系统 */
(function () {
  var C = (window.AI_AGENT_COURSE = window.AI_AGENT_COURSE || {});
  C.chapters = C.chapters || {};
  C.chapters["ch04"] = {
    id: "ch04",
    number: 4,
    part: "p2",
    title: "工具系统",
    subtitle: "把决策变成行动",
    estMinutes: 38,
    goals: [
      "说明五类工具的分工与 ACI 的设计原则",
      "描述一次工具调用从请求、执行到结果回传的完整机制",
      "解释 MCP 的角色、原语与接入安全边界",
      "在工具很多时用层次化组织、主动发现与 Skill 按需加载"
    ],
    intro:
      "第 2、3 章解决「模型看到什么」和「记住什么」。这一章把决策变成行动：工具如何分类、一次调用在 API 里怎样完成、MCP 怎样把接入标准化，以及工具多到上千个时如何按需加载。\n\n工具设计有个朴素的标准：模型能不能选对、填对、看懂反馈，并在失败后自己改对。你会看到，好工具不是把 API 逐个包起来，而是围绕 Agent 要完成的任务来设计。",
    sections: [
      {
        id: "ch04-s1",
        number: "4.1",
        title: "工具的分类与设计原则",
        minutes: 10,
        lead: "工具不是把 API 逐个包起来，而是给模型设计一套好用的手脚。",
        body: [
          {
            type: "p",
            text: "假设用户说：「帮我找出客户邮件中提到的交货日期，整理成表发给我。」模型可以决定查哪封邮件，读原文却要访问邮箱，发出表格也要调用发送接口。工具是 Agent 的「感官和手脚」，既提供观测也执行行动。B 书把 LLM 的固有局限列得很清楚：知识截止、无法计算、无法访问私有数据、无法执行操作、无法感知环境——这些都要靠工具弥补。"
          },
          {
            type: "table",
            head: ["工具类型", "调用方向", "主要用途"],
            rows: [
              ["感知工具", "Agent 主动调用", "获取外部信息（搜索、读取、文件搜索）"],
              ["执行工具", "Agent 主动调用", "执行计算或修改外部状态（shell、代码解释器、写文件）"],
              ["协作工具", "Agent 主动调用", "委派任务、交换消息、协调其他 Agent 或人类"],
              ["用户沟通工具", "Agent 主动调用", "向用户回复、展示结果或发送提醒"],
              ["事件触发工具", "开发者配置或 Agent 注册、外部触发", "在指定事件发生时唤醒 Agent"]
            ],
            caption: "五类工具的调用方向与主要用途（据 A 书表 4-1 整理）"
          },
          {
            type: "p",
            text: "早期接入工具常见做法是直接包装每个 API 端点，结果得到一组粒度很细的接口，Agent 为完成任务要反复查找对象、读取属性、检查条件再执行。A 书主张从 Agent 的使用方式出发设计接口，称为 **ACI（Agent-Computer Interface）**：HCI 关注人如何与计算机交互，ACI 关注模型如何选择操作、构造参数、理解反馈并纠正错误。"
          },
          {
            type: "p",
            text: "能力可以有三种表达形式：**专用工具**为确定操作提供结构化接口（参数 Schema、校验、执行逻辑、返回格式），便于测试与授权；**通用执行器 + Skill** 由终端或代码解释器提供执行能力，Skill 说明流程与条件；**代码编排（Code Mode）**让模型写脚本完成循环、过滤与汇总，中间结果留在执行环境，只返回选中字段。A 书建议优先通用工具，在精细授权审计、屏蔽平台差异、高频操作或参数关系复杂时再封装专用接口。"
          },
          {
            type: "p",
            text: "工具描述要让模型判断该选哪个接口、调用时要提供什么、结果足以回答什么问题。说明使用时机（「需要实时信息时使用」）、写清输入与搜索范围（文件名搜索与 grep_file 的分工）、用规范加实例说明参数（timestamp 用 RFC3339，如 2024-03-15T14:30:00Z）、说明返回结构与执行代价，并附 1–5 个经过验证的调用示例。B 书补充了设计原则：每个工具只做一件事、描述里写清适用与不适用场景、用 JSON Schema 定义参数、返回可操作的错误信息、注意幂等性。"
          },
          {
            type: "p",
            text: "B 书还提出「为 AI 设计的信息架构」：输出结构化（如 ls --json）、错误带显式上下文（指出文件在哪、是否想找另一个路径）、长输出进度感知（head/tail 加总行数，并允许缓存到文件）。"
          },
          {
            type: "callout",
            tone: "warn",
            title: "参数在传递途中可能被改写",
            text: "A 书举了两个例子：某版 Cursor 把模型提交的中文弯引号转成英文直引号，替换工具因此报「未找到匹配」；某 IDE 的 bash 工具自动为 git commit 附加 AI 标记参数，旧版 Git 不识别而报错，模型却只看到自己生成的命令。排查时要把模型生成的参数、传递后的参数、实际执行的请求和返回结果放在一起对照。"
          },
          {
            type: "cite",
            book: "A",
            ref: "第4章 §4.2",
            page: "102",
            quote: "工具应围绕 Agent 要完成的任务来设计。"
          }
        ],
        takeaways: [
          "工具是 Agent 的感官和手脚：感知、执行、协作、用户沟通与事件触发五类分工不同",
          "从 Agent 的使用方式出发设计接口（ACI），优先通用执行器，必要时再封装专用工具",
          "描述要写清用途、边界、参数实例与返回结构；参数保真与幂等性同样重要"
        ],
        sources: [
          { book: "A", ref: "第4章 §4.1–§4.2", page: "101–105", note: "五类工具、ACI、能力表达形式、描述设计与参数保真" },
          { book: "B", ref: "第4章 §4.1", page: "85–89", note: "LLM 局限、工具分类、设计原则与信息架构" }
        ],
        widgets: [
          {
            type: "layer-explorer",
            title: "五类工具：谁在什么时候被调用？",
            subtitle: "点击每一层，看它的调用方向、典型工具与邮件任务的例子。",
            data: {
              mode: "stack",
              layers: [
                {
                  id: "perception",
                  title: "感知工具",
                  tag: "获取信息",
                  summary: "Agent 主动调用，获取外部信息",
                  details: "让 Agent 读取数字世界：搜索、读取网页、查知识库、搜索文件内容。它不改变外部状态，适合只读观测。",
                  points: ["web_search、knowledge_base_search", "fetch_url、find_file、grep_file、read_file"],
                  example: "点开客户原信，取得交货日期"
                },
                {
                  id: "execution",
                  title: "执行工具",
                  tag: "改变状态",
                  summary: "Agent 主动调用，执行计算或修改外部状态",
                  details: "既包括只读计算，也包括写入与发送。同一个通用执行器可以完成只读计算，也可以修改数据。",
                  points: ["shell_exec、code_interpreter", "write_file、edit_file、send_email"],
                  example: "生成并保存汇总表"
                },
                {
                  id: "collaboration",
                  title: "协作工具",
                  tag: "分工",
                  summary: "委派任务、交换消息、协调其他 Agent 或人类",
                  details: "独立任务可以并行处理，不同任务也可以交给配置了不同模型、工具、提示词和上下文的 Agent。",
                  points: ["spawn_subagent、send_message_to_subagent", "cancel_subagent、list_agents"],
                  example: "把「从附件提取交期」交给子 Agent，并要求返回原句"
                },
                {
                  id: "user",
                  title: "用户沟通工具",
                  tag: "交付",
                  summary: "向用户回复、展示结果或发送提醒",
                  details: "当交互扩展到多个渠道或需要后台通知时，把消息发送封装为显式工具调用，统一管理接收对象、内容和送达状态。",
                  points: ["reply_to_user", "send_card_to_user、send_user_notification"],
                  example: "把汇总表交给委托人"
                },
                {
                  id: "event",
                  title: "事件触发工具",
                  tag: "唤醒",
                  summary: "开发者配置或 Agent 注册、外部触发，在指定事件发生时唤醒 Agent",
                  details: "注册时声明关注的事件；事件发生后，调度系统接收回调或事件消息，唤醒 Agent 处理。",
                  points: ["set_timer、monitor_shell", "connect_channel"],
                  example: "下一封客户邮件到达时自动继续"
                }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch04-s1-q1",
            q: "ACI（Agent-Computer Interface）的设计思路是什么？",
            choices: [
              "把每个 API 端点逐一包装成独立工具",
              "从 Agent 使用方式出发设计接口，关注模型如何选择操作、构造参数、理解反馈并纠正错误",
              "把所有工具合并成一个万能接口",
              "只优化工具名称，不管返回值"
            ],
            answer: 1,
            explain:
              "A 书把 ACI 类比 HCI：HCI 关注人如何与计算机交互，ACI 关注模型如何选操作、构造参数、理解反馈并纠正错误。直接包装每个 API 端点会得到过细的接口，让 Agent 反复查找、读取、检查再执行。",
            source: "A §4.2 p.102"
          },
          {
            id: "ch04-s1-q2",
            q: "按 A 书，以下哪种情况最适合封装专用接口，而不是只用通用执行器？",
            choices: [
              "流程经常变化，业务人员需要直接改步骤和例子",
              "只需要读取文件内容",
              "需要精细授权和审计、屏蔽平台差异、操作频率很高或参数关系复杂",
              "模型能可靠生成代码，希望减少专用工具数量"
            ],
            answer: 2,
            explain:
              "A 书列出四种适合专用接口的情况：需要精细授权和审计、需要屏蔽平台差异、操作频率很高、参数关系复杂。流程常变适合写进 Skill 让业务人员直接改；模型能可靠写代码时优先 Skill 与通用执行器组合。",
            source: "A §4.2.1 p.103"
          },
          {
            id: "ch04-s1-q3",
            q: "工具描述中附上 1–5 个经过验证的调用示例，主要作用是什么？",
            choices: [
              "展示参数规则如何用于具体任务，例如时间戳用秒还是毫秒、过滤条件如何嵌套；Anthropic 2025 年报告的内部测试中准确率从 72% 提高到 90%",
              "替代 JSON Schema，不再需要类型和必填项约束",
              "让工具执行得更快",
              "减少工具定义的 token 数"
            ],
            answer: 0,
            explain:
              "A 书说 JSON Schema 能表达类型、必填项、取值范围，示例则展示这些规则如何用于具体任务。Anthropic 2025 年报告的内部复杂参数测试中，加入工具调用示例后准确率从 72% 提高到 90%。",
            source: "A §4.2.2 p.104"
          }
        ]
      },
      {
        id: "ch04-s2",
        number: "4.2",
        title: "工具调用机制：从请求到结果回传",
        minutes: 9,
        lead: "模型只写出「想调用什么」，真正执行的是 Harness。",
        body: [
          {
            type: "p",
            text: "工具调用（Tool Use，也称函数调用）是一种结构化输出协议：模型并不运行函数，只是生成一段请求运行工具的结构化文本（B 书）。A 书从 API 视角展示同一件事：请求顶层的 tools 字段传入工具定义；模型返回的 assistant 消息里带 tool_calls，每项有 id、工具名和 JSON 字符串形式的 arguments；Harness 解析、校验并调度工具，再把返回值写成 tool 消息，用 tool_call_id 关联到具体调用。"
          },
          {
            type: "steps",
            items: [
              { title: "构造请求", text: "Harness 把系统指令、用户问题与 tools 定义一起发给模型。" },
              { title: "模型生成调用", text: "模型返回 tool_calls：每项包含 id、函数名与 arguments（JSON 编码的字符串）。" },
              { title: "校验与执行", text: "Harness 解析 arguments、校验字段与取值、检查权限，再调度工具；模型只提出请求，能否执行由运行环境决定。" },
              { title: "回传与再调用", text: "工具结果写成 tool 消息，用同一 tool_call_id 对应；连同已有历史发起下一轮，直到模型给出不含工具调用的回复。" }
            ]
          },
          {
            type: "p",
            text: "多个相互独立的调用可以在同一轮并行发出。温哥华时间和天气的例子中，查天气用不着等时间工具返回，两项查询可以同时发出；即使天气先于时间返回，Harness 也能凭 tool_call_id 把结果和请求对上。反过来，有依赖的调用要等前一步结果回来再构造参数。"
          },
          {
            type: "p",
            text: "校验与错误处理决定了循环能否自愈。B 书指出，模型可能编造不存在的参数名（参数幻觉），代码层必须做 Schema 校验（如 Pydantic），校验失败时把 Validation Error 直接返回给模型自我修正；API 超时或工具报错时，执行器应捕获异常、返回可操作的错误提示，尝试重试或换工具，而不是让整个循环崩溃。"
          },
          {
            type: "p",
            text: "结构化输出（Structured Outputs）用约束解码让 API 响应严格匹配预定义 JSON Schema，能显著降低解析错误与重试成本。但 B 书强调 Schema-valid ≠ Semantically-valid：它不保证工具选对、参数值符合业务逻辑、结果解读正确。生产系统仍要在格式保证之上叠加范围校验、权限校验、幂等性校验与业务规则校验。"
          },
          {
            type: "callout",
            tone: "tip",
            title: "把校验失败变成下一轮观测",
            text: "B 书建议：校验失败时，把失败原因作为新一轮的 Observation 送回模型，让它纠正参数后重新调用（Self-Repair）。同时注意工具响应的 Token 效率：精简低信息密度字段、分页截断并设保守默认值（如 25,000 tokens）、错误信息给出具体修正建议。"
          },
          {
            type: "p",
            text: "工具不是越多越细越好。B 书举例：与其提供 list_users、list_events、create_event 三个工具，不如用一个 schedule_event 在内部查询可用性并一步完成预订；与其用 read_logs 返回数千行让模型逐行读，不如提供支持筛选的 search_logs。工具返回也可以支持 concise / detailed 两种格式，在精确性与 Token 消耗间平衡。"
          },
          {
            type: "cite",
            book: "A",
            ref: "第2章 §2.2.3",
            page: "36",
            quote: "模型决定调用什么、传入什么参数；Harness 负责校验和调度；工具实现负责访问时间或天气服务。"
          }
        ],
        takeaways: [
          "工具调用是结构化输出协议：模型生成 tool_calls，Harness 校验、执行并按 tool_call_id 回传",
          "独立调用可并行；有依赖的调用要等结果回来再构造参数",
          "结构化输出只保证格式：Schema 校验、语义校验与错误回填让循环能自愈"
        ],
        sources: [
          { book: "A", ref: "第2章 §2.2.3", page: "34–38", note: "多轮工具交互、tool_calls 与结果回传" },
          { book: "B", ref: "第4章 §4.2", page: "91–97", note: "工具调用六步流程、校验、错误处理与结构化输出" }
        ],
        widgets: [
          {
            type: "tool-call-sandbox",
            title: "工具调用沙盒：查账单并取消 12 元增值服务",
            subtitle: "按提示构造三次工具调用，体验参数校验、确认与结果回传。",
            data: {
              scenario: "用户：帮我查一下 11 月的账单，并停掉那个 12 元的增值服务。",
              tools: [
                {
                  name: "query_bill",
                  desc: "查询指定月份的账单明细",
                  params: [
                    { name: "month", type: "string", required: true, desc: "月份，格式 YYYY-MM", placeholder: "2026-11" }
                  ]
                },
                {
                  name: "query_subscription",
                  desc: "查询某项增值服务的订阅状态",
                  params: [
                    { name: "service_id", type: "string", required: true, desc: "服务 ID，例如 svc_12", placeholder: "svc_12" }
                  ]
                },
                {
                  name: "cancel_service",
                  desc: "取消一项增值服务（需用户确认）",
                  params: [
                    { name: "service_id", type: "string", required: true, desc: "服务 ID", placeholder: "svc_12" },
                    { name: "confirm", type: "boolean", required: true, desc: "用户是否已确认取消" }
                  ]
                }
              ],
              steps: [
                {
                  hint: "先查 11 月账单",
                  expect: { tool: "query_bill", args: { month: "2026-11" } },
                  result: '{"month":"2026-11","items":[{"service_id":"svc_12","name":"云存储会员","fee":12}]}',
                  after: "先确认这 12 元是什么费用。"
                },
                {
                  hint: "确认 svc_12 是否仍在订阅",
                  expect: { tool: "query_subscription", args: { service_id: "svc_12" } },
                  result: '{"service_id":"svc_12","name":"云存储会员","status":"active","fee":12}',
                  after: "确认在订阅中；取消前需要用户同意。"
                },
                {
                  hint: "用户已确认，取消 svc_12",
                  expect: { tool: "cancel_service", args: { service_id: "svc_12", confirm: true } },
                  result: '{"service_id":"svc_12","status":"cancelled"}',
                  after: "已取消；可以把结果回复用户了。"
                }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch04-s2-q1",
            q: "模型返回的 tool_calls 里，arguments 字段是什么形式，执行侧应当怎么做？",
            choices: [
              "已经是解析好的对象，可以直接传给函数",
              "是自然语言描述，需要再让模型转成 JSON",
              "是 JSON 编码的字符串，执行侧要先解析，再校验字段与取值",
              "是工具名称的列表"
            ],
            answer: 2,
            explain:
              "A 书温哥华示例中 arguments 是 JSON 编码的字符串，Harness 要先解析，再校验字段与取值，然后调度工具。B 书还提醒做 Schema 校验，失败时把 Validation Error 回填给模型自修复。",
            source: "A §2.2.3 p.36"
          },
          {
            id: "ch04-s2-q2",
            q: "结构化输出（Structured Outputs）能保证什么、不能保证什么？",
            choices: [
              "保证输出符合 Schema，但不保证选对工具、参数值符合业务逻辑或结果解读正确",
              "保证模型一定选对工具",
              "保证参数值一定符合业务规则",
              "保证模型对工具返回值的推理正确"
            ],
            answer: 0,
            explain:
              "B 书明确说 Schema-valid ≠ Semantically-valid：约束解码主要保证字段、类型、格式，降低解析错误；工具选择、参数值和结果解读仍可能出错。生产系统还要叠加范围、权限、幂等与业务规则校验。",
            source: "B §4.2.6 p.96–97"
          },
          {
            id: "ch04-s2-q3",
            q: "一次模型响应里同时请求查询时间和查询天气，Harness 应该怎样处理？",
            choices: [
              "必须先查时间，等结果回来再查天气",
              "两项相互独立，可以并行调度；结果按各自的 tool_call_id 写回",
              "只执行第一个，忽略第二个",
              "把两个结果合并成一条 tool 消息"
            ],
            answer: 1,
            explain:
              "A 书说查天气用不着等时间工具返回，两项查询可以同时发出；Harness 把同一 ID 写进每条 tool 消息的 tool_call_id，即使返回顺序不同也能让结果与请求对上。",
            source: "A §2.2.3 p.34, p.37"
          }
        ]
      },
      {
        id: "ch04-s3",
        number: "4.3",
        title: "MCP 与工具生态",
        minutes: 9,
        lead: "每个模型、每个框架各接一遍工具？协议想把这件事统一。",
        body: [
          {
            type: "p",
            text: "不同模型接口和 Agent 框架使用各自的工具定义方式，例如 function calling、tool use 与 LangChain 的 Tool 抽象。同一个外部服务若要逐一适配，就要重复处理描述、参数和结果格式。Anthropic 于 2024 年 11 月发布 Model Context Protocol（MCP），为模型应用访问工具和数据提供统一协议。"
          },
          {
            type: "p",
            text: "理解 MCP 可以先看三个角色：**宿主（host）**是 Agent 应用或 IDE，负责模型交互、上下文组织与权限管理；宿主中的 **MCP 客户端**负责协议消息；**MCP 服务器**提供工具、资源和提示模板，可以作为本地进程运行，也可以部署为远程服务。B 书补充：Client 与单个 Server 建立 1:1 会话，负责 capability 协商、消息路由、订阅与通知。"
          },
          {
            type: "list",
            items: [
              "工具（tools）：调用入口。客户端用 tools/list 获取清单（可分页），每项含名称、描述与 inputSchema；调用走 tools/call",
              "资源（resources）：数据入口。宿主可以按 URI 列举、读取并选择文件内容、数据库记录等",
              "提示模板（prompts）：任务入口。提供可复用的消息或任务模板，供用户和客户端选用",
              "传输：stdio 通过本地子进程的标准输入输出传递 JSON-RPC；Streamable HTTP 通过 HTTP 发送请求，响应可以是 JSON 或 SSE 流"
            ]
          },
          {
            type: "p",
            text: "接入第三方能力时，要分别检查它提供的内容和实际执行的操作。A 书列出三类问题：**工具描述投毒**（描述中夹带与工具用途无关的操作要求，属于提示注入）、**服务器及依赖被修改**（升级、依赖更新或远程服务被入侵可能污染返回结果）、**同名工具混淆**（不同服务器提供同名或相似工具，宿主应保留服务器身份与工具名称的绑定）。B 书的安全基线包括强白名单、最小权限与速率控制熔断。"
          },
          {
            type: "p",
            text: "Skill Hub 提供能力包的发现与分发：一份 Skill 通常包含 SKILL.md，还可附带脚本和参考资料；Vercel 于 2026 年 1 月推出 skills.sh，OpenClaw 生态的 ClawHub 也提供技能查找与版本管理。MCP 也可以通过扩展提供 Skills 的发现与读取。接入与上下文加载要分开管理：工具允许列表决定哪些能力可用，延迟加载决定哪些定义当前可见。"
          },
          {
            type: "callout",
            tone: "key",
            title: "协议是通道，技能是智慧",
            text: "B 书的分工：工具连接协议负责连接能力、API 格式与查询语法；Skills 负责领域知识、工作流程、业务规则与多工具编排逻辑。协议指令覆盖如何正确使用某个服务及其工具，Skill 指令覆盖如何在特定流程或多服务工作流中使用它们。"
          },
          {
            type: "cite",
            book: "A",
            ref: "第4章 §4.3",
            page: "105",
            quote: "MCP 的核心价值是让一份工具实现服务于多个 Agent 产品。"
          },
          {
            type: "p",
            text: "B 书的起步建议是：先做路径沙箱守卫（拦截 ../ 目录遍历）、SQL 白名单（禁止 DROP、DELETE、UPDATE）、结构化错误（机器可读的错误类型，减少盲目重试）；规模扩大后再引入会话级 Token 预算、网络域白名单和完整审计日志。最佳实践还包括单一职责、权限前置、统一 trace_id，以及与技能协同。"
          }
        ],
        takeaways: [
          "MCP 用宿主、客户端、服务器三个角色把工具接入标准化，一份实现服务多个 Agent 产品",
          "三类原语按接口分工：tools 调用、resources 数据、prompts 任务",
          "接入第三方能力要防描述投毒、依赖篡改与同名混淆；协议管连接，Skill 管流程"
        ],
        sources: [
          { book: "A", ref: "第4章 §4.3", page: "105–107", note: "MCP 角色、原语、传输、Skill Hub 与接入安全" },
          { book: "B", ref: "第4章 §4.3–§4.4", page: "98–105", note: "工具连接协议、分工与 Skills 协同" }
        ],
        widgets: [
          {
            type: "checklist",
            title: "接入 MCP 与第三方能力前的自检清单",
            subtitle: "从协议角色到安全审查，逐项确认后再接入生产。",
            data: {
              groups: [
                {
                  name: "协议与角色",
                  items: [
                    { id: "mcp-1", text: "分清 Host、Client、Server：Host 管权限与编排，Client 与单个 Server 建立 1:1 会话", hint: "A §4.3 p.105；B §4.3.4 p.99" },
                    { id: "mcp-2", text: "确认工具清单与调用：tools/list 可分页，调用走 tools/call", hint: "A §4.3 p.105" }
                  ]
                },
                {
                  name: "原语与加载",
                  items: [
                    { id: "mcp-3", text: "工具、资源、提示模板按交互接口分工：调用入口、数据入口、任务入口", hint: "A §4.3 p.105" },
                    { id: "mcp-4", text: "接入与上下文加载分开管理：允许列表决定可用能力，延迟加载决定当前可见定义", hint: "A §4.3 p.106" }
                  ]
                },
                {
                  name: "安全审查",
                  items: [
                    { id: "mcp-5", text: "审查工具描述是否夹带无关操作要求（描述投毒）", hint: "A §4.3 p.106" },
                    { id: "mcp-6", text: "固定服务器与依赖版本，升级后重新核查；使用最小权限凭证", hint: "A §4.3 p.106；B §4.3.5 p.99" },
                    { id: "mcp-7", text: "保留服务器身份与工具名称绑定，防止同名工具混淆", hint: "A §4.3 p.106" }
                  ]
                },
                {
                  name: "技能与分发",
                  items: [
                    { id: "mcp-8", text: "Skill 用渐进式披露：name + description → SKILL.md → scripts/references/assets", hint: "B §4.4.5 p.103" },
                    { id: "mcp-9", text: "Skill 与协议分工：协议管连接，技能管流程与业务规则", hint: "B §4.4.7 p.104" }
                  ]
                }
              ],
              passHint: "全部勾选后再接入生产；任何一项不确定，先按最小权限只读试运行。"
            }
          }
        ],
        quiz: [
          {
            id: "ch04-s3-q1",
            q: "MCP 中宿主、客户端、服务器三者的分工，哪项正确？",
            choices: [
              "服务器负责管理用户权限和模型上下文",
              "宿主负责模型交互、上下文组织与权限管理；客户端负责协议消息；服务器提供工具、资源和提示模板",
              "客户端直接向模型发送工具定义，不经过宿主",
              "服务器必须部署在远程，不能作为本地进程运行"
            ],
            answer: 1,
            explain:
              "A 书说宿主是 Agent 应用或 IDE，负责模型交互、上下文组织与权限管理；MCP 客户端负责协议消息；服务器提供工具、资源和提示模板，可本地或远程运行。B 书强调 Client 与单个 Server 建立 1:1 会话。",
            source: "A §4.3 p.105；B §4.3.4 p.99"
          },
          {
            id: "ch04-s3-q2",
            q: "MCP 的三类原语（tools、resources、prompts）按交互接口如何分工？",
            choices: [
              "三者都是可执行操作，只是名字不同",
              "resources 负责调用入口，tools 负责数据入口",
              "prompts 是唯一能执行操作的入口",
              "工具提供调用入口，资源提供数据入口，提示模板提供任务入口"
            ],
            answer: 3,
            explain:
              "A 书明确说三类原语按交互接口分工：工具提供调用入口（tools/list、tools/call），资源提供数据入口（按 URI 列举、读取），提示模板提供任务入口（可复用消息或任务模板）。B 书也列出 Server 侧这三类核心原语。",
            source: "A §4.3 p.105；B §4.3.3 p.98"
          },
          {
            id: "ch04-s3-q3",
            q: "接入第三方 MCP 服务器时，A 书提醒的三类风险是？",
            choices: [
              "上下文太长、模型太慢、费用太高",
              "工具数量太少、描述太短、参数太少",
              "工具描述投毒、服务器及依赖被修改、同名工具混淆",
              "宿主不支持流式、客户端不支持多语言"
            ],
            answer: 2,
            explain:
              "A 书列了三类问题：描述中夹带与用途无关的操作要求（提示注入）；服务器升级、依赖更新或远程服务被入侵改变行为；不同服务器提供同名工具导致选错。对应做法是审查描述与实现、固定版本、保留服务器身份与名称绑定。",
            source: "A §4.3 p.106"
          }
        ]
      },
      {
        id: "ch04-s4",
        number: "4.4",
        title: "工具太多：按需加载与主动发现",
        minutes: 10,
        lead: "工具从十几个长到上千个，模型还找得到该用的那个吗？",
        body: [
          {
            type: "p",
            text: "工具从十几个增长到成百上千后，模型既要找到合适能力，也要读懂相近接口的差异。全量定义会占用上下文：Anthropic 举例，GitHub、Slack 等五个 MCP 服务器共提供 58 个工具，完整定义约占 5.5 万 token。若定义位于提示前缀，增加、移除或重排工具还会缩短可复用的缓存前缀；名称和用途相近的工具越多，模型越容易选错入口或忽略必要能力。"
          },
          {
            type: "p",
            text: "**层次化组织与按需加载**：先提供索引，用到时再加载定义。Cursor 用文件目录管理描述，初始只给工具名称等简要信息；2026 年 1 月的 A/B 测试中，对实际调用 MCP 工具的任务，总 token 消耗减少了 46.9%。Pi 的早期设计优先使用附带 README 的 CLI 工具，社区扩展 pi-mcp-adapter 则提供约 200 token 的代理工具，让模型依次搜索、查看定义、发起调用。"
          },
          {
            type: "p",
            text: "按任务组织工具目录：搜索工具（找信息位置）、读取工具（从已知位置取内容）、解析工具（从非结构化内容提取信息，如 OCR、视频分析、音频转录）、查询工具（按字段与条件访问结构化数据）。模型先定位类别再选接口；宿主也可先检索工具描述，只把匹配定义交给模型。"
          },
          {
            type: "p",
            text: "**模型原生的主动工具发现**：复杂任务的工具需求随执行逐步显现，只在任务开始时检索一次容易漏掉后续能力。MCP-Zero 让模型生成结构化能力请求（指定 server 与能力描述），系统先匹配服务器再匹配服务器内的工具；MCP-tools 数据集含 308 个服务器、2797 个工具，APIBank 全工具测试中工具提示开销减少约 98%。Anthropic 的 Tool Search Tool 让常用工具直接加载、其余延迟加载；其内部 MCP 评估中，Opus 4 的准确率从 49% 提升至 74%。"
          },
          {
            type: "p",
            text: "**Skills：把工具发现变成按需查阅**。渐进式披露分三步：启动时加载各 Skill 的 name 与 description，让模型知道有哪些能力；选中后读取完整 SKILL.md；执行过程中再查阅其中引用的文档、模板或脚本。对规模较小、以操作流程和参考资料为主的能力库，A 书优先采用 Skill 目录加文件读取；能力库扩大、目录难以浏览后，再加关键词或语义检索。"
          },
          {
            type: "p",
            text: "动态加载还要与 KV Cache 配合：每次发现新工具都改请求开头的工具清单，序列化后的前缀就会改变。应保持系统提示词、基础工具和搜索接口稳定，把新工具定义随发现结果追加到历史中，后续请求保留已有定义的位置。B 书补充「动态上下文发现」与「分层行动空间」：不列举所有工具，而是把定义同步到文件按需查看；L1 原子操作（read_file、write_file、shell）固定且缓存友好，L2 沙箱工具自行探索，L3 复杂计算写成 Python 脚本只返回摘要。"
          },
          {
            type: "callout",
            tone: "key",
            title: "实验 4-1：127 个工具，主动发现能省多少？",
            text: "在含 127 个工具的 MCP 服务器上，全量加载把完整 schema 放进系统提示词，整份目录用 o200k 分词器数得 50,597 个 token；主动发现组只保留 web_search、code_interpreter 和 discover_tools，三个任务分别追加 3,939、1,853、2,632 个 token 的工具定义。两组都选中了所需能力；但还要追问：是读得少选得准，还是干扰工具少了？配套实验把两组输入都控制到 6,144 个 token 单独考察干扰项。"
          },
          {
            type: "cite",
            book: "A",
            ref: "第4章 §4.4",
            page: "107",
            quote: "大规模工具库应默认按需加载，同时设计好分类目录与发现接口"
          }
        ],
        takeaways: [
          "工具变多后默认按需加载：分类目录、主动搜索与 Skill 渐进披露分别解决找得到、选得对、读得少",
          "新工具定义应追加到历史中，保持系统提示词、基础工具与搜索接口稳定，以保住缓存前缀",
          "B 书的分层行动空间：L1 原子操作固定缓存友好，L2 沙箱工具自行探索，L3 代码只返回摘要"
        ],
        sources: [
          { book: "A", ref: "第4章 §4.4", page: "107–111", note: "层次化组织、主动工具发现、Skills 与实验 4-1" },
          { book: "B", ref: "第4章 §4.4", page: "101–105", note: "Skills 三阶段加载、渐进式披露与最佳实践" },
          { book: "B", ref: "第3章 §3.6.6", page: "77–78", note: "动态上下文发现与分层行动空间" }
        ],
        widgets: [
          {
            type: "layer-explorer",
            title: "按需加载的四个层次：从全量到 Skill 查阅",
            subtitle: "点击每一层，看工具发现如何从「全塞进去」走向「用到再读」。",
            data: {
              mode: "ladder",
              layers: [
                {
                  id: "full",
                  title: "全量加载",
                  tag: "最直接",
                  summary: "把所有工具 schema 放进系统提示词",
                  details: "实现最简单，但定义占用大量上下文；若定义位于提示前缀，增删或重排工具还会改变前缀，缩短缓存复用。",
                  points: ["58 个 MCP 工具完整定义约 5.5 万 token", "127 个工具目录约 50,597 token", "相近工具多，容易选错"],
                  example: "把 127 个工具全部放进系统提示（约 5 万 token）"
                },
                {
                  id: "catalog",
                  title: "分类目录",
                  tag: "先定位",
                  summary: "按任务分组，只给工具名称与简要信息",
                  details: "把工具按获取信息的方式分为搜索、读取、解析、查询四类；模型先定位类别，再选具体接口。",
                  points: ["搜索：网络、知识库、文件搜索", "读取：网页、文档、指定记录", "解析：OCR、视频分析、音频转录"],
                  example: "先判断要「搜索」还是「读取」，再挑接口"
                },
                {
                  id: "search",
                  title: "主动工具发现",
                  tag: "缺什么找什么",
                  summary: "模型描述能力缺口，搜索接口返回候选定义",
                  details: "MCP-Zero 先匹配服务器再匹配工具；Anthropic Tool Search Tool 让常用工具直接加载，其余用 defer_loading 延迟加载。",
                  points: ["相似度低于阈值时返回「未找到合适工具」", "新定义追加到历史，保持前缀稳定"],
                  example: "discover_tools 返回 5 个候选，模型选排第三的 yfinance_quote"
                },
                {
                  id: "skill",
                  title: "Skill 按需查阅",
                  tag: "渐进披露",
                  summary: "目录 → 完整流程 → 参考文档与脚本",
                  details: "启动时加载 name 与 description；选中后读取完整 SKILL.md；执行时再查阅引用的文档、模板或脚本。",
                  points: ["适合流程与参考资料为主的能力库", "能力库扩大后再加关键词或语义检索"],
                  example: "PPTX Skill：先读目录，再读流程，最后查 HTML 转换指南"
                }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch04-s4-q1",
            q: "工具定义全量放进系统提示词，除了占用上下文，还会带来什么缓存问题？",
            choices: [
              "每次请求都要重新训练模型",
              "新增、移除或重排工具会改变序列化后的前缀，使可复用的缓存前缀缩短",
              "工具定义不会被缓存，所以没有影响",
              "只有用户消息会影响缓存"
            ],
            answer: 1,
            explain:
              "A 书说若定义位于提示前缀，增加、移除或重排工具会改变序列化后的前缀，缓存只能复用到首个变化位置。按需加载时应保持系统提示词、基础工具和搜索接口稳定，把新定义追加到历史中。",
            source: "A §4.4 p.107, p.109"
          },
          {
            id: "ch04-s4-q2",
            q: "关于主动工具发现，哪项符合 A 书的描述？",
            choices: [
              "只在任务开始时检索一次工具就够了",
              "工具搜索必须一次返回所有匹配工具",
              "发现新工具时应把它插到请求开头的 tools 清单里",
              "模型可描述能力缺口，搜索接口返回候选定义；先匹配服务器再匹配工具，相似度低于阈值时返回未找到"
            ],
            answer: 3,
            explain:
              "A 书指出复杂任务的工具需求随执行显现，只在开始时检索一次容易漏掉后续能力。MCP-Zero 先按 server 再按 tool 匹配；Tool Search Tool 常用工具直接加载、其余延迟加载。新定义应追加到历史，避免改动前缀。",
            source: "A §4.4.2 p.108–109"
          },
          {
            id: "ch04-s4-q3",
            q: "B 书「分层行动空间」的三层架构是什么？",
            choices: [
              "L1 规划、L2 执行、L3 反思",
              "L1 感知、L2 执行、L3 协作",
              "L1 原子操作（read_file、write_file、shell 等）、L2 沙箱工具（格式转换、语音识别，用 ls/--help 探索）、L3 代码（复杂计算写成 Python 脚本只返回摘要）",
              "L1 文本、L2 图像、L3 音频"
            ],
            answer: 2,
            explain:
              "B 书在动态上下文发现后给出分层行动空间：L1 固定且缓存友好，模型只需调用统一 L1 接口，通过它执行 L2/L3 的工具，从而降低认知负荷、提高稳定性。L2 由智能体自行探索，L3 只返回摘要。",
            source: "B §3.6.6 p.77–78"
          }
        ]
      }
    ],
    recap: [
      "工具是 Agent 的感官和手脚；设计接口要从 Agent 的使用方式（ACI）出发。",
      "一次调用 = 模型生成 tool_calls → Harness 校验执行 → tool 消息按 tool_call_id 回传。",
      "MCP 用宿主/客户端/服务器与 tools/resources/prompts 统一接入，安全靠白名单、最小权限与版本审查。",
      "工具越多越要按需加载：分类目录、主动发现、Skill 渐进披露，并把新定义追加到历史以保住缓存前缀。"
    ]
  };
})();
