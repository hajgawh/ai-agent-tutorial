/* 第 10 章 · 动手：构建你的第一个 Agent */
(function () {
  var C = (window.AI_AGENT_COURSE = window.AI_AGENT_COURSE || {});
  C.chapters = C.chapters || {};
  C.chapters["ch10"] = {
    id: "ch10",
    number: 10,
    part: "p3",
    title: "动手：构建你的第一个 Agent",
    subtitle: "把整门课串起来",
    estMinutes: 45,
    goals: [
      "写出最小 Agent 的状态、循环、工具表、预算与退出条件",
      "设计可校验、可重试、幂等的工具接口与错误分类",
      "用黄金集、轨迹复盘与回归把一次 Demo 变成可迭代的系统",
      "规划后续学习路线，知道该读什么、做什么实验"
    ],
    intro:
      "前面九章把零件、系统与打磨方法都讲完了。这一章把整门课收拢到一个最小可运行的 Agent：先用一个 while 循环把模型、工具与消息历史串起来，再给工具加上校验、幂等与错误分类，然后用黄金集和轨迹复盘让它可迭代，最后给出一张继续往前走的地图。",
    sections: [
      {
        id: "ch10-s1",
        number: "10.1",
        title: "最小 Agent 的代码结构",
        minutes: 10,
        lead: "把「模型调用、工具分派、预算与退出」装进一个 while 循环，你的第一个 Agent 就成型了。",
        body: [
          {
            type: "p",
            text: "把整门课收拢，最小 Agent 只有四个部件：状态（消息历史）、循环（预算内反复调用模型）、工具表（名称到函数与参数 schema 的映射）、退出条件（无工具调用、达到预算或验证通过）。A 书 §2.2.4 的示例用 messages 保存系统提示、用户任务、模型回复与工具结果；用 rounds < 8 限制轮数；模型回复不含 tool_calls 时结束，否则逐个执行工具，把带 tool_call_id 的结果追加回 messages。"
          },
          {
            type: "code",
            lang: "python",
            title: "最小 Agent 循环（据 A 书 §2.2.4 整理）",
            code: "messages = [\n    {\"role\": \"system\", \"content\": \"你是助手；需要实时信息时调用工具。\"},\n    {\"role\": \"user\", \"content\": \"查一下温哥华现在的时间和天气。\"},\n]\n\nrounds = 0\nwhile rounds < MAX_ROUNDS:\n    rounds += 1\n    resp = client.chat.completions.create(\n        model=MODEL, messages=messages, tools=TOOLS)\n    msg = resp.choices[0].message\n    messages.append(msg.model_dump(exclude_none=True))\n\n    if not msg.tool_calls:\n        return msg.content\n\n    for call in msg.tool_calls:\n        try:\n            result = execute_tool(call.function.name,\n                                  call.function.arguments)\n        except json.JSONDecodeError:\n            result = json.dumps({\"error\": \"工具参数需要有效的 JSON\"})\n        messages.append({\n            \"role\": \"tool\",\n            \"tool_call_id\": call.id,\n            \"content\": result,\n        })\n\nreturn \"已达到轮数上限，任务尚未完成。\""
          },
          {
            type: "p",
            text: "每轮上下文 = 相对稳定的前缀（系统提示词 + 工具定义）+ 累积的消息历史。第 1 章的消融实验已经说明：工具定义提供能力，工具结果提供环境事实，历史消息保存任务进度。B 书把这一循环拆成 Think → Act → Observe 三个阶段：模型分析当前状态、调用工具执行、处理返回并更新内部状态；从工程视角看，多轮迭代又可折叠成 Gather（收集）→ Action（行动）→ Verify（验证）。"
          },
          {
            type: "list",
            items: [
              "预算：同时设置最大轮数、最大工具调用次数、墙钟时间与整条链路的费用上限（B §9.6.3）。",
              "退出条件：模型不再发起工具调用、任务验证通过、达到预算，或连续出现相同错误。",
              "错误处理：工具异常转成结构化错误回灌给模型，而不是抛异常终止整个任务。",
              "验证：完成前用可检查的规则、测试或环境状态核对结果，不能只信模型的完成声明。"
            ]
          },
          {
            type: "p",
            text: "B 书把智能体驾驭系统分为三层组件：消息层（初始提示词、后续指令、@ 引用）、工具层（文件编辑、代码搜索、终端、浏览器、外部工具服务）、指令层（系统提示词、Rules、Skills、项目说明文件）。系统提示词、Rules 与项目说明文件始终加载，Skills 按需加载。编程场景下，动态增长的「工具调用历史与结果」是上下文最大变量：一次 grep 可能返回数千行，一次安装日志可能占用数万 token，要靠输出截断与压缩控制。"
          },
          {
            type: "cite",
            book: "A",
            ref: "第2章 §2.2.4",
            page: "38",
            quote: "“调用模型 → 执行工具 → 回传结果 → 再次调用模型”的过程"
          },
          {
            type: "callout",
            tone: "tip",
            title: "先跑通 30 行循环，再谈框架",
            text: "B 书说智能体的核心是一个 While 循环，框架封装的是这个循环里的繁琐工作。先用真实任务跑通最小循环，观察它在哪一步失败，再按失败加预算、检查点、验证器或框架；不要反过来让框架替你决定提示词与上下文怎么组装。"
          }
        ],
        takeaways: [
          "最小 Agent = 消息历史 + while 循环 + 工具表 + 预算与退出条件；模型回复里没有工具调用或达到预算，循环就结束",
          "每轮上下文是稳定前缀加累积历史：工具定义给能力、工具结果给事实、历史消息保存进度",
          "先跑通最小循环再加框架：预算、退出、错误回传与完成验证是最先要补的四件事"
        ],
        sources: [
          { book: "A", ref: "第2章 §2.2.4", page: "38–41", note: "最小 Agent 循环的完整代码与消息结构" },
          { book: "B", ref: "第10章 §10.2", page: "299–309", note: "循环三阶段、停止序列、驾驭系统与上下文" },
          { book: "A", ref: "第1章 §1.2.4", page: "23–24", note: "自主循环的预算检查与完成验证" }
        ],
        widgets: [
          {
            type: "agent-loop",
            title: "走一遍最小循环：修一个失败的测试",
            subtitle: "逐步前进，看思考、工具调用与观测如何推动任务收敛。",
            data: {
              task: "修复 calculate_total 在空购物车时报错的问题，并让测试全部通过",
              user: "运行测试时 test_empty_cart 挂了，帮我修好。",
              system: "你是编码助手；先读代码和测试复现问题，修改后运行测试验证；不要修改测试文件。",
              steps: [
                { phase: "thought", label: "先读代码和测试", text: "先看 billing.py 与测试，确认失败原因再改。" },
                { phase: "tool", name: "read_file", label: "读取源码", args: { path: "billing.py" }, result: "{\"path\":\"billing.py\",\"content\":\"def calculate_total(items):\\n    return items[0]['price'] + sum(i['price'] for i in items[1:])\"}" },
                { phase: "tool", name: "run_tests", label: "运行测试", args: { target: "tests/test_billing.py" }, result: "{\"passed\":2,\"failed\":1,\"error\":\"IndexError: list index out of range (test_empty_cart)\"}" },
                { phase: "thought", label: "定位原因", text: "空列表访问 items[0] 导致 IndexError；改成 sum 并在空列表时返回 0 即可。" },
                { phase: "tool", name: "edit_file", label: "修改实现", args: { path: "billing.py", old: "items[0]['price'] + sum(i['price'] for i in items[1:])", new: "sum(i['price'] for i in items)" }, result: "{\"ok\":true}" },
                { phase: "tool", name: "run_tests", label: "回归测试", args: { target: "tests/test_billing.py" }, result: "{\"passed\":3,\"failed\":0}" },
                { phase: "answer", label: "交付结果", text: "已修复空购物车导致的 IndexError，3 个测试全部通过。" }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch10-s1-q1",
            q: "在 A 书的最小 Agent 循环里，程序靠什么判断本轮可以结束并返回最终答复？",
            choices: [
              "模型回复中不再包含工具调用",
              "工具调用次数达到 3 次",
              "用户再次发消息",
              "上下文窗口已满"
            ],
            answer: 0,
            explain:
              "A 书 §2.2.4 的示例循环：每轮把模型回复追加进 messages；若 assistant_message.tool_calls 为空，就打印最终内容并 break；否则逐个执行工具、追加带 tool_call_id 的结果，进入下一轮；另设 rounds < 8 防止无限循环。",
            source: "A §2.2.4 p.40"
          },
          {
            id: "ch10-s1-q2",
            q: "B 书说停止序列把一次生成切成「模型说话」和「宿主执行」两段，它的关键作用是？",
            choices: [
              "让模型生成更长的回答",
              "让模型在生成工具调用标记后暂停，宿主执行工具并把结果拼回上下文",
              "自动删除上下文中的历史消息",
              "让模型同时执行多个 shell 命令"
            ],
            answer: 1,
            explain:
              "B 书 §10.2.3：模型生成停止符（如 </tool_call>）时推理强制暂停，控制权交还宿主程序；宿主执行真正的命令或文件读写，把结果拼到上下文后面再调用模型。现代 API 已把这一机制封装进结构化响应，检查 stop_reason/finish_reason 即可。",
            source: "B §10.2.3 p.303–305"
          },
          {
            id: "ch10-s1-q3",
            q: "B 书在死循环案例中强调，预算限制应该怎么设？",
            choices: [
              "只设最大迭代次数即可",
              "只限制单次工具调用的费用",
              "只靠人工监控",
              "同时设步数、工具调用次数、墙钟时间与整条链路的费用上限"
            ],
            answer: 3,
            explain:
              "B 书 §9.6.3 建议同时设置 MAX_ITERATIONS、MAX_TOOL_CALLS、MAX_WALL_CLOCK_TIME 三种硬限制，并累加整条链路的费用（只看单步会让 10 步各 0.4 美元的链路永不熔断）；连续相同错误也要判定为循环。",
            source: "B §9.6.3 p.262"
          }
        ]
      },
      {
        id: "ch10-s2",
        number: "10.2",
        title: "工具设计与错误处理",
        minutes: 10,
        lead: "工具是模型的手脚：名称、参数、返回值与错误信息，决定了它能不能用对、错了能不能改对。",
        body: [
          {
            type: "list",
            items: [
              "ACI（Agent-Computer Interface）：从 Agent 的使用方式出发设计接口，而不是直接包装每个 API 端点。",
              "整合常见任务：把 extract_pdf_text、extract_docx_content、extract_pptx_content 合并为 read_document，用 file_type 区分格式。",
              "取舍：优先采用通用工具，再按权限、参数与性能需求补充专用接口；接口过细会让模型记住更多名称、完成同一任务需要更多次调用。"
            ]
          },
          {
            type: "p",
            text: "工具描述要回答三件事：什么时候用、要传什么、返回什么。A 书建议说明使用时机（如「需要获取实时信息或查找未知事实时使用」）、明确输入与搜索范围（「按文件名和路径匹配；查找文件中的文字请用 grep_file」）、用规范加实例说明参数、说明返回结构与执行代价，并附 1–5 个调用示例。Anthropic 在 2025 年报告的内部复杂参数测试中，加入工具调用示例后准确率从 72% 提高到 90%。"
          },
          {
            type: "table",
            head: ["故障层次", "常见故障", "处理重点"],
            rows: [
              ["API 层", "HTTP 429 限流、服务过载、超时、连接中断、输出长度触顶", "检查错误原因与请求状态，退避重试或调整请求"],
              ["工具层", "工具名不存在、参数不合法、执行异常、重复返回同一错误", "返回可定位的诊断，修正输入或执行条件"],
              ["上下文层", "窗口溢出、压缩失败、调用与结果缺少配对", "调整输入量，恢复真实记录，检查消息结构"],
              ["控制流层", "重复操作无进展、恢复逻辑递归触发失败", "计数、限制恢复层数，并触发终止或升级"]
            ],
            caption: "按故障位置选择恢复方式（据 A 书 §5.1.5 整理）"
          },
          {
            type: "p",
            text: "恢复的第一问是「上一步留下了什么证据？」读文件时断线通常可以再读；提交远端任务后断线，远端可能已经接单，若已有任务标识，应先查询再决定是否重新提交。把「请求已发出」「远端已确认」「结果已保存」分开记录，恢复才有起点。可重试错误采用指数退避与随机抖动，并遵循服务端等待提示；输出长度触顶时，先检查上限与预算，再决定扩大上限、拆分任务或接续输出。每条恢复路径都要有上限。"
          },
          {
            type: "p",
            text: "参数保真与幂等同样关键。A 书举过一个弯引号案例：模型把中文弯引号放进 old_string，参数传递中被转成英文直引号，文件原文不变，替换工具返回「未找到匹配」，重试只会重复同一个错误。排查时把模型生成的参数、传递后的参数、实际请求与返回结果放在一起对照。B 书的韧性清单要求：写操作带幂等键，失败后有补偿事务；工具层返回标准错误码与可读信息。"
          },
          {
            type: "cite",
            book: "A",
            ref: "第4章 §4.2.2",
            page: "104",
            quote: "加入工具调用示例后，准确率从 72% 提高到 90%"
          },
          {
            type: "callout",
            tone: "warn",
            title: "把错误当结果返回，而不是抛异常",
            text: "A 书建议让工具错误作为结构化结果进入上下文：返回缺失的工具名、出错字段及允许的取值，让模型据此修正；参数含义不明确时让模型重新生成，避免修复过程改变目标。类型与格式校验之外，权限、对象是否存在、字段间业务条件仍要由 Harness 与工具服务检查。"
          }
        ],
        takeaways: [
          "工具按 ACI 设计：围绕任务整合接口，优先通用工具，再按权限与参数复杂度补专用接口",
          "描述要说清使用时机、输入范围、参数格式与返回结构；示例能把准确率从 72% 提到 90%",
          "错误按 API/工具/上下文/控制流分层处理；错误作为结构化结果回灌，每条恢复路径都要有上限"
        ],
        sources: [
          { book: "A", ref: "第4章 §4.2", page: "102–104", note: "ACI、工具描述、参数保真与专用/通用接口" },
          { book: "A", ref: "第5章 §5.1.5", page: "127–129", note: "分层故障、恢复策略与终止条件" },
          { book: "B", ref: "第12章 §12.4.2", page: "378", note: "工具开发检查：幂等、参数校验、可理解报错" }
        ],
        widgets: [
          {
            type: "tool-call-sandbox",
            title: "工具调用沙盒：按顺序把退款办对",
            subtitle: "根据场景构造工具调用，参数匹配才算通过。",
            data: {
              scenario: "用户：帮我查一下 11 月的账单，把多收的 12 元增值服务费退掉。",
              tools: [
                {
                  name: "query_bill",
                  desc: "查询指定月份的账单明细",
                  params: [
                    { name: "month", type: "string", required: true, desc: "月份，格式 YYYY-MM", placeholder: "2026-11" }
                  ]
                },
                {
                  name: "query_policy",
                  desc: "查询某项费用的退款政策",
                  params: [
                    { name: "topic", type: "string", required: true, desc: "费用或政策主题", placeholder: "增值服务费退款" }
                  ]
                },
                {
                  name: "cancel_service",
                  desc: "取消一项增值服务",
                  params: [
                    { name: "service_id", type: "string", required: true, desc: "服务 ID", placeholder: "svc_12" },
                    { name: "confirm", type: "boolean", required: true, desc: "用户是否已确认" }
                  ]
                },
                {
                  name: "refund_fee",
                  desc: "提交一笔费用退款",
                  params: [
                    { name: "order_id", type: "string", required: true, desc: "订单号", placeholder: "ORD-1001" },
                    { name: "amount", type: "number", required: true, desc: "退款金额（元）", placeholder: "12" },
                    { name: "confirm", type: "boolean", required: true, desc: "用户是否已确认" }
                  ]
                }
              ],
              steps: [
                {
                  hint: "先查 11 月账单，确认多收的项目",
                  expect: { tool: "query_bill", args: { month: "2026-11" } },
                  result: "{\"month\":\"2026-11\",\"items\":[{\"order_id\":\"ORD-1001\",\"name\":\"套餐费\",\"amount\":59},{\"order_id\":\"ORD-1001\",\"name\":\"增值服务费\",\"amount\":12}]}",
                  after: "找到 12 元增值服务费。"
                },
                {
                  hint: "查退款政策：增值服务费能不能直接退？",
                  expect: { tool: "query_policy", args: { topic: "增值服务费退款" } },
                  result: "{\"policy\":\"增值服务费需先取消订阅，再申请退款；退款 3–5 个工作日原路退回。\"}",
                  after: "先取消订阅，再申请退款。"
                },
                {
                  hint: "取消订阅（需要用户确认）",
                  expect: { tool: "cancel_service", args: { service_id: "svc_12", confirm: true } },
                  result: "{\"ok\":true,\"status\":\"cancelled\"}",
                  after: "订阅已取消。"
                },
                {
                  hint: "提交 12 元退款（需要用户确认）",
                  expect: { tool: "refund_fee", args: { order_id: "ORD-1001", amount: 12, confirm: true } },
                  result: "{\"ok\":true,\"refund_id\":\"RF-20261223-001\",\"eta\":\"3-5 个工作日\"}",
                  after: "退款已提交，告知用户到账时间。"
                }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch10-s2-q1",
            q: "模型频繁选错工具或填错参数。按 A 书的建议，最先应该检查什么？",
            choices: [
              "把上下文窗口扩大一倍",
              "工具描述：名称是否近似、搜索范围是否清楚、参数是否缺少例子",
              "把温度调到 0",
              "删除所有工具"
            ],
            answer: 1,
            explain:
              "A 书 §4.2.2 建议：Agent 频繁选错工具时，优先检查工具描述——几个工具是否使用近似名称、搜索范围是否清楚、参数是否缺少例子；同样的方法适用于 Skill 的名称、简介和操作说明。加入工具调用示例后，内部测试准确率从 72% 提高到 90%。",
            source: "A §4.2.2 p.104"
          },
          {
            id: "ch10-s2-q2",
            q: "某工具因网络超时失败。按 A 书 §5.1.5 的分层，它属于哪一层，处理重点是什么？",
            choices: [
              "上下文层；压缩历史消息",
              "控制流层；直接终止任务",
              "API 层；检查错误原因与请求状态，退避重试或调整请求",
              "工具层；修改工具描述"
            ],
            answer: 2,
            explain:
              "A 书把常见故障分为 API 层（429 限流、过载、超时、连接中断、输出长度触顶）、工具层（工具名不存在、参数不合法、执行异常）、上下文层（窗口溢出、压缩失败、配对缺失）与控制流层（重复操作无进展、恢复递归失败）。超时属于 API 层，按原因退避重试或调整请求。",
            source: "A §5.1.5 p.127"
          },
          {
            id: "ch10-s2-q3",
            q: "关于工具错误，下列哪种做法最符合 A 书与 B 书的建议？",
            choices: [
              "把错误当作结构化结果返回，附可定位的诊断（出错字段、允许取值），让模型据此修正",
              "工具报错时直接抛异常终止整个任务",
              "把错误信息从上下文中删掉，避免模型困惑",
              "无论什么错误都无限重试"
            ],
            answer: 0,
            explain:
              "A 书 §5.1.5：工具错误可以作为结构化结果进入上下文，例如返回缺失的工具名、出错字段及允许的取值，让模型据此修正；每条恢复路径要有上限。B 书 §12.4.2 也要求工具「可理解报错」，返回信息便于智能体下一步自修复。",
            source: "A §5.1.5 p.128；B §12.4.2 p.378"
          }
        ]
      },
      {
        id: "ch10-s3",
        number: "10.3",
        title: "测试、评估与迭代",
        minutes: 10,
        lead: "没有黄金集与轨迹复盘，你改的只是感觉；有评估，每次改动才有依据。",
        body: [
          {
            type: "p",
            text: "评估应以模型与 Harness 组成的完整 Agent 为对象。A 书主张把对比与消融融入日常开发：对比实验在相同任务与条件下比较不同方案，记录成功率、耗时与成本；消融实验移除或关闭检索重排、状态摘要、结果验证等组件，观察表现如何改变。每轮明确改动内容、保持其他条件不变、重复测量——单凭几条顺利完成的轨迹，很容易把偶然成功当成改进，或漏掉其他任务的退化。"
          },
          {
            type: "p",
            text: "一条任务定义包含四部分：工单（ticket）、用户场景（user_scenario）、初始状态（initial_state）与评分标准（evaluation_criteria）；评估环境由数据集、环境状态、工具接口、评分标准与执行协议组成。指标上要区分 Pass@k（k 次至少一次通过，适合探索型工作）与 Pass^k（k 次全部通过，对应业务可靠性）。例如 p=0.6、k=5 时，Pass@5 约 99.0%，Pass^5 约 7.8%。"
          },
          {
            type: "steps",
            items: [
              { title: "建黄金集", text: "覆盖核心任务、长尾场景、高风险边界与历史事故样本；评估集可来自公开基准、自建业务集与生产轨迹回流。" },
              { title: "先写测试", text: "TDD 让「写测试」与「写实现」分属两次独立提交，避免智能体同时改两边；测试既是需求的精确表达，也是自我验证的反馈信号。" },
              { title: "逐项评分", text: "能用程序核验的优先写成程序检查（格式、数值、权限、最终状态）；开放式输出用 Rubric 加 LLM-as-a-Judge，并做人工抽样校准。" },
              { title: "失败归因", text: "把验收条件与运行轨迹对齐，找最早使任务偏离目标的决策；记录错误类别、相关步骤、证据与后续影响。" },
              { title: "回归", text: "每次 Prompt、模型、工具或编排变更后自动跑黄金集；把线上事故样本沉淀为回归用例。" }
            ]
          },
          {
            type: "compare",
            left: {
              title: "Outcome Evaluation",
              items: [
                "看最终结果对不对、任务是否完成",
                "适合验证业务目标",
                "不能发现「结果碰巧对」"
              ]
            },
            right: {
              title: "Trajectory Evaluation",
              items: [
                "看执行轨迹是否合理",
                "检查多余步骤、错误路由、违规动作、重复调用",
                "防止过程有隐患却被结果掩盖"
              ]
            },
            caption: "B 书把两类评估都列为生产系统的常规配置（§9.3.3）"
          },
          {
            type: "p",
            text: "评判模型本身也要校准。A 书提醒同源模型的风险：Agent 与评判模型可能不知道同一件事，也可能偏爱同一种表达；假如 Agent 学会评分器喜欢的文风，却继续犯评分器查不出的事实错误，分数仍可能上涨——这是古德哈特定律在评估中的例子。重要版本发布前建议采用多源评判：让不同模型家族使用同一份 Rubric 独立评分，先用人工标注样本测量各评价者的准确性与分歧，再决定如何聚合。"
          },
          {
            type: "cite",
            book: "A",
            ref: "第7章 §7.5.2",
            page: "200",
            quote: "任务失败后，先把验收条件与运行轨迹对齐，再寻找最早使任务偏离目标的决策。"
          },
          {
            type: "callout",
            tone: "tip",
            title: "评估集从哪来",
            text: "A 书给出三个来源：公开基准适合初步比较模型与参考任务设计；自建业务集围绕实际用户目标、工具和政策组织；生产轨迹回流从真实运行中发现遗漏。起步时可用公开基准加少量手写业务任务；上线后，真实错误与新业务场景应成为回归用例的主要增量来源。"
          }
        ],
        takeaways: [
          "评估以完整 Agent 为对象：对比实验与消融实验要控制变量、重复测量，不能靠几条顺利轨迹下结论",
          "建黄金集、先写测试、逐项评分、做首个错误归因、每次改动回归——五步把评估变成日常",
          "Pass@k 看上限、Pass^k 看可靠性；评判模型要防同源偏差，重要发布用多源评判"
        ],
        sources: [
          { book: "A", ref: "第7章 §7.1–§7.5", page: "185–205", note: "任务定义、pass@k/pass^k、评估集与失败归因" },
          { book: "B", ref: "第9章 §9.3.3", page: "246–247", note: "离线/在线评估与黄金集" },
          { book: "B", ref: "第10章 §10.4.4", page: "319", note: "TDD 与智能体协作" }
        ],
        widgets: [
          {
            type: "eval-calculator",
            title: "算一算：Pass@k 与 Pass^k 差多少？",
            subtitle: "拖动 k 与单次成功率，感受「至少一次」和「每次都成」的差距。",
            data: {
              presets: [
                { label: "客服工单一次通过率", p: 0.8, note: "单次约 80%" },
                { label: "代码修复一次通过率", p: 0.5, note: "单次约 50%" },
                { label: "长链路任务一次通过率", p: 0.9, note: "单次约 90%" }
              ],
              defaultP: 0.8,
              maxK: 10
            }
          }
        ],
        quiz: [
          {
            id: "ch10-s3-q1",
            q: "同一任务单次成功率 0.8，独立重复 5 次。Pass@5 与 Pass^5 分别说明什么？",
            choices: [
              "Pass@5 是五次全过；Pass^5 是至少一次过",
              "Pass@5 是至少一次通过；Pass^5 是五次全部通过",
              "两者数值相同",
              "Pass@5 只看成本；Pass^5 只看延迟"
            ],
            answer: 1,
            explain:
              "A 书 §7.2：Pass@k 指同一任务运行 k 次至少一次通过，适合探索型工作；Pass^k 指 k 次每次均通过，对应业务可靠性。p=0.6、k=5 时 Pass@5≈99.0%，Pass^5≈7.8%，两者回答的是不同问题。",
            source: "A §7.2 p.189"
          },
          {
            id: "ch10-s3-q2",
            q: "一条失败轨迹的最后一步报错「退款金额不对」。按 A 书的失败归因方法，应该先做什么？",
            choices: [
              "直接改最后一步的提示词",
              "只看最终答复的措辞",
              "忽略中间步骤，重新跑一次",
              "沿轨迹向前找最早使任务偏离目标的决策，并记录证据与后续影响"
            ],
            answer: 3,
            explain:
              "A 书 §7.5.2：失败归因是把验收条件与运行轨迹对齐，寻找最早使任务偏离目标的决策；最后出现的报错往往只是前面错误造成的后果。归因记录应包含错误类别、相关步骤、工具调用或模型输出、证据和后续影响。",
            source: "A §7.5.2 p.200"
          },
          {
            id: "ch10-s3-q3",
            q: "按 B 书，离线评估的最低配置通常不包括下列哪项？",
            choices: [
              "Golden Dataset 覆盖核心任务、长尾场景、高风险边界与历史事故样本",
              "Outcome Evaluation 与 Trajectory Evaluation",
              "只记录用户点赞率，不保留轨迹",
              "把评估接入 CI/CD，Prompt/模型/工具变更自动回归"
            ],
            answer: 2,
            explain:
              "B 书 §9.3.3 的离线评估最低配置包括 Golden Dataset（覆盖核心任务、长尾场景、高风险边界与历史事故样本）、Outcome Eval 与 Trajectory Eval；同一节还建议把评估接入 CI/CD，让 Prompt/模型/工具变更自动回归。只记点赞率、不保留轨迹正是「没有评估体系就上线」的反模式。",
            source: "B §9.3.3 p.246–247；§9.7.4 p.268"
          }
        ]
      },
      {
        id: "ch10-s4",
        number: "10.4",
        title: "进阶路线图与延伸资源",
        minutes: 10,
        lead: "课到这里结束，实践才刚刚开始：三条路线，配上书、仓库与实验。",
        body: [
          {
            type: "p",
            text: "回看整门课的主线：`Agent = LLM + 上下文 + 工具` 说明能力从哪里来，`Agent = Model + Harness` 说明系统怎样运行。A 书后记提出「两朵乌云」：第一朵是实时交互——Agent 怎样跟上随时变化的环境，边听边想、快慢路径分离、更快推理；第二朵是持续学习——如何从与环境交互的成功与失败中积累经验，让 Agent 越用越好。"
          },
          {
            type: "table",
            head: ["路线", "适合谁", "先读什么", "配套动手"],
            rows: [
              ["工程线", "想把 Agent 做出来、做稳的开发者", "A 第1–5、7章；B 第9章", "A 书配套实验，从实验 1-1 开始"],
              ["评估与进化线", "关心质量、成本与模型改进的工程师", "A 第7–9章；B 第7章、§9.3–9.6", "建黄金集、跑轨迹复盘与回归"],
              ["协作与前沿线", "想探索多 Agent 与新产品形态的读者", "A 第6、10章与后记；B 第5–6、11章", "多 Agent 小项目、安全红队演练"]
            ],
            caption: "三条路线可以交叉：先走通工程线，再按需要深入评估或协作"
          },
          {
            type: "p",
            text: "B 书 §12.2 按主题给出论文清单：必读论文（Chain-of-Thought、ReAct、Toolformer、Reflexion、Generative Agents）、推理技术、多智能体、检索增强、安全与对齐、智能体编程与综述。工程资料则按「可迁移性」排序：先读方法论与流程（评测设计、可观测性、权限边界、回归样例集、事故复盘模板），再读系统能力结构（工具调用、结构化输出、缓存、检索、沙箱、审批与治理），最后才是工具/框架手册。"
          },
          {
            type: "p",
            text: "配套实验是这本书的另一半。A 书每章都安排了「实验 X-Y」，星级表示难度：★适合入门、★★需工程经验、★★★涉及开放性问题或复杂系统设计；大部分实验配有可运行代码，集中在仓库 bojieli/ai-agent-book，第一次可从实验 1-1「上下文的关键作用」开始。B 书 §12.4.6 还给出最小可复现实验（MRE）的四条标准：固定模型与参数、≥50 个测试用例含 Ground Truth、隔离沙箱环境、透明提示词与轨迹。"
          },
          {
            type: "steps",
            items: [
              { title: "第 1 周", text: "复现实验 1-1 与 2-1，读懂消息数组、工具调用与上下文如何变化。" },
              { title: "第 2 周", text: "把最小循环接上真实工具，加预算、错误回传与一次人工确认。" },
              { title: "第 3 周", text: "建 20–50 条黄金集，跑一次 pass@k / pass^k 与轨迹复盘。" },
              { title: "第 4 周", text: "按上线清单补齐可观测性、权限、降级与审计日志。" }
            ]
          },
          {
            type: "cite",
            book: "A",
            ref: "后记",
            page: "313",
            quote: "接下来，去造点什么吧。"
          },
          {
            type: "callout",
            tone: "key",
            title: "带着三个问题继续往前走",
            text: "A 书后记说，模型、API 和产品会继续变化，但「当前需要什么信息」「允许采取哪些行动」「怎样验证结果」仍会贯穿系统设计。理解这三个问题，就能判断新能力适合放在什么位置、哪些组件可以简化、哪些环节需要补强。"
          }
        ],
        takeaways: [
          "两条主线收束整门课：LLM + 上下文 + 工具解释能力来源，Model + Harness 解释系统运行",
          "三条路线可交叉：工程线先做出来，评估与进化线做稳，协作与前沿线探索多 Agent 与交互",
          "用 A 书配套实验与 B 书阅读清单持续练习，把「需要什么信息、允许什么行动、怎样验证」一直问下去"
        ],
        sources: [
          { book: "A", ref: "后记", page: "310–313", note: "两朵乌云、模型与 Agent 共同演进、三个问题" },
          { book: "A", ref: "前言", page: "3–5", note: "全书结构、阅读路径与配套实验仓库" },
          { book: "B", ref: "第12章 §12.2、§12.4", page: "367–379", note: "推荐阅读清单、案例清单与最小可复现实验" }
        ],
        widgets: [
          {
            type: "layer-explorer",
            title: "成长阶梯：从会用到会进化",
            subtitle: "点击每一级，看看这一阶段该练什么、读什么。",
            data: {
              mode: "ladder",
              layers: [
                {
                  id: "l1",
                  title: "L1 · 会用",
                  tag: "工具使用者",
                  summary: "选对任务形态，用自然语言把目标、约束与验收说清楚",
                  details: "先判断任务该用规则、工作流还是 Agent；理解上下文里放了什么、为什么它会分心。对应 A 书第 1–2 章与 B 书第 9–10 章。",
                  points: ["练习：用 Coding Agent 完成一个小改动，并读它的执行轨迹", "重点：需求拆解、上下文管理、验收标准"],
                  example: "把「改个按钮颜色」说清范围、文件与验收标准"
                },
                {
                  id: "l2",
                  title: "L2 · 会建",
                  tag: "最小 Agent 与 Harness",
                  summary: "写出循环、工具表、预算、错误处理与最小权限",
                  details: "能把 ReAct 循环、工具接口、沙箱、检查点和恢复拼起来，并用测试确认它稳定。对应 A 书第 2、4、5 章与 B 书第 8、10 章。",
                  points: ["练习：复现实验 1-1、2-1，给最小 Agent 加预算与测试", "重点：工具设计、错误分类、最小权限"],
                  example: "30 行循环加 2 个工具、预算与测试，跑通一个真实任务"
                },
                {
                  id: "l3",
                  title: "L3 · 会评",
                  tag: "评估与 AgentOps",
                  summary: "用黄金集、轨迹归因与回归判断改动是否真的变好",
                  details: "建立 Outcome/Trajectory 评估、失败归因、成本与可观测性面板；把线上 Bad Cases 回流为回归样本。对应 A 书第 7 章与 B 书第 7、9 章。",
                  points: ["练习：给项目建 20–50 条黄金集并跑回归", "重点：pass@k/pass^k、首个错误归因、TCO"],
                  example: "一次 Prompt 改动后，用同一批任务对比成功率、成本与延迟"
                },
                {
                  id: "l4",
                  title: "L4 · 会进化",
                  tag: "持续学习与协作",
                  summary: "把经验沉淀为知识、指令、程序或参数更新，并探索多 Agent",
                  details: "比较知识、指令、程序和参数四类更新，用验证与发布流程管理变化；在多 Agent 协作中处理共享状态与失败模式。对应 A 书第 8–10 章与后记、B 书第 5–6 章。",
                  points: ["练习：把一次失败写成 Skill 或回归用例", "重点：持续进化、多 Agent 协作、安全治理"],
                  example: "把反复出现的故障沉淀成规则、测试或训练样本"
                }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch10-s4-q1",
            q: "A 书后记用「两朵乌云」比喻 Agent 发展中的两个难题，它们是什么？",
            choices: [
              "实时交互，以及从交互中持续学习",
              "算力不足与数据不足",
              "成本过高与延迟过高",
              "多语言支持与多模态支持"
            ],
            answer: 0,
            explain:
              "A 书后记：第一朵乌云是 Agent 怎样跟上随时变化的环境（实时交互：边听边想、快慢路径、更快推理）；第二朵乌云是如何像人一样从与环境交互的成功与失败中持续积累经验（持续学习）。",
            source: "A 后记 p.310–311"
          },
          {
            id: "ch10-s4-q2",
            q: "按 B 书 §12.2 的建议，工程资料应按什么顺序阅读，以避免被短周期产品变化牵着走？",
            choices: [
              "工具/框架手册 → 系统能力结构 → 方法论与流程",
              "只读最新产品文档",
              "方法论与流程 → 系统能力结构 → 工具/框架手册",
              "论文 → 博客 → 视频"
            ],
            answer: 2,
            explain:
              "B 书 §12.2.8 建议把工程材料按「可迁移性」排序：先读方法论与流程（评测设计、可观测性、权限边界、回归样例集、事故复盘模板），再读系统能力结构（工具调用、结构化输出、缓存、检索、沙箱、审批与治理），最后才是工具/框架手册。",
            source: "B §12.2.8 p.368–369"
          },
          {
            id: "ch10-s4-q3",
            q: "B 书 §12.4.6 对「最小可复现实验（MRE）」提出的硬性标准不包括下列哪一项？",
            choices: [
              "固定模型与参数，禁用 latest 标签",
              "≥50 个测试用例，含 Ground Truth，配离线自动化评估脚本",
              "隔离沙箱环境，Mock 依赖，切断不可控公网 API",
              "必须使用多 Agent 架构并接入生产数据库"
            ],
            answer: 3,
            explain:
              "B 书 §12.4.6 的 MRE 四项硬标准是：固定模型与参数、确定性测试集（≥50 个用例含 Ground Truth）、隔离沙箱环境、透明提示词与轨迹（公开系统提示词与工具 Schema、trace 回放、3–5 份真实 Trace）。并没有要求多 Agent 或生产数据库。",
            source: "B §12.4.6 p.379"
          }
        ]
      }
    ],
    recap: [
      "最小 Agent = 消息历史 + while 循环 + 工具表 + 预算与退出条件；模型回复里没有工具调用，或达到预算，循环就结束。",
      "工具按 ACI 设计：名称与描述说清用途与边界，参数有格式与例子，错误以结构化结果回传；每条恢复路径都要有上限。",
      "评估以完整 Agent 为对象：建黄金集、跑 pass@k/pass^k、做首个错误归因，每次改动都回归。",
      "三条成长路线可以交叉；配合 A 书配套实验与 B 书阅读清单，把「当前需要什么信息、允许采取哪些行动、怎样验证结果」一直问下去。"
    ]
  };
})();
