/* 第 5 章 · Agent 循环与 Harness 工程 */
(function () {
  var C = (window.AI_AGENT_COURSE = window.AI_AGENT_COURSE || {});
  C.chapters = C.chapters || {};
  C.chapters["ch05"] = {
    id: "ch05",
    number: 5,
    part: "p2",
    title: "Agent 循环与 Harness 工程",
    subtitle: "从一行循环到可交付的系统",
    estMinutes: 38,
    goals: [
      "写出并读懂最小 Agent 循环：组装上下文、调用模型、分派工具、回传结果与退出",
      "说明 Coding Agent 为什么是通用 Agent 的内核：代码、文件系统与测试循环",
      "描述异步事件、语音与 Computer Use 如何扩展观测与动作空间",
      "用 Harness 五项功能检查约束、验证与纠正是否到位"
    ],
    intro:
      "第 1 章说 Agent 是「模型 + 上下文 + 工具」在循环里推进任务。这一章把这句概括落成代码：先写一个几十行的最小循环，再看真实产品如何把它扩展成可交付的系统——Coding Agent 的执行内核、异步与多模态的交互接口，以及模型之外的 Harness。\n\n读完这一章，你应该能读懂任何 Agent 框架的骨架，并判断一个系统在「能跑」之外还缺哪些可靠性工作。",
    sections: [
      {
        id: "ch05-s1",
        number: "5.1",
        title: "用代码写一个最小 Agent 循环",
        minutes: 8,
        lead: "把 ReAct 写成代码：一个 while 循环、一张工具表、几条退出条件。",
        body: [
          {
            type: "p",
            text: "模型 API 本身是无状态的：每次调用只看到这一次传进去的 messages。所谓 Agent 循环，就是 Harness 把模型回复与工具执行结果不断追加进消息列表，再发起下一次调用。A 书用 OpenAI SDK 演示了这个过程：初始只有 system 与 user 两条消息，循环最多八轮；模型不再返回 tool_calls 时结束，否则逐个执行工具，把结果以 role 为 tool 的消息追加回去。"
          },
          {
            type: "code",
            lang: "python",
            title: "最小 Agent 循环（据 A 书 §2.2.4 示例整理）",
            code: "messages = [\n    {\"role\": \"system\", \"content\": SYSTEM_PROMPT},\n    {\"role\": \"user\", \"content\": task},\n]\n\nfor round in range(8):                      # 预算：最多 8 轮\n    response = client.chat.completions.create(\n        model=\"Qwen3-0.6B\", messages=messages, tools=tools\n    )\n    msg = response.choices[0].message\n    messages.append(msg.model_dump(exclude_none=True))  # 保存回复与调用请求\n\n    if not msg.tool_calls:                  # 模型不再请求工具\n        return msg.content\n\n    for call in msg.tool_calls:             # 逐个执行，结果回注\n        result = execute_tool(call.function.name,\n                              call.function.arguments)\n        messages.append({\n            \"role\": \"tool\",\n            \"tool_call_id\": call.id,\n            \"content\": result,\n        })\n\nreturn \"已达到轮数上限，任务尚未完成\""
          },
          {
            type: "p",
            text: "三个细节决定这个循环能否工作。第一，模型回复要原样保存，包括 tool_calls，否则下一轮模型不知道自己请求过什么。第二，每条工具结果都要带 tool_call_id，对回对应的调用请求；A 书的示例里，把两个 ID 对调，模型下一轮就会把时间结果当成气温来读。第三，退出条件不能只看「模型不再调用工具」——B 书还列出最大迭代次数、不可恢复错误、用户中断与 Token 预算耗尽，并规定用户中断优先级最高。"
          },
          {
            type: "callout",
            tone: "warn",
            title: "最小循环还不是生产系统",
            text: "模型停止请求工具，只说明它认为任务完成了。A 书在给出伪代码后特意说明：这里以模型停止请求工具作为结束条件，生产系统的验证与退出机制将在后文展开。B 书也提醒，生产环境不会直接使用这段示例代码，但它展示了所有框架的核心骨架：循环、工具调用与结果回注。"
          },
          {
            type: "cite",
            book: "B",
            ref: "第10章 §10.2",
            page: "302",
            quote: "生产环境不会直接使用这段代码，但它展示了所有智能体框架的核心骨架"
          },
          {
            type: "p",
            text: "把循环记录成结构化轨迹，还能反过来改进系统。A 书把任务执行中积累的决策、行动与观测序列称为轨迹（trajectory）；消息历史只是记录轨迹的一种方式。开发者可以沿用户请求、模型决策、调用参数和工具结果定位失败环节；汇总多条轨迹后，还能识别重复操作、改进工具接口或优化决策路径。"
          }
        ],
        takeaways: [
          "Agent 循环的骨架：组装上下文 → 调用模型 → 执行工具 → 回注结果，直到模型不再调用工具或预算耗尽",
          "模型回复要原样保存，工具结果必须用 tool_call_id 与调用请求配对",
          "最小循环的退出条件只是起点；生产系统还需要验证、预算与人工接管"
        ],
        sources: [
          { book: "A", ref: "第2章 §2.2.4", page: "38–41", note: "用 API 消息循环实现 Agent 核心循环" },
          { book: "A", ref: "第1章 §1.1.5", page: "13–17", note: "ReAct 循环、轨迹与消息历史" },
          { book: "B", ref: "第10章 §10.2", page: "299–305", note: "Think-Act-Observe 与最小可运行循环" }
        ],
        widgets: [
          {
            type: "agent-loop",
            title: "走一遍最小循环：明天上海适合晨跑吗？",
            subtitle: "逐步前进，看每一轮的思考、工具调用与结果如何进入消息历史。",
            data: {
              task: "帮用户判断明天上海是否适合晨跑",
              user: "明天早上上海适合跑步吗？",
              system: "你是生活助手；只能通过工具查询天气，不要猜测数据。",
              steps: [
                {
                  phase: "thought",
                  label: "先查天气",
                  text: "用户问明天早晨适不适合跑步，先查上海明天的天气。"
                },
                {
                  phase: "tool",
                  name: "get_weather",
                  label: "查询天气",
                  args: { city: "上海", date: "2026-12-24" },
                  result: '{"condition":"小雨","temp_low":6,"temp_high":11}'
                },
                {
                  phase: "thought",
                  label: "补查降水与风力",
                  text: "预报有小雨，再确认降水概率和风力，判断是否适合户外运动。"
                },
                {
                  phase: "tool",
                  name: "get_weather_detail",
                  label: "查询降水与风力",
                  args: { city: "上海", date: "2026-12-24" },
                  result: '{"rain_probability":80,"wind":"东北风 3 级"}'
                },
                {
                  phase: "answer",
                  label: "给出建议",
                  text: "明天上海有小雨，降水概率 80%，气温 6–11°C，东北风 3 级；路面湿滑，不建议晨跑，改为室内运动更合适。"
                }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch05-s1-q1",
            q: "在最小 Agent 循环里，工具执行完之后，Harness 应当把什么追加进 messages？",
            choices: [
              "只把工具输出拼进 system 提示词",
              "一条 role 为 assistant 的普通文本消息",
              "一条 role 为 tool、带 tool_call_id 与结果内容的消息",
              "清空历史，重新发送用户问题"
            ],
            answer: 2,
            explain:
              "工具结果要作为独立消息追加，并用 tool_call_id 对回模型发出的调用请求；这样下一轮模型才知道哪个结果属于哪个调用。拼进 system 会破坏消息结构，清空历史则丢掉已经完成的步骤。",
            source: "A §2.2.4 p.40–41"
          },
          {
            id: "ch05-s1-q2",
            q: "A 书的示例中，模型一轮同时请求了查询时间与查询天气。若把两条工具结果的 tool_call_id 对调，最直接的后果是？",
            choices: [
              "模型会拒绝回答并报错退出",
              "下一轮模型会把时间结果当成天气结果来读，两个观测错位",
              "工具会重新执行一次，结果自动纠正",
              "循环会立刻结束，不再调用模型"
            ],
            answer: 1,
            explain:
              "tool_call_id 是把结果对回请求的唯一线索。对调后模型读到的仍是两条合法消息，但内容与请求不匹配——时间请求返回了 13.2 摄氏度，模型据此推理就会错。",
            source: "A §2.2.4 p.38"
          },
          {
            id: "ch05-s1-q3",
            q: "按 B 书的终止条件优先级，当用户中断、Token 预算耗尽与任务完成同时出现时，应先执行哪一项？",
            choices: [
              "任务完成，因为模型已经给出答案",
              "Token 预算耗尽，因为需要立即停止计费",
              "最大迭代次数，因为这是硬上限",
              "用户中断，最高优先级，立即停止"
            ],
            answer: 3,
            explain:
              "B 书给出的优先级是：用户中断 → Token 预算耗尽 → 最大迭代次数 → 不可恢复错误 → 任务完成。用户的停止指令排在最前，其他预算与轮数上限都排在后面。",
            source: "B §10.2.1 p.300–301"
          }
        ]
      },
      {
        id: "ch05-s2",
        number: "5.2",
        title: "Coding Agent：通用 Agent 的内核",
        minutes: 9,
        lead: "通用 Agent 的内核不是聊天，而是写代码、读文件、跑测试的闭环。",
        body: [
          {
            type: "p",
            text: "A 书对开放任务型通用 Agent 的判断是：以 Coding Agent 为执行核心，以文件系统为工作空间。代码生成是一种元能力（meta-capability）：它既能组合已有工具，也能为新需求写新工具。教学中常用的基础工具只有七种：代码解释器、Bash Shell、读文件、写文件、编辑文件、Glob 搜索文件名、Grep 搜索内容。"
          },
          {
            type: "table",
            head: ["环节", "典型动作", "工具或证据"],
            rows: [
              ["理解项目", "读说明、代码、调用方与测试，补齐文档", "读文件、Glob、Grep"],
              ["设计方案", "明确修改模块、方法、依赖与验证方式", "计划或设计文档"],
              ["实现", "按项目约定修改代码，控制改动范围", "编辑文件、apply_patch"],
              ["验证", "运行测试、静态检查与回归，失败则定位修复", "Bash、测试套件、linter"],
              ["交付", "同步文档，说明行为变化与验证结果", "提交记录、交付说明"]
            ],
            caption: "Coding Agent 的工作流程（据 A 书 §5.1.3 整理）"
          },
          {
            type: "p",
            text: "搜索与编辑是两个最容易出问题的环节。搜索先用 Grep 按函数名、变量名或错误消息定位，再用 Glob 了解目录结构；读取工具应支持按行范围返回片段并附实际行号。编辑则优先采用「旧字符串 → 新字符串」的精确替换：模型给出 old_string 与 new_string，工具在文件中找到唯一匹配后替换；无匹配或多处匹配时返回位置与诊断，让模型补充上下文。"
          },
          {
            type: "p",
            text: "测试循环把「写代码」变成可验证的工程。A 书指出，编译器、类型系统、测试套件和版本控制让错误能够定位、修改能够检验、失败后能够回退，天然构成一套强大的 Harness，这也是 Coding Agent 较早走向成熟的重要原因。B 书把 Agentic Coding 概括为理解、规划、执行、验证、迭代的闭环，并提醒 Vibe Coding 适合原型，未经严格审查不要直接推向生产。"
          },
          {
            type: "callout",
            tone: "warn",
            title: "写完补丁只是其中一步",
            text: "A 书强调，编码任务应以通过验收为完成标准：相关测试、用户要求和交付物都需要核对。只改完代码就宣布完成，是最常见的过早终止。"
          },
          {
            type: "cite",
            book: "A",
            ref: "第5章 §5.1.4",
            page: "126",
            quote: "软件工程积累的验证基础设施，是 Coding Agent 较早走向成熟的重要原因。"
          },
          {
            type: "p",
            text: "代码还是通用 Agent 的元能力。A 书用六个方向展开：代码作为思考工具（把精确计算交给解释器）、作为业务规则的约束（把规则写成可执行表达式）、驱动多媒体生成、作为系统适配器、生成式 UI，以及创造新工具的 Agent 自举。对读者来说，先记住一件事：遇到新的格式、接口或计算，让 Agent 写程序往往比堆提示词可靠。"
          }
        ],
        takeaways: [
          "Coding Agent 的执行核心是写代码、改文件、跑测试的闭环，文件系统保存中间结果与记忆",
          "搜索先 Grep/Glob 定位，编辑优先 old_string → new_string 的精确替换，验证靠测试与静态检查",
          "代码是元能力：遇到新格式、新接口或精确计算，让 Agent 写程序往往比堆提示词可靠"
        ],
        sources: [
          { book: "A", ref: "第5章 §5.1", page: "121–135", note: "Coding Agent 的工具、流程与故障恢复" },
          { book: "A", ref: "第5章 §5.2", page: "135–151", note: "代码作为通用 Agent 的元能力" },
          { book: "B", ref: "第10章 §10.1", page: "291–298", note: "两种编程范式的分野与生产边界" }
        ],
        widgets: [
          {
            type: "tool-call-sandbox",
            title: "修一个排序 Bug：搜索、读取、编辑、测试",
            subtitle: "按提示构造工具调用；参数与预期一致才算通过这一步。",
            data: {
              scenario: "用户：总价排序时，100 元排在了 20 元前面，请定位并修复这个 Bug。",
              tools: [
                {
                  name: "search_code",
                  desc: "在代码库中搜索文本或模式",
                  params: [
                    { name: "pattern", type: "string", required: true, desc: "要搜索的文本或模式", placeholder: "price" }
                  ]
                },
                {
                  name: "read_file",
                  desc: "按行范围读取文件内容",
                  params: [
                    { name: "path", type: "string", required: true, desc: "文件路径", placeholder: "src/cart.js" },
                    { name: "start_line", type: "number", required: true, desc: "起始行号", placeholder: "35" },
                    { name: "end_line", type: "number", required: true, desc: "结束行号", placeholder: "50" }
                  ]
                },
                {
                  name: "edit_file",
                  desc: "用新字符串替换文件中唯一的旧字符串",
                  params: [
                    { name: "path", type: "string", required: true, desc: "文件路径", placeholder: "src/cart.js" },
                    { name: "old_string", type: "string", required: true, desc: "要被替换的原文", placeholder: "a.price - b.price" },
                    { name: "new_string", type: "string", required: true, desc: "替换后的新内容", placeholder: "Number(a.price) - Number(b.price)" }
                  ]
                },
                {
                  name: "run_tests",
                  desc: "运行测试命令并返回结果",
                  params: [
                    { name: "command", type: "string", required: true, desc: "要执行的测试命令", placeholder: "npm test" }
                  ]
                }
              ],
              steps: [
                {
                  hint: "先搜索价格比较相关代码（pattern 试试 price）",
                  expect: { tool: "search_code", args: { pattern: "price" } },
                  result: '{"matches":[{"file":"src/cart.js","line":42,"text":"items.sort((a, b) => a.price - b.price)"}]}',
                  after: "定位到 src/cart.js 第 42 行。"
                },
                {
                  hint: "读取第 35–50 行，确认 price 的类型",
                  expect: { tool: "read_file", args: { path: "src/cart.js", start_line: 35, end_line: 50 } },
                  result: '{"path":"src/cart.js","lines":"35: // price 来自表单输入，仍是字符串\\n...\\n42: items.sort((a, b) => a.price - b.price)"}',
                  after: "price 是字符串，比较时被当成文本。"
                },
                {
                  hint: "把价格转成数值再比较",
                  expect: {
                    tool: "edit_file",
                    args: {
                      path: "src/cart.js",
                      old_string: "a.price - b.price",
                      new_string: "Number(a.price) - Number(b.price)"
                    }
                  },
                  result: '{"ok":true,"path":"src/cart.js"}',
                  after: "排序逻辑已修改。"
                },
                {
                  hint: "运行测试验证修复",
                  expect: { tool: "run_tests", args: { command: "npm test" } },
                  result: '{"passed":12,"failed":0}',
                  after: "12 项测试全部通过。"
                }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch05-s2-q1",
            q: "按 B 书的划分，Agentic Coding 与 Vibe Coding 的关键区别是什么？",
            choices: [
              "Agentic Coding 通过「执行—观察—修正」闭环自主完成理解、规划、执行、验证与迭代",
              "Agentic Coding 只做单文件代码补全，不运行测试",
              "Vibe Coding 必须先通过完整测试才能生成代码",
              "两者只是名称不同，工程做法完全一致"
            ],
            answer: 0,
            explain:
              "B 书把 Agentic Coding 定义为 Vibe Coding 的进化形态：智能体理解整个代码库、自主规划、修改代码、运行测试并修复问题；Vibe Coding 以对话快速迭代为主，适合原型，但不能未经审查直接上生产。",
            source: "B §10.1 p.292–293"
          },
          {
            id: "ch05-s2-q2",
            q: "A 书建议新的 Coding Agent 优先从哪种文件编辑接口开始？",
            choices: [
              "行号定位：删除第 X 到 Y 行再插入新文本",
              "类 Vim 编辑命令，逐步移动光标和剪切粘贴",
              "差异描述 + 专门的应用模型合并",
              "旧字符串到新字符串的精确替换"
            ],
            answer: 3,
            explain:
              "A 书建议先从旧字符串到新字符串开始：原文定位明确，无匹配或多处匹配时返回诊断，失败原因容易解释，差异也便于复核；行号、首尾锚点等接口可以等需要压缩大段删除参数时再引入。",
            source: "A §5.1.8 p.133"
          },
          {
            id: "ch05-s2-q3",
            q: "为什么 Coding Agent 比许多其他 Agent 场景更早走向成熟？",
            choices: [
              "因为代码模型不需要上下文管理",
              "因为编译器、类型系统、测试套件和版本控制让错误可定位、修改可检验、失败可回退",
              "因为代码任务的结果不需要人工验证",
              "因为代码生成不需要工具调用"
            ],
            answer: 1,
            explain:
              "A 书认为软件工程积累的验证基础设施天然构成一套强大的 Harness：编译器、类型系统、测试和版本控制让错误能够定位、修改能够检验、失败后能够回退。这也是其他 Agent 场景应优先把任务推向「目标明确、可自动验证」的原因。",
            source: "A §5.1.4 p.126"
          }
        ]
      },
      {
        id: "ch05-s3",
        number: "5.3",
        title: "异步、事件驱动与 Computer Use",
        minutes: 9,
        lead: "当世界主动找上门：Agent 如何接收事件、听懂语音、操作界面。",
        body: [
          {
            type: "p",
            text: "前面几章的 Agent 通常等用户说完，再查资料、给答复。但用户委托改签机票时，等待期间用户可能又发来「还有一件行李要托运」，屏幕上的票价也可能变化。A 书由此提出两个设计问题：助理能从哪些渠道得知变化，又能在什么时候作出反应。模态与触发时机，分别对应观测、动作接口的形式与时间尺度。"
          },
          {
            type: "table",
            head: ["时间尺度", "场景", "观测侧的变化", "动作侧的处理"],
            rows: [
              ["秒至天", "异步与事件驱动", "外部事件唤醒 Agent", "先启动任务，后续事件报告进展"],
              ["数十毫秒至秒", "语音", "连续接收音频", "流式输出，处理插话与停止播放"],
              ["亚秒至秒", "Computer Use", "屏幕持续变化", "操作后重新获取界面状态"],
              ["毫秒级控制周期", "机器人底层控制", "传感器持续反馈", "执行短段动作，响应停止信号"]
            ],
            caption: "常见交互场景的时间尺度（据 A 书 §6.1 整理）"
          },
          {
            type: "p",
            text: "异步解决「等待」：同步调用要等结果才能继续，异步先返回任务句柄，让调用方在等待期间处理别的事。A 书概括为三件事：长任务与交互分离、事件优先级、中断与恢复。事件可以来自 Hooks、Cron、Heartbeat 与 Webhook；模型通过 set_timer、monitor_shell、connect_channel 把等待条件交给运行时。新事件到达时，可选择取消、排队或并行三种策略。"
          },
          {
            type: "p",
            text: "语音把反馈周期压到毫秒级。A 书区分三种范式：级联流水线（VAD、ASR、LLM、TTS 分工）、端到端全模态模型、全双工交互模型。级联便于逐段检查，但串行等待会累积延迟——A 书的例子中，用户听到第一声回复已过 1.4 秒，其中最长一段是等端点确认（500 毫秒）。全双工模型持续接收音频，能处理插话与重叠说话；Thinking Machines Lab 的交互模型把输入输出切成 200 毫秒的微轮次。"
          },
          {
            type: "p",
            text: "Computer Use 把动作空间扩展到鼠标、键盘与屏幕。A 书把它描述为感知—思考—行动循环：模型根据截图和任务进度选动作，Harness 校验参数与权限，执行层操作界面，下一张截图再回到模型。视觉定位有三条路线：直接报坐标、在截图上叠加可引用的编号（Set-of-Mark）、使用 DOM 或无障碍树的结构化元素索引。B 书提醒，DOM 定位精确快速但依赖页面结构；视觉感知通用但更慢、更贵。"
          },
          {
            type: "callout",
            tone: "warn",
            title: "界面会变，每一步都要重新看",
            text: "A 书以修改收件地址为例：点击前可能弹出登录框，上一张截图里坐标没变，点击对象却已经变了。B 书同样把 Computer Use 的循环写成「截屏 → 分析 → 生成操作 → 执行」，并要求高风险操作（支付、删除、密码输入）默认人工接管。"
          },
          {
            type: "cite",
            book: "B",
            ref: "第4章 §4.5",
            page: "107",
            quote: "计算机操作的完整循环是：截屏→分析→生成操作→执行，重复直到任务完成。"
          },
          {
            type: "p",
            text: "这些能力都有代价：异步要处理消息去重、顺序、取消与恢复；语音的级联延迟来自端点确认、转录、生成与合成；Computer Use 每次视觉分析通常要 2–5 秒，Token 成本高，也容易被反爬虫机制阻止。能走 API 或 DOM 的优先走结构化接口，视觉路径作为补充。"
          }
        ],
        takeaways: [
          "异步让长任务与交互分离，事件可用取消、排队、并行三种策略处理",
          "语音从级联走向端到端与全双工，关键是端点判断、流式输出与打断",
          "Computer Use 用截图—动作循环操作 GUI；DOM 精确快速，视觉通用但更慢更贵"
        ],
        sources: [
          { book: "A", ref: "第6章 §6.1–§6.4", page: "153–178", note: "异步事件、语音与 Computer Use" },
          { book: "B", ref: "第4章 §4.5", page: "106–113", note: "浏览器自动化、视觉感知与 Computer Use" }
        ],
        widgets: [
          {
            type: "layer-explorer",
            title: "交互的时间尺度：从毫秒到天",
            subtitle: "点击每一层，看它的观测、动作与工程重点。",
            data: {
              mode: "ladder",
              layers: [
                {
                  id: "robot",
                  title: "机器人底层控制",
                  tag: "毫秒级",
                  summary: "传感器持续反馈，执行短段动作",
                  details: "控制周期在毫秒级，模型通常不直接参与每个控制回路；高层规划把动作拆成短段，底层控制器负责执行并响应停止信号。",
                  points: ["观测：力矩、位置等传感器", "动作：短段关节运动", "重点：实时性与安全停止"],
                  example: "机械臂抓取时由底层控制器闭环，高层模型只给出短段动作"
                },
                {
                  id: "computer-use",
                  title: "Computer Use",
                  tag: "亚秒至秒",
                  summary: "看屏幕、点鼠标、敲键盘",
                  details: "屏幕持续变化，每次操作后要重新获取界面状态；动作包括移动、点击、输入、滚动、截图与等待。",
                  points: ["观测：截图、DOM 或无障碍树", "动作：鼠标、键盘、等待", "重点：操作后重新确认焦点与状态"],
                  example: "修改网页收件地址：点输入框、输入、点保存、看回显"
                },
                {
                  id: "voice",
                  title: "语音交互",
                  tag: "数十毫秒至秒",
                  summary: "连续听、流式说、能插话",
                  details: "从级联 VAD/ASR/LLM/TTS 到端到端全双工；需要处理端点判断、打断、重叠说话与播放缓冲。",
                  points: ["观测：连续音频、语义端点", "动作：流式语音、停止播放", "重点：延迟与打断"],
                  example: "用户说「等等，我想订周五的」，助手停下播报并改口"
                },
                {
                  id: "async",
                  title: "异步与事件驱动",
                  tag: "秒至天",
                  summary: "外部事件唤醒，先启动再报告",
                  details: "同步接口等待结果，异步先返回任务句柄；事件进入队列，在安全点交给模型，支持取消、排队与并行。",
                  points: ["观测：邮件、Webhook、定时器、监控", "动作：启动任务、取消、通知用户", "重点：去重、顺序、恢复"],
                  example: "新邮件到达触发事件，Agent 查日历冲突并拟稿"
                }
              ]
            }
          }
        ],
        quiz: [
          {
            id: "ch05-s3-q1",
            q: "一个结构稳定、需要高速批量操作的企业内部系统，按 B 书的建议应优先选择哪种自动化方式？",
            choices: [
              "DOM-based 自动化（Playwright/Selenium + 选择器）",
              "纯视觉感知，每次截图后让模型给坐标",
              "全部改为人工操作",
              "把页面导出为 PDF 再搜索"
            ],
            answer: 0,
            explain:
              "B 书对 DOM-based 的评价是精确、快速、成本低，适合结构稳定、页面可控的内部系统和高速批量操作；视觉感知通用但每次分析约 2–5 秒、Token 成本高，更适合页面频繁变化或没有 DOM 的场景。",
            source: "B §4.5 p.106–112"
          },
          {
            id: "ch05-s3-q2",
            q: "Agent 正在搜索资料，用户补充「只看最近一个月的结果」。按 A 书的三种事件处理策略，这属于哪一种？",
            choices: [
              "取消式：立即停止当前搜索并丢弃结果",
              "并行式：另开一个独立会话查天气",
              "队列式：进入队列，在下一安全点与工具结果一起交给模型",
              "忽略该消息，等任务结束后再处理"
            ],
            answer: 2,
            explain:
              "A 书把常规补充信息归为队列式处理：事件入队，在下一安全点与工具结果一起交给模型，模型再决定筛选或重查。取消式适合「停！我说错了」这类控制事件，并行式适合与主任务独立、需要及时回复的请求。",
            source: "A §6.2.6 p.158"
          },
          {
            id: "ch05-s3-q3",
            q: "为什么 Computer Use Agent 在每次动作之后都要重新截屏？",
            choices: [
              "因为模型没有长期记忆，只能看一张图",
              "点击成功只说明动作已发出，界面可能已变化，下一步要以新截图确认焦点和状态",
              "因为截图可以替代所有工具调用",
              "为了增加 Token 消耗以提升推理能力"
            ],
            answer: 1,
            explain:
              "A 书以修改收件地址为例：点击前可能弹出登录框，上一张截图里坐标没变，点击对象却已变。Computer Use 是感知—思考—行动循环，每次动作后都要重新获取界面状态，再决定下一步。",
            source: "A §6.4 p.172–174"
          }
        ]
      },
      {
        id: "ch05-s4",
        number: "5.4",
        title: "Harness 五要素与可靠执行",
        minutes: 9,
        lead: "同一个模型，为什么 Demo 能跑、上线却翻车？差别在模型之外。",
        body: [
          {
            type: "p",
            text: "一个演示可以靠少数顺利任务说明能力；产品却要在输入变化、服务失败和长时间运行中持续交付。A 书把这种转变概括为：工程重心从接通上下文和工具，转向约束、验证与纠正。Harness 的职责可以写成五项：上下文管理、工具接口、约束、验证、纠正；前两项支撑 Agent 运行，后三项提高执行的可靠性。"
          },
          {
            type: "table",
            head: ["功能", "职责", "可靠执行的关键问题"],
            rows: [
              ["Context 上下文管理", "组织当前决策所需的信息，保存进度与依据", "信息是否完整、进度会不会丢"],
              ["Tools 工具接口", "提供观测与行动接口，名称直观、错误清晰", "能否选对工具、填对参数"],
              ["Constrain 约束", "最小权限，执行前检查操作、参数与授权", "敏感能力是否默认关闭、越权能否拦住"],
              ["Verify 验证", "用规则、工具结果和环境状态核验结论", "模型说完成是否等于系统真的完成"],
              ["Correct 纠正", "按错误类型重试、补偿、回退或人工接管，并限制次数", "失败后能否恢复、会不会重复执行"]
            ],
            caption: "Harness 五项功能与可靠性关注点（据 A 书 §1.2 整理）"
          },
          {
            type: "p",
            text: "三个最容易被忽略的工程点。约束要默认关闭敏感能力，获得明确授权后再开放；验证要把模型陈述与可核对的证据连接起来——退款成功应由交易系统状态确认，而不是相信一句「已退款」；纠正要先确认执行状态，再按幂等性决定重试、补偿或回退，并给每条恢复路径设置上限。A 书还提醒：恢复逻辑自身也可能递归失败，需要重入标记与深度限制。"
          },
          {
            type: "p",
            text: "故障恢复的第一步是问「上一步留下了什么证据」。A 书按故障位置分成 API 层、工具层、上下文层与控制流层：限流与过载可以退避重试，参数错误要修改参数，上下文溢出要调整输入量，重复操作无进展则要终止或升级。恢复手段包括退避重试、调整或切换、告知进展；切换模型时，要以中立格式交接已确认的事实、工具结果和未完成事项。"
          },
          {
            type: "p",
            text: "B 书把生产级 Harness 拆成四个子系统：工具执行层、状态与记忆管理、安全与权限层、生命周期管理；分别负责参数校验与沙箱、跨步骤状态、最小权限与审计、检查点与循环终止。它还给出一句好记的类比：模型是 CPU，上下文窗口是 RAM，Harness 是操作系统。"
          },
          {
            type: "callout",
            tone: "key",
            title: "预算与人工接管要写进规则",
            text: "B 书建议为任务设置最大步数、最大 Token 与最大时间上限，达到上限时返回最优中间结果而不是抛异常。A 书补充：超过失败阈值或遇到高风险操作时触发人工介入，移交时给出原始目标、已完成步骤、当前结果、失败原因和待决定事项。"
          },
          {
            type: "p",
            text: "Harness 也不是越厚越好，应持续评估每一层是否仍然必要。A 书举了 LangChain 的例子：固定使用 GPT-5.2-Codex，仅通过 Harness 改进，Terminal Bench 2.0 得分从 52.8% 提高到 66.5%。B 书则提醒「更强的模型需要更轻的 Harness」，避免过度工程化。"
          },
          {
            type: "cite",
            book: "B",
            ref: "第9章 §9.2",
            page: "238",
            quote: "模型是 CPU，上下文窗口是 RAM，Harness 是操作系统。"
          }
        ],
        takeaways: [
          "Harness = 上下文管理 + 工具接口 + 约束 + 验证 + 纠正；前两项让它跑起来，后三项让它跑得稳",
          "约束在执行前，验证在执行后与任务结束；模型说完成不算数，要看工具结果与环境状态",
          "预算、熔断与人工接管要写进执行规则；Harness 的厚度随模型能力调整，不是越厚越好"
        ],
        sources: [
          { book: "A", ref: "第1章 §1.2", page: "18–28", note: "Harness 五项功能、护栏与人工干预" },
          { book: "A", ref: "第5章 §5.1.5", page: "127–129", note: "故障分类与逐级恢复" },
          { book: "B", ref: "第9章 §9.2", page: "238–244", note: "Harness 子系统、设计清单与成本权衡" }
        ],
        widgets: [
          {
            type: "checklist",
            title: "上线前自检：你的 Harness 还缺哪一项？",
            subtitle: "对照 B 书 Harness 设计清单逐项勾选；没勾上的就是下一轮要补的工程工作。",
            data: {
              groups: [
                {
                  name: "工具执行",
                  items: [
                    { id: "hx-1", text: "所有工具调用在执行前经过参数校验", hint: "约束：执行前检查参数与权限" },
                    { id: "hx-2", text: "高风险操作（写入、删除、支付）需要人工审批", hint: "约束 + 人工接管" },
                    { id: "hx-3", text: "单次调用有超时限制，连续失败有熔断机制", hint: "纠正：限制恢复次数，避免重复失败" }
                  ]
                },
                {
                  name: "状态管理",
                  items: [
                    { id: "hx-4", text: "定期保存执行检查点，支持故障恢复", hint: "生命周期：检查点与恢复" },
                    { id: "hx-5", text: "上下文窗口有压缩或摘要策略，防止溢出", hint: "上下文管理：保留关键事实与进度" },
                    { id: "hx-6", text: "跨会话状态通过外部存储持久化", hint: "状态与记忆管理" }
                  ]
                },
                {
                  name: "安全边界",
                  items: [
                    { id: "hx-7", text: "遵循最小权限原则，每次会话仅授予必要权限", hint: "约束：默认关闭敏感能力" },
                    { id: "hx-8", text: "输入数据经过 PII 过滤", hint: "安全与权限层：输入清洗" },
                    { id: "hx-9", text: "全链路 trace_id 支持事后审计", hint: "可观测性：证据链" }
                  ]
                },
                {
                  name: "生命周期",
                  items: [
                    { id: "hx-10", text: "设置最大步数、最大 Token 和最大时间上限", hint: "预算：循环终止条件" },
                    { id: "hx-11", text: "达到上限时优雅降级，返回最优中间结果", hint: "B 书 Harness 设计清单" },
                    { id: "hx-12", text: "支持中断后从检查点恢复继续执行", hint: "会话续接" }
                  ]
                }
              ],
              passHint: "至少覆盖工具执行、状态管理、安全边界与生命周期四组，再考虑上线。"
            }
          }
        ],
        quiz: [
          {
            id: "ch05-s4-q1",
            q: "Harness 的「约束（Constrain）」与「验证（Verify）」的分界是什么？",
            choices: [
              "约束在执行后检查结果，验证在执行前检查权限",
              "约束在执行前限制操作、参数与授权；验证在执行后和任务结束时用规则、工具结果或环境状态核对",
              "约束只写在系统提示词里，验证只靠模型自评",
              "两者是同一个功能的不同叫法"
            ],
            answer: 1,
            explain:
              "A 书把约束放在执行前：按最小权限检查操作、参数与授权范围；验证放在执行后与任务结束：用可检查的规则、工具结果和环境状态核验，模型陈述不算事实。提示词里的准则不能替代执行层的权限检查。",
            source: "A §1.2 p.19"
          },
          {
            id: "ch05-s4-q2",
            q: "一次退款工具调用超时，按 A 书的纠正原则，下一步最合理的是？",
            choices: [
              "立即原样重试，直到成功",
              "直接告诉用户退款失败",
              "忽略超时，按成功处理",
              "先查询交易状态确认退款是否已发生，再按幂等性决定重试、补偿或回退"
            ],
            answer: 3,
            explain:
              "A 书强调涉及外部副作用时，要先确认执行状态：请求超时可能意味着退款已经发生，盲目重试会重复退款。纠正要按错误类型选择重试、接续、补偿、回退或人工接管，并限制恢复次数。",
            source: "A §1.2 p.19–20"
          },
          {
            id: "ch05-s4-q3",
            q: "关于 Harness 的复杂度，B 书的观点是？",
            choices: [
              "更强的模型需要更轻的 Harness，应持续评估每一层是否仍然必要",
              "Harness 越厚越好，功能越多越可靠",
              "Harness 一旦设计完成就不应再改",
              "只要模型够强，就不需要任何权限与审计"
            ],
            answer: 0,
            explain:
              "B 书以 Anthropic 的长任务案例说明：升级模型后可以简化冲刺结构与评估频率；普遍原则是更强的模型需要更轻的 Harness，应持续评估每一层是否仍然必要。B 书同时把安全、权限与审计列为 Harness 的核心子系统。",
            source: "B §9.2.6 p.243"
          }
        ]
      }
    ],
    recap: [
      "最小 Agent 循环只有三步：组装上下文、调用模型、执行并回注工具结果；tool_call_id 与退出条件让它可靠",
      "Coding Agent 以代码和文件系统为内核，用搜索—编辑—测试循环把任务变成可验证的交付",
      "异步事件、语音与 Computer Use 扩展了观测与动作空间，也带来延迟、并发与安全边界",
      "Harness 的五项功能与故障恢复机制，决定同一个模型能否从 Demo 走到生产"
    ]
  };
})();
