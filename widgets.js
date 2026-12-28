/* AI Agent 设计入门 · 交互实验（widgets.js）
 * 暴露 window.AI_AGENT_WIDGETS = { render(widget, ctx) }，返回一个 HTMLElement（仅交互体）。
 * 约束：无网络请求、无外部依赖、数据来自 widget.data、所有文本先转义再渲染、缺字段优雅降级。
 * 13 种类型：agent-loop / layer-explorer / context-budget / kv-cache-sim / retrieval-sim /
 *           tool-call-sandbox / topology-explorer / eval-calculator / trace-attribution /
 *           injection-sim / cost-calculator / checklist / decision-wizard
 */
(function () {
  "use strict";

  var uid = 0;

  /* ---------------- 基础工具 ---------------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function fmt(n) {
    var v = Number(n);
    if (!isFinite(v)) return "0";
    return v.toLocaleString("en-US");
  }
  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }
  function pad2(n) {
    var s = String(n);
    return s.length < 2 ? "0" + s : s;
  }
  function el(tag, cls) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    return node;
  }
  function icon(name, cls) {
    var paths = {
      check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
      cross: '<path d="M6 6l12 12M18 6 6 18"/>',
      play: '<path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" stroke="none"/>',
      pause: '<path d="M8 5v14M16 5v14"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
      reset: '<path d="M4 4v6h6"/><path d="M4.5 15a8 8 0 1 0 2-8.5L4 10"/>'
    };
    return '<svg class="w-ico' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || "") + "</svg>";
  }
  function jsonArgs(args) {
    try {
      return JSON.stringify(args == null ? {} : args);
    } catch (e) {
      return "{}";
    }
  }

  /* ============================================================
   * 6.1 agent-loop — ReAct 循环单步演示
   * ============================================================ */
  function buildAgentLoop(data) {
    var steps = Array.isArray(data.steps) ? data.steps : [];
    var root = el("div", "w w-agent-loop");
    if (!steps.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置步骤。</p>';
      return root;
    }
    var idx = 0;
    var timer = null;
    var playing = false;

    function stepKind(phase) {
      if (phase === "tool") return "调用工具";
      if (phase === "answer") return "最终答复";
      return "思考";
    }
    function stepBody(step, big) {
      var phase = step.phase || "thought";
      if (phase === "tool") {
        return '<code class="al-call' + (big ? " al-call-lg" : "") + '">' + esc(step.name || "tool") + "(" + esc(jsonArgs(step.args)) + ")</code>" +
          '<div class="al-result-head"><span class="al-kind al-kind-obs">观察</span></div>' +
          '<code class="al-result">' + esc(step.result == null ? "" : step.result) + "</code>";
      }
      return '<p class="al-text' + (big ? " al-text-lg" : "") + '">' + esc(step.text || "") + "</p>";
    }
    function cardHtml(step, i, current) {
      var phase = step.phase === "tool" || step.phase === "answer" ? step.phase : "thought";
      return '<div class="al-card al-' + phase + (current ? " is-current" : "") + '" data-step="' + i + '">' +
        '<div class="al-card-head"><span class="al-card-idx w-mono">' + pad2(i + 1) + '</span><span class="al-kind">' + stepKind(phase) + "</span>" +
        (step.label ? '<span class="al-label">' + esc(step.label) + "</span>" : "") +
        (current ? '<span class="al-now w-mono">当前</span>' : "") +
        "</div>" + stepBody(step, false) + "</div>";
    }
    function currentHtml(step) {
      var phase = step.phase === "tool" || step.phase === "answer" ? step.phase : "thought";
      return '<div class="al-cur-card al-' + phase + '">' +
        '<div class="al-cur-top"><span class="al-kind">' + stepKind(phase) + "</span>" +
        (step.label ? '<span class="al-label">' + esc(step.label) + "</span>" : "") +
        '<span class="al-cur-idx w-mono">STEP ' + pad2(idx + 1) + "</span></div>" +
        stepBody(step, true) +
        (phase === "answer" ? '<div class="al-done">' + icon("check") + "<span>任务完成</span></div>" : "") +
        "</div>";
    }

    root.innerHTML =
      '<div class="al-head">' +
        '<div class="al-task-wrap"><span class="w-tag">TASK</span><div class="al-task">' + esc(data.task || "") + "</div></div>" +
        '<div class="al-counts w-mono" data-counts></div>' +
      "</div>" +
      '<div class="al-msgs">' +
        (data.user ? '<div class="al-msg"><span class="w-tag">USER</span><p>' + esc(data.user) + "</p></div>" : "") +
        (data.system ? '<details class="al-sys"><summary>系统提示词</summary><p>' + esc(data.system) + "</p></details>" : "") +
      "</div>" +
      '<div class="al-grid">' +
        '<div class="al-left"><div class="al-col-title w-mono">上下文轨迹</div><div class="al-trace" data-trace aria-live="polite"></div></div>' +
        '<div class="al-right"><div class="al-col-title w-mono">当前步骤</div><div class="al-current" data-current></div>' +
          '<div class="al-controls">' +
            '<button type="button" class="btn btn-sm" data-act="prev">上一步</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-act="next">下一步</button>' +
            '<button type="button" class="btn btn-sm" data-act="auto" data-auto></button>' +
            '<button type="button" class="btn btn-sm btn-ghost" data-act="reset">重置</button>' +
            '<span class="w-mono al-progress" data-progress></span>' +
          "</div>" +
        "</div>" +
      "</div>";

    function paint() {
      var trace = root.querySelector("[data-trace]");
      var cards = "";
      for (var i = 0; i <= idx; i++) cards += cardHtml(steps[i], i, i === idx);
      trace.innerHTML = cards;
      trace.scrollTop = trace.scrollHeight;
      root.querySelector("[data-current]").innerHTML = currentHtml(steps[idx]);
      var tools = 0;
      for (var j = 0; j <= idx; j++) if (steps[j].phase === "tool") tools++;
      root.querySelector("[data-counts]").textContent = "步骤 " + (idx + 1) + "/" + steps.length + " · 工具调用 " + tools + " 次";
      root.querySelector("[data-progress]").textContent = (idx + 1) + " / " + steps.length;
      root.querySelector('[data-act="prev"]').disabled = idx === 0;
      root.querySelector('[data-act="next"]').disabled = idx === steps.length - 1;
      var auto = root.querySelector("[data-auto]");
      auto.innerHTML = playing ? icon("pause") + "<span>暂停</span>" : icon("play") + "<span>自动播放</span>";
      auto.classList.toggle("is-playing", playing);
    }
    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      playing = false;
    }
    function start() {
      if (idx >= steps.length - 1) idx = 0;
      playing = true;
      paint();
      timer = setInterval(function () {
        if (!root.isConnected) {
          stop();
          return;
        }
        if (idx >= steps.length - 1) {
          stop();
          paint();
          return;
        }
        idx++;
        if (idx >= steps.length - 1) {
          stop();
          paint();
          return;
        }
        paint();
      }, 1400);
    }

    root.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-act]");
      if (!btn || btn.disabled) return;
      var act = btn.getAttribute("data-act");
      if (act === "prev") {
        stop();
        if (idx > 0) idx--;
        paint();
      } else if (act === "next") {
        stop();
        if (idx < steps.length - 1) idx++;
        paint();
      } else if (act === "auto") {
        if (playing) {
          stop();
          paint();
        } else {
          start();
        }
      } else if (act === "reset") {
        stop();
        idx = 0;
        paint();
      }
    });

    paint();
    return root;
  }

  /* ============================================================
   * 6.2 layer-explorer — 分层 / 阶梯探索器
   * ============================================================ */
  function buildLayerExplorer(data) {
    var layers = Array.isArray(data.layers) ? data.layers : [];
    var mode = data.mode === "ladder" ? "ladder" : "stack";
    var root = el("div", "w w-layer-explorer");
    if (!layers.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置分层。</p>';
      return root;
    }
    var sel = mode === "ladder" ? layers.length - 1 : 0;
    var order = layers.map(function (l, i) { return { layer: l, level: i }; });
    if (mode === "ladder") order = order.slice().reverse();

    function listHtml() {
      var html = "";
      order.forEach(function (o, pos) {
        var l = o.layer || {};
        var indent = mode === "ladder" ? Math.min(o.level * 10, 60) : 0;
        html += '<button type="button" class="le-item' + (o.level === sel ? " is-active" : "") + '" data-index="' + o.level + '" aria-pressed="' + (o.level === sel) + '"' + (indent ? ' style="margin-left:' + indent + 'px"' : "") + ">" +
          '<span class="le-item-top">' +
            (mode === "ladder" ? '<span class="le-step w-mono">L' + (o.level + 1) + "</span>" : "") +
            '<span class="le-title">' + esc(l.title || "") + "</span>" +
            (l.tag ? '<span class="le-tag w-mono">' + esc(l.tag) + "</span>" : "") +
          "</span>" +
          (l.summary ? '<span class="le-summary">' + esc(l.summary) + "</span>" : "") +
        "</button>";
        if (mode === "stack" && pos < order.length - 1) {
          html += '<div class="le-conn" aria-hidden="true"><svg viewBox="0 0 12 16" width="12" height="16"><path d="M6 1v11M2.5 9.5 6 13l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
        }
      });
      return html;
    }
    function detailHtml() {
      var l = layers[sel] || {};
      var h = '<div class="le-detail-inner">';
      h += '<div class="le-detail-head">' + (l.tag ? '<span class="le-tag le-tag-lg w-mono">' + esc(l.tag) + "</span>" : "") + "<h4>" + esc(l.title || "") + "</h4></div>";
      if (l.summary) h += '<p class="le-detail-summary">' + esc(l.summary) + "</p>";
      if (l.details) h += '<p class="le-detail-text">' + esc(l.details) + "</p>";
      if (Array.isArray(l.points) && l.points.length) {
        h += '<ul class="le-points">' + l.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>";
      }
      if (l.example) h += '<div class="le-example"><span class="w-tag">例</span><p>' + esc(l.example) + "</p></div>";
      h += "</div>";
      return h;
    }
    function paint() {
      root.innerHTML = '<p class="w-hint">' + (mode === "ladder" ? "从低到高排成阶梯，点击任一层查看详情。" : "自上而下堆叠，点击任一层查看详情。") + "</p>" +
        '<div class="le-grid' + (mode === "ladder" ? " is-ladder" : "") + '">' +
          '<div class="le-list" role="group" aria-label="层级列表">' + listHtml() + "</div>" +
          '<div class="le-detail" aria-live="polite">' + detailHtml() + "</div>" +
        "</div>";
    }
    root.addEventListener("click", function (e) {
      var btn = e.target.closest(".le-item");
      if (!btn) return;
      var i = Number(btn.getAttribute("data-index"));
      if (i === sel) return;
      sel = i;
      paint();
      var again = root.querySelector('.le-item[data-index="' + i + '"]');
      if (again) again.focus();
    });
    paint();
    return root;
  }

  /* ============================================================
   * 6.3 context-budget — 上下文预算
   * ============================================================ */
  function buildContextBudget(data) {
    var items = Array.isArray(data.items) ? data.items : [];
    var limit = Number(data.limit) > 0 ? Number(data.limit) : 128000;
    var turns = data.turns && typeof data.turns === "object" ? data.turns : {};
    var perTurn = Number(turns.perTurnTokens) > 0 ? Number(turns.perTurnTokens) : 0;
    var maxTurns = Math.max(1, Math.round(Number(turns.max) || 1));
    var defTurns = clamp(Math.round(Number(turns.defaultTurns) || 0), 0, maxTurns);
    var turnsLabel = turns.label || "追加轮次";
    var root = el("div", "w w-context-budget");
    if (!items.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置上下文条目。</p>';
      return root;
    }
    var state = { on: {}, turns: defTurns };
    items.forEach(function (it) {
      if (it.toggle) state.on[it.id] = it.defaultOn !== false;
    });

    var togglesHtml = "";
    items.forEach(function (it, i) {
      if (it.toggle) {
        togglesHtml += '<label class="switch cb-switch"><input type="checkbox" data-item="' + esc(it.id) + '"' + (state.on[it.id] ? " checked" : "") + ">" +
          '<span class="sw-track"><span class="sw-thumb"></span></span>' +
          '<span class="sw-text"><span class="cb-dot seg-' + (i % 8) + '"></span>' + esc(it.label || it.id) + ' <em class="w-mono">' + fmt(it.tokens) + "</em></span></label>";
      } else {
        togglesHtml += '<div class="cb-fixed"><span class="cb-dot seg-' + (i % 8) + '"></span><span class="cb-fixed-label">' + esc(it.label || it.id) + '</span><em class="w-mono">' + fmt(it.tokens) + '</em><span class="w-tag cb-fixed-tag">固定</span></div>';
      }
    });

    root.innerHTML =
      '<p class="w-hint">切换开关、拖动轮次滑杆，观察上下文窗口怎样被填满。</p>' +
      '<div class="cb-controls">' +
        '<div class="cb-toggles">' + togglesHtml + "</div>" +
        '<div class="cb-turns">' +
          '<div class="cb-turns-head"><span class="w-label">' + esc(turnsLabel) + '</span><span class="w-mono cb-turns-val" data-turns-val></span></div>' +
          '<input type="range" min="0" max="' + maxTurns + '" step="1" value="' + defTurns + '" data-turns aria-label="' + esc(turnsLabel) + '">' +
        "</div>" +
      "</div>" +
      '<div class="cb-top"><span class="w-tag">上下文占用</span><span class="cb-total w-mono" data-total></span></div>' +
      '<div class="cb-bar" data-bar role="img" aria-label="上下文占用条"></div>' +
      '<div class="cb-overflow" data-overflow hidden><span class="w-mono" data-overflow-text></span></div>' +
      '<div class="cb-warn" data-warn hidden>' + icon("info") + '<span data-warn-text></span></div>' +
      '<div class="cb-stats">' +
        '<div class="cb-stat"><span class="w-tag">已用</span><div class="cb-stat-val w-mono" data-used></div></div>' +
        '<div class="cb-stat"><span class="w-tag" data-left-label>剩余</span><div class="cb-stat-val w-mono" data-left></div></div>' +
        '<div class="cb-stat"><span class="w-tag">占比</span><div class="cb-stat-val w-mono" data-pct></div></div>' +
      "</div>" +
      '<div class="cb-legend" data-legend></div>' +
      (data.note ? '<p class="w-note cb-note">' + esc(data.note) + "</p>" : "");

    function compute() {
      var segs = [];
      var total = 0;
      items.forEach(function (it, i) {
        if (it.toggle && !state.on[it.id]) return;
        var t = Number(it.tokens) || 0;
        total += t;
        segs.push({ label: it.label || it.id, tokens: t, cls: "seg-" + (i % 8) });
      });
      if (perTurn > 0 && state.turns > 0) {
        var tt = state.turns * perTurn;
        total += tt;
        segs.push({ label: turnsLabel + " ×" + state.turns, tokens: tt, cls: "seg-" + (items.length % 8) });
      }
      return { segs: segs, total: total };
    }

    function paint() {
      var r = compute();
      var total = r.total;
      var over = Math.max(0, total - limit);
      var isOver = over > 0;
      var bar = root.querySelector("[data-bar]");
      var remaining = limit;
      var barHtml = "";
      r.segs.forEach(function (s) {
        if (remaining <= 0) return;
        var taken = Math.min(s.tokens, remaining);
        remaining -= taken;
        var pct = (taken / limit) * 100;
        if (pct <= 0) return;
        var labelText = pct >= 8 ? s.label : "";
        barHtml += '<span class="cb-seg ' + s.cls + '" style="width:' + pct.toFixed(4) + '%" title="' + esc(s.label + " · " + fmt(s.tokens) + " tokens") + '">' +
          (labelText ? '<span class="cb-seg-label">' + esc(labelText) + "</span>" : "") + "</span>";
      });
      bar.innerHTML = barHtml;

      var totalEl = root.querySelector("[data-total]");
      totalEl.textContent = fmt(total) + " / " + fmt(limit) + " tokens";
      totalEl.classList.toggle("is-over", isOver);

      var overflowEl = root.querySelector("[data-overflow]");
      if (isOver) {
        overflowEl.hidden = false;
        overflowEl.style.width = Math.min(100, (over / limit) * 100).toFixed(2) + "%";
        root.querySelector("[data-overflow-text]").textContent = "+" + fmt(over) + " tokens 超出上限";
      } else {
        overflowEl.hidden = true;
      }
      var warnEl = root.querySelector("[data-warn]");
      warnEl.hidden = !isOver;
      if (isOver) root.querySelector("[data-warn-text]").textContent = "上下文超限：超出 " + fmt(over) + " tokens";

      var pctTotal = (total / limit) * 100;
      var usedEl = root.querySelector("[data-used]");
      usedEl.textContent = fmt(total) + " tokens";
      usedEl.classList.toggle("is-over", isOver);
      var leftEl = root.querySelector("[data-left]");
      var leftLabel = root.querySelector("[data-left-label]");
      if (isOver) {
        leftLabel.textContent = "超出";
        leftEl.textContent = fmt(over) + " tokens";
      } else {
        leftLabel.textContent = "剩余";
        leftEl.textContent = fmt(limit - total) + " tokens";
      }
      leftEl.classList.toggle("is-over", isOver);
      var pctEl = root.querySelector("[data-pct]");
      pctEl.textContent = pctTotal.toFixed(1) + "%";
      pctEl.classList.toggle("is-over", isOver);

      var legend = "";
      items.forEach(function (it, i) {
        var active = !it.toggle || state.on[it.id];
        legend += '<span class="cb-leg' + (active ? "" : " is-off") + '"><span class="cb-dot seg-' + (i % 8) + '"></span>' + esc(it.label || it.id) + ' <em class="w-mono">' + fmt(it.tokens) + "</em></span>";
      });
      if (perTurn > 0 && state.turns > 0) {
        legend += '<span class="cb-leg"><span class="cb-dot seg-' + (items.length % 8) + '"></span>' + esc(turnsLabel) + " ×" + state.turns + ' <em class="w-mono">' + fmt(state.turns * perTurn) + "</em></span>";
      }
      root.querySelector("[data-legend]").innerHTML = legend;
    }

    root.addEventListener("change", function (e) {
      var cb = e.target.closest("[data-item]");
      if (!cb) return;
      state.on[cb.getAttribute("data-item")] = cb.checked;
      paint();
    });
    root.addEventListener("input", function (e) {
      var rg = e.target.closest("[data-turns]");
      if (!rg) return;
      state.turns = Number(rg.value) || 0;
      root.querySelector("[data-turns-val]").textContent = state.turns + " 轮 × " + fmt(perTurn);
      paint();
    });

    root.querySelector("[data-turns-val]").textContent = state.turns + " 轮 × " + fmt(perTurn);
    paint();
    return root;
  }

  /* ============================================================
   * 6.4 kv-cache-sim — KV Cache / 前缀缓存模拟
   * ============================================================ */
  function buildKvCache(data) {
    var blocks = (Array.isArray(data.blocks) ? data.blocks : []).map(function (b, i) {
      return {
        id: b.id != null ? b.id : "b" + i,
        label: b.label || "块 " + (i + 1),
        tokens: Number(b.tokens) || 0,
        role: b.role === "volatile" || b.role === "history" ? b.role : "stable"
      };
    });
    var nt = data.newTurn && typeof data.newTurn === "object" ? data.newTurn : {};
    var ntTokens = Number(nt.tokens) || 0;
    var ntLabel = nt.label || "新一轮消息";
    var root = el("div", "w w-kv-cache");
    if (!blocks.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置缓存块。</p>';
      return root;
    }
    var state = null;
    function sum(list) {
      return list.reduce(function (acc, b) { return acc + b.tokens; }, 0);
    }
    function resetState() {
      state = {
        layout: blocks.slice(),
        cachedBase: 0,
        appended: 0,
        msg: "上一次请求的 " + blocks.length + " 个块都在缓存中。追加对话时，只有新增的消息需要计算。"
      };
      state.cachedBase = sum(state.layout);
    }
    function roleText(role) {
      return role === "volatile" ? "易变" : role === "history" ? "历史" : "稳定";
    }

    root.innerHTML =
      '<p class="w-hint">点「追加一轮对话」看缓存命中；点另外两个按钮看缓存怎样全部失效。</p>' +
      '<div class="kv-actions">' +
        '<button type="button" class="btn btn-sm btn-primary" data-kv="append">追加一轮对话</button>' +
        '<button type="button" class="btn btn-sm" data-kv="edit">改写系统提示</button>' +
        '<button type="button" class="btn btn-sm" data-kv="front">把易变块移到最前</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-kv="reset">' + icon("reset") + "重置</button>" +
      "</div>" +
      '<div class="kv-top"><span class="w-tag">本次请求的块序列</span><span class="w-mono kv-total" data-total></span></div>' +
      '<div class="kv-bar" data-bar role="img" aria-label="缓存命中与重新计算示意"></div>' +
      '<div class="kv-legend">' +
        '<span class="kv-legend-item"><i class="kv-dot is-hit"></i>命中缓存</span>' +
        '<span class="kv-legend-item"><i class="kv-dot is-recompute"></i>需要重新计算</span>' +
        '<span class="kv-legend-item"><i class="kv-dot is-new"></i>本轮新增</span>' +
      "</div>" +
      '<div class="kv-stats">' +
        '<div class="kv-stat"><span class="w-tag">命中缓存</span><div class="kv-stat-val w-mono is-hit" data-hit></div></div>' +
        '<div class="kv-stat"><span class="w-tag">本次需要计算</span><div class="kv-stat-val w-mono is-recompute" data-compute></div></div>' +
        '<div class="kv-stat"><span class="w-tag">缓存命中占比</span><div class="kv-stat-val w-mono" data-pct></div></div>' +
      "</div>" +
      '<p class="kv-msg" data-msg aria-live="polite"></p>' +
      '<div class="kv-list-wrap"><div class="w-tag kv-list-title">明细</div><ul class="kv-list" data-list></ul></div>';

    function paint() {
      var baseTokens = sum(state.layout);
      var hit = state.cachedBase;
      var recompute = Math.max(0, baseTokens - hit);
      var added = state.appended * ntTokens;
      var compute = recompute + added;
      var totalReq = baseTokens + added;
      var pctHit = totalReq > 0 ? Math.round((hit / totalReq) * 100) : 0;

      var barHtml = "";
      var listHtml = "";
      var cum = 0;
      state.layout.forEach(function (b) {
        var st = cum < hit ? "hit" : "recompute";
        cum += b.tokens;
        var pct = totalReq > 0 ? (b.tokens / totalReq) * 100 : 0;
        if (pct > 0) {
          barHtml += '<span class="kv-seg is-' + st + '" style="width:' + pct.toFixed(4) + '%" title="' + esc(b.label + " · " + fmt(b.tokens) + " tokens · " + (st === "hit" ? "命中缓存" : "需要重新计算")) + '">' +
            (pct >= 8 ? '<span class="kv-seg-label">' + esc(b.label) + "</span>" : "") + "</span>";
        }
        listHtml += '<li class="kv-li"><span class="kv-dot is-' + st + '"></span><span class="kv-li-label">' + esc(b.label) + '</span><span class="kv-role w-mono">' + roleText(b.role) + '</span><span class="kv-tok w-mono">' + fmt(b.tokens) + '</span><span class="kv-state is-' + st + '">' + (st === "hit" ? "命中缓存" : "需要重新计算") + "</span></li>";
      });
      for (var i = 0; i < state.appended; i++) {
        var pct2 = totalReq > 0 ? (ntTokens / totalReq) * 100 : 0;
        var lbl = ntLabel + " #" + (i + 1);
        if (pct2 > 0) {
          barHtml += '<span class="kv-seg is-new" style="width:' + pct2.toFixed(4) + '%" title="' + esc(lbl + " · " + fmt(ntTokens) + " tokens · 本轮新增") + '">' +
            (pct2 >= 8 ? '<span class="kv-seg-label">' + esc(ntLabel) + " #" + (i + 1) + "</span>" : "") + "</span>";
        }
        listHtml += '<li class="kv-li"><span class="kv-dot is-new"></span><span class="kv-li-label">' + esc(lbl) + '</span><span class="kv-role w-mono">新增</span><span class="kv-tok w-mono">' + fmt(ntTokens) + '</span><span class="kv-state is-new">本轮新增</span></li>';
      }
      root.querySelector("[data-bar]").innerHTML = barHtml;
      root.querySelector("[data-list]").innerHTML = listHtml;
      root.querySelector("[data-total]").textContent = "共 " + fmt(totalReq) + " tokens";
      root.querySelector("[data-hit]").textContent = fmt(hit) + " tokens";
      root.querySelector("[data-compute]").textContent = fmt(compute) + " tokens";
      root.querySelector("[data-pct]").textContent = pctHit + "%";
      root.querySelector("[data-msg]").textContent = state.msg;
    }

    function appendTurn() {
      if (state.cachedBase === 0) {
        state.cachedBase = sum(state.layout);
        state.appended = 1;
        state.msg = "新的前缀已经稳定：这些块重新建立缓存，本次只计算新增的 1 轮消息（" + fmt(ntTokens) + " tokens）。";
      } else {
        state.appended += 1;
        state.msg = state.appended === 1
          ? "新增的 1 轮消息接在末尾，前面的全部块仍命中缓存，只需计算新增的 " + fmt(ntTokens) + " tokens。"
          : "新增的 " + state.appended + " 轮都接在末尾，前缀仍命中缓存；只需计算这 " + state.appended + " 轮新增消息。";
      }
      paint();
    }
    function editPrefix() {
      state.cachedBase = 0;
      state.appended = 0;
      state.msg = "改了最前面的块（系统提示），它后面所有块的缓存都失效了：本次需要重算全部 " + fmt(sum(state.layout)) + " tokens。再追加对话时，新的前缀会重新建立缓存。";
      paint();
    }
    function volatileFront() {
      var vi = -1;
      for (var i = 0; i < state.layout.length; i++) {
        if (state.layout[i].role === "volatile") {
          vi = i;
          break;
        }
      }
      if (vi < 0) {
        state.msg = "这个实验里没有易变块，序列保持不变。";
        paint();
        return;
      }
      if (vi > 0) {
        var b = state.layout.splice(vi, 1)[0];
        state.layout.unshift(b);
        state.msg = "把易变块「" + b.label + "」移到最前之后，它后面的所有块都无法命中缓存：易变内容放得越靠前，失效范围越大。";
      } else {
        state.msg = "易变块已经在最前：它之后的所有块都无法命中缓存，每次请求都要重算前缀。";
      }
      state.cachedBase = 0;
      state.appended = 0;
      paint();
    }

    root.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-kv]");
      if (!btn) return;
      var act = btn.getAttribute("data-kv");
      if (act === "append") appendTurn();
      else if (act === "edit") editPrefix();
      else if (act === "front") volatileFront();
      else if (act === "reset") {
        resetState();
        paint();
      }
    });

    resetState();
    paint();
    return root;
  }

  /* ============================================================
   * 6.5 retrieval-sim — 混合检索
   * ============================================================ */
  function buildRetrieval(data) {
    var chunks = Array.isArray(data.chunks) ? data.chunks : [];
    var queries = Array.isArray(data.queries) ? data.queries : [];
    var topK = Number(data.topK) > 0 ? Math.round(Number(data.topK)) : 3;
    var root = el("div", "w w-retrieval");
    if (!chunks.length || !queries.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置检索数据。</p>';
      return root;
    }
    var qi = 0;
    var mode = "hybrid";
    var MODE_LABEL = { bm25: "关键词 BM25", dense: "向量 Dense", hybrid: "混合 RRF" };

    var queryBtns = queries.map(function (q, i) {
      return '<button type="button" class="chip rt-q' + (i === 0 ? " is-on" : "") + '" data-q="' + i + '" aria-pressed="' + (i === 0) + '">' + esc(q.text || ("查询 " + (i + 1))) + "</button>";
    }).join("");

    root.innerHTML =
      '<p class="w-hint">切换查询与检索模式，对比三路排序的差异。</p>' +
      '<div class="rt-controls">' +
        '<div class="rt-queries" role="group" aria-label="选择查询">' + queryBtns + "</div>" +
        '<div class="seg rt-modes" role="group" aria-label="检索模式">' +
          '<button type="button" class="seg-btn" data-mode="bm25" aria-pressed="false">关键词 BM25</button>' +
          '<button type="button" class="seg-btn" data-mode="dense" aria-pressed="false">向量 Dense</button>' +
          '<button type="button" class="seg-btn is-on" data-mode="hybrid" aria-pressed="true">混合 RRF</button>' +
        "</div>" +
      "</div>" +
      '<div class="rt-summary w-mono" data-summary></div>' +
      '<div class="rt-results" data-results aria-live="polite"></div>' +
      '<p class="w-note rt-note">关键词检索强在字面匹配，向量检索强在语义相近；混合检索用 RRF（1/(60+排名)）融合两路排名，能减少单路盲区。</p>';

    function rankData(q) {
      var sc = q.scores && typeof q.scores === "object" ? q.scores : {};
      function val(c, k) {
        var s = sc[c.id];
        return s && typeof s[k] === "number" ? s[k] : 0;
      }
      var byBm = chunks.map(function (c, i) { return { c: c, i: i, v: val(c, "bm25") }; })
        .sort(function (a, b) { return b.v - a.v || a.i - b.i; });
      var byDn = chunks.map(function (c, i) { return { c: c, i: i, v: val(c, "dense") }; })
        .sort(function (a, b) { return b.v - a.v || a.i - b.i; });
      var rBm = {};
      var rDn = {};
      byBm.forEach(function (x, idx) { rBm[x.c.id] = idx + 1; });
      byDn.forEach(function (x, idx) { rDn[x.c.id] = idx + 1; });
      var items = chunks.map(function (c, i) {
        var bm = val(c, "bm25");
        var dn = val(c, "dense");
        var rrf = 1 / (60 + rBm[c.id]) + 1 / (60 + rDn[c.id]);
        return { c: c, i: i, bm: bm, dn: dn, rrf: rrf, rBm: rBm[c.id], rDn: rDn[c.id] };
      });
      if (mode === "bm25") return items.slice().sort(function (a, b) { return b.bm - a.bm || a.i - b.i; });
      if (mode === "dense") return items.slice().sort(function (a, b) { return b.dn - a.dn || a.i - b.i; });
      return items.slice().sort(function (a, b) { return b.rrf - a.rrf || a.i - b.i; });
    }

    function paint() {
      var q = queries[qi];
      var list = rankData(q);
      var key = mode === "bm25" ? "bm" : mode === "dense" ? "dn" : "rrf";
      var maxScore = 1e-9;
      list.forEach(function (x) { if (x[key] > maxScore) maxScore = x[key]; });
      var html = "";
      list.forEach(function (x, idx) {
        var s = x[key];
        var pct = Math.max(4, Math.round((s / maxScore) * 100));
        var scoreTxt = mode === "hybrid" ? s.toFixed(4) : s.toFixed(2);
        html += '<div class="rt-item' + (idx < topK ? " is-top" : "") + '">' +
          '<div class="rt-rank w-mono">' + pad2(idx + 1) + "</div>" +
          '<div class="rt-main">' +
            '<div class="rt-text">' + esc(x.c.text || "") + (idx < topK ? '<span class="rt-top-badge w-mono">TOP ' + (idx + 1) + "</span>" : "") + "</div>" +
            '<div class="rt-source">' + esc(x.c.source || "") + "</div>" +
            '<div class="rt-scores w-mono">' +
              '<span class="' + (mode === "bm25" ? "is-active" : "") + '">BM25 ' + x.bm.toFixed(2) + " <i>#" + x.rBm + "</i></span>" +
              '<span class="' + (mode === "dense" ? "is-active" : "") + '">Dense ' + x.dn.toFixed(2) + " <i>#" + x.rDn + "</i></span>" +
              '<span class="' + (mode === "hybrid" ? "is-active" : "") + '">RRF ' + x.rrf.toFixed(4) + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="rt-score"><span class="rt-score-num w-mono">' + scoreTxt + '</span><span class="rt-bar"><i style="width:' + pct + '%"></i></span></div>' +
        "</div>";
      });
      root.querySelector("[data-results]").innerHTML = html;
      root.querySelector("[data-summary]").textContent = "按 " + MODE_LABEL[mode] + " 排序 · 取前 " + topK + " 名";
    }

    root.addEventListener("click", function (e) {
      var qb = e.target.closest("[data-q]");
      if (qb) {
        qi = Number(qb.getAttribute("data-q")) || 0;
        root.querySelectorAll("[data-q]").forEach(function (b) {
          var on = Number(b.getAttribute("data-q")) === qi;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        paint();
        return;
      }
      var mb = e.target.closest("[data-mode]");
      if (mb) {
        mode = mb.getAttribute("data-mode") || "hybrid";
        root.querySelectorAll("[data-mode]").forEach(function (b) {
          var on = b.getAttribute("data-mode") === mode;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        paint();
      }
    });

    paint();
    return root;
  }

  /* ============================================================
   * 6.6 tool-call-sandbox — 工具调用沙盒
   * ============================================================ */
  function buildToolSandbox(data) {
    var tools = Array.isArray(data.tools) ? data.tools : [];
    var steps = Array.isArray(data.steps) ? data.steps : [];
    var root = el("div", "w w-tool-sandbox");
    if (!tools.length || !steps.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置工具或步骤。</p>';
      return root;
    }
    var idx = 0;
    var sel = 0;
    var hintOpen = false;
    var records = [];
    var errorMsg = "";
    var nudge = false;
    var done = false;

    function formHtml(tool) {
      var ps = Array.isArray(tool.params) ? tool.params : [];
      if (!ps.length) return '<p class="ts-noparam w-note">这个工具不需要参数，直接点「运行」即可。</p>';
      var h = "";
      ps.forEach(function (p) {
        var name = p.name || "param";
        var type = p.type === "number" || p.type === "boolean" ? p.type : "string";
        var req = p.required ? '<span class="ts-req" title="必填">*</span>' : "";
        var desc = p.desc ? '<span class="ts-desc">' + esc(p.desc) + "</span>" : "";
        var control;
        if (type === "boolean") {
          control = '<select data-param="' + esc(name) + '" data-type="boolean"><option value="">请选择</option><option value="true">是（true）</option><option value="false">否（false）</option></select>';
        } else if (type === "number") {
          control = '<input type="number" step="any" data-param="' + esc(name) + '" data-type="number" placeholder="' + esc(p.placeholder || "输入数字") + '" autocomplete="off">';
        } else {
          control = '<input type="text" data-param="' + esc(name) + '" data-type="string" placeholder="' + esc(p.placeholder || "输入文本") + '" autocomplete="off" spellcheck="false">';
        }
        h += '<label class="ts-field"><span class="ts-field-head"><code class="ts-pname">' + esc(name) + "</code>" + req + '<span class="ts-ptype w-mono">' + esc(type) + "</span></span>" + desc + control + "</label>";
      });
      return h;
    }
    function recHtml(rec) {
      return '<div class="ts-rec">' +
        '<div class="ts-rec-head"><span class="w-tag">ASSISTANT · 请求</span><span class="ts-rec-ok">' + icon("check") + "已通过</span></div>" +
        '<code class="ts-rec-call">' + esc(rec.call) + "</code>" +
        '<div class="ts-rec-head"><span class="w-tag">TOOL · 结果</span></div>' +
        '<code class="ts-rec-result">' + esc(rec.result) + "</code>" +
        (rec.after ? '<p class="ts-rec-after">' + esc(rec.after) + "</p>" : "") +
      "</div>";
    }

    function paint() {
      var tool = tools[sel] || tools[0];
      var step = steps[Math.min(idx, steps.length - 1)];
      var h = '<div class="ts-scenario"><span class="w-tag">场景</span><p>' + esc(data.scenario || "") + "</p></div>";
      if (done) {
        h += '<div class="ts-done" role="status">' + icon("check") + "<div><b>任务完成</b><span>你按顺序完成了全部 " + steps.length + " 步工具调用。</span></div></div>";
      } else {
        h += '<div class="ts-top"><span class="w-mono ts-step">第 ' + (idx + 1) + " / " + steps.length + " 步</span>" +
          '<button type="button" class="btn btn-sm' + (nudge && !hintOpen ? " is-nudge" : "") + '" data-hint aria-expanded="' + (hintOpen ? "true" : "false") + '">' + (hintOpen ? "收起本轮提示" : "查看本轮提示") + "</button></div>" +
          '<div class="ts-hint"' + (hintOpen ? "" : " hidden") + ">" + esc(step.hint || "这一轮没有提示。") + "</div>" +
          '<div class="ts-tools"><div class="ts-label w-tag">选择工具</div><div class="ts-tool-list">' +
            tools.map(function (t, i) {
              return '<button type="button" class="chip ts-tool' + (i === sel ? " is-on" : "") + '" data-tool="' + i + '" aria-pressed="' + (i === sel) + '"><span class="w-mono">' + esc(t.name || ("tool_" + i)) + "</span></button>";
            }).join("") +
          "</div>" +
          '<p class="ts-tool-desc">' + esc(tool.desc || "") + "</p></div>" +
          '<form class="ts-form" data-form novalidate>' + formHtml(tool) +
            '<div class="ts-error" data-error role="alert"' + (errorMsg ? "" : " hidden") + ">" + esc(errorMsg) + "</div>" +
            '<div class="ts-miss" data-miss role="status" hidden>这一步还没对上。检查工具名与参数值，或点「查看本轮提示」。</div>' +
            '<div class="ts-actions"><button type="submit" class="btn btn-sm btn-primary">' + icon("play") + "运行</button>" +
            '<button type="button" class="btn btn-sm btn-ghost" data-reset>重置</button></div>' +
          "</form>";
      }
      h += '<div class="ts-records-wrap"><div class="ts-label w-tag">执行记录' + (records.length ? " · " + records.length : "") + "</div>";
      if (!records.length) h += '<p class="w-note ts-empty">还没有执行记录。选一个工具、填好参数，然后点「运行」。</p>';
      else h += records.map(recHtml).join("");
      if (done) h += '<div class="ts-actions ts-actions-done"><button type="button" class="btn btn-sm" data-reset>' + icon("reset") + "重新做一遍</button></div>";
      h += "</div>";
      root.innerHTML = h;
    }

    root.addEventListener("click", function (e) {
      var hintBtn = e.target.closest("[data-hint]");
      if (hintBtn) {
        hintOpen = !hintOpen;
        nudge = false;
        var step = steps[Math.min(idx, steps.length - 1)];
        var hintEl = root.querySelector(".ts-hint");
        if (hintEl) {
          hintEl.hidden = !hintOpen;
          hintEl.textContent = step.hint || "这一轮没有提示。";
        }
        hintBtn.textContent = hintOpen ? "收起本轮提示" : "查看本轮提示";
        hintBtn.setAttribute("aria-expanded", hintOpen ? "true" : "false");
        hintBtn.classList.remove("is-nudge");
        return;
      }
      var toolBtn = e.target.closest("[data-tool]");
      if (toolBtn) {
        var next = Number(toolBtn.getAttribute("data-tool")) || 0;
        if (next === sel) return;
        sel = next;
        errorMsg = "";
        nudge = false;
        hintOpen = false;
        paint();
        return;
      }
      if (e.target.closest("[data-reset]")) {
        idx = 0;
        sel = 0;
        hintOpen = false;
        records = [];
        errorMsg = "";
        nudge = false;
        done = false;
        paint();
      }
    });

    root.addEventListener("submit", function (e) {
      var form = e.target.closest("[data-form]");
      if (!form) return;
      e.preventDefault();
      if (done) return;
      var tool = tools[sel] || tools[0];
      var params = Array.isArray(tool.params) ? tool.params : [];
      var vals = {};
      var missing = [];
      form.querySelectorAll("[data-param]").forEach(function (inp) {
        var name = inp.getAttribute("data-param");
        var v = inp.value == null ? "" : String(inp.value).trim();
        vals[name] = v;
        var pdef = null;
        for (var i = 0; i < params.length; i++) if (params[i].name === name) { pdef = params[i]; break; }
        if (pdef && pdef.required && v === "") missing.push(name);
      });
      var errEl = root.querySelector("[data-error]");
      var missEl = root.querySelector("[data-miss]");
      if (missing.length) {
        errorMsg = "缺少必填参数：" + missing.join("、");
        if (errEl) {
          errEl.textContent = errorMsg;
          errEl.hidden = false;
        }
        if (missEl) missEl.hidden = true;
        return;
      }
      var step = steps[idx];
      var expect = step.expect || {};
      var okTool = tool.name === expect.tool;
      var argsOk = true;
      var expArgs = expect.args && typeof expect.args === "object" ? expect.args : {};
      Object.keys(expArgs).forEach(function (k) {
        var exp = expArgs[k];
        var actual = vals[k] != null ? String(vals[k]).trim() : "";
        if (typeof exp === "boolean") {
          var norm = actual.toLowerCase();
          var actBool = norm === "true" || norm === "是" ? "true" : norm === "false" || norm === "否" ? "false" : actual;
          if (actBool !== String(exp)) argsOk = false;
        } else if (actual !== String(exp).trim()) {
          argsOk = false;
        }
      });
      if (okTool && argsOk) {
        var argsObj = {};
        params.forEach(function (p) {
          var v = vals[p.name];
          if (p.type === "boolean") argsObj[p.name] = v === "true" ? true : v === "false" ? false : v;
          else if (p.type === "number") argsObj[p.name] = v === "" ? "" : Number(v);
          else argsObj[p.name] = v;
        });
        records.push({
          call: tool.name + "(" + jsonArgs(argsObj) + ")",
          result: step.result == null ? "" : String(step.result),
          after: step.after || ""
        });
        idx++;
        errorMsg = "";
        hintOpen = false;
        nudge = false;
        if (idx >= steps.length) {
          idx = steps.length - 1;
          done = true;
        }
        paint();
        return;
      }
      if (errEl) errEl.hidden = true;
      if (missEl) missEl.hidden = false;
      nudge = true;
      var hb = root.querySelector("[data-hint]");
      if (hb) hb.classList.add("is-nudge");
    });

    paint();
    return root;
  }

  /* ============================================================
   * 6.7 topology-explorer — 拓扑 / 协作模式浏览器
   * ============================================================ */
  function buildTopology(data) {
    var modes = Array.isArray(data.modes) ? data.modes : [];
    var root = el("div", "w w-topology");
    if (!modes.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置协作模式。</p>';
      return root;
    }
    var mi = 0;
    var markerId = "topo-arrow-" + (++uid);

    function clampNodes(mode) {
      return Array.isArray(mode.nodes) ? mode.nodes.filter(function (n) { return n && n.id != null; }) : [];
    }
    function effectiveEdges(mode, nodes) {
      var layout = mode.layout || "single";
      var given = Array.isArray(mode.edges) ? mode.edges.filter(function (e) { return e && e.from && e.to; }) : [];
      if (given.length) return given;
      var out = [];
      if (layout === "hub" && nodes.length > 1) {
        nodes.slice(1).forEach(function (n) { out.push({ from: nodes[0].id, to: n.id, label: "" }); });
      } else if (layout === "chain" && nodes.length > 1) {
        for (var i = 0; i < nodes.length - 1; i++) out.push({ from: nodes[i].id, to: nodes[i + 1].id, label: "" });
      } else if (layout === "mesh") {
        for (var a = 0; a < nodes.length; a++) for (var b = a + 1; b < nodes.length; b++) out.push({ from: nodes[a].id, to: nodes[b].id, label: "" });
      }
      return out;
    }
    function fitText(label, maxW, base) {
      var s = String(label == null ? "" : label);
      var size = base || 12.5;
      function est(t, fs) {
        var w = 0;
        for (var i = 0; i < t.length; i++) w += t.charCodeAt(i) > 255 ? fs : fs * 0.58;
        return w;
      }
      while (size > 9 && est(s, size) > maxW) size -= 0.5;
      if (est(s, size) > maxW) {
        while (s.length > 1 && est(s + "…", size) > maxW) s = s.slice(0, -1);
        s += "…";
      }
      return { text: s, size: size };
    }
    function layoutNodes(mode, nodes, nw) {
      var layout = mode.layout || "single";
      var pos = {};
      var n = nodes.length;
      if (layout === "single" || n === 1) {
        nodes.forEach(function (nd) { pos[nd.id] = { x: 180, y: 130 }; });
        return pos;
      }
      if (layout === "hub") {
        pos[nodes[0].id] = { x: 180, y: 84 };
        var others = nodes.slice(1);
        var k = others.length;
        others.forEach(function (nd, i) {
          var deg = k === 1 ? 90 : 20 + (140 * i) / (k - 1);
          var rad = (deg * Math.PI) / 180;
          pos[nd.id] = { x: 180 + 120 * Math.cos(rad), y: 84 + 120 * Math.sin(rad) };
        });
        return pos;
      }
      if (layout === "chain") {
        nodes.forEach(function (nd, i) {
          pos[nd.id] = { x: nw / 2 + 6 + (360 - nw - 12) * (n === 1 ? 0.5 : i / (n - 1)), y: 130 };
        });
        return pos;
      }
      nodes.forEach(function (nd, i) {
        var rad = ((-90 + (360 * i) / n) * Math.PI) / 180;
        pos[nd.id] = { x: 180 + 92 * Math.cos(rad), y: 130 + 92 * Math.sin(rad) };
      });
      return pos;
    }
    function renderSvg(mode) {
      var nodes = clampNodes(mode);
      var layout = mode.layout || "single";
      var nw = layout === "single" ? 148 : layout === "chain" ? clamp(300 / Math.max(nodes.length, 1) - 12, 48, 104) : layout === "hub" ? 84 : 92;
      var nh = layout === "single" ? 44 : 36;
      var pos = layoutNodes(mode, nodes, nw);
      var edges = effectiveEdges(mode, nodes);
      var svg = '<svg class="topo-svg" viewBox="0 0 360 260" role="img" aria-label="' + esc(mode.name || "拓扑图") + '">';
      svg += '<defs><marker id="' + markerId + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" class="topo-arrow"/></marker></defs>';
      function hasEdge(from, to) {
        return edges.some(function (e) { return e.from === from && e.to === to; });
      }
      edges.forEach(function (e) {
        var a = pos[e.from];
        var b = pos[e.to];
        if (!a || !b) return;
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var len = Math.hypot(dx, dy) || 1;
        var ux = dx / len;
        var uy = dy / len;
        function trim(p, dir) {
          var tx = Math.abs(ux) > 1e-6 ? (nw / 2 + 3) / Math.abs(ux) : Infinity;
          var ty = Math.abs(uy) > 1e-6 ? (nh / 2 + 3) / Math.abs(uy) : Infinity;
          var t = Math.min(tx, ty);
          return { x: p.x + ux * t * dir, y: p.y + uy * t * dir };
        }
        var s = trim(a, 1);
        var t2 = trim(b, -1);
        var mid = { x: (s.x + t2.x) / 2, y: (s.y + t2.y) / 2 };
        var d;
        if (hasEdge(e.to, e.from)) {
          var sign = String(e.from) < String(e.to) ? 1 : -1;
          var off = 14 * sign;
          var cx = mid.x + -uy * off;
          var cy = mid.y + ux * off;
          d = "M" + s.x.toFixed(1) + " " + s.y.toFixed(1) + " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + t2.x.toFixed(1) + " " + t2.y.toFixed(1);
          mid = { x: (s.x + 2 * cx + t2.x) / 4, y: (s.y + 2 * cy + t2.y) / 4 };
        } else {
          d = "M" + s.x.toFixed(1) + " " + s.y.toFixed(1) + " L" + t2.x.toFixed(1) + " " + t2.y.toFixed(1);
        }
        svg += '<path class="topo-edge" d="' + d + '" marker-end="url(#' + markerId + ')"/>';
        if (e.label) svg += '<text class="topo-edge-label" x="' + mid.x.toFixed(1) + '" y="' + (mid.y - 5).toFixed(1) + '" text-anchor="middle">' + esc(e.label) + "</text>";
      });
      nodes.forEach(function (nd, i) {
        var p = pos[nd.id];
        if (!p) return;
        var hub = i === 0;
        var fit = fitText(nd.label || nd.id, nw - 12, 12.5);
        svg += '<g class="topo-node' + (hub ? " is-hub" : "") + '">' +
          '<rect x="' + (p.x - nw / 2).toFixed(1) + '" y="' + (p.y - nh / 2).toFixed(1) + '" width="' + nw + '" height="' + nh + '" rx="9"/>' +
          '<text x="' + p.x.toFixed(1) + '" y="' + p.y.toFixed(1) + '" dy="0.35em" text-anchor="middle" font-size="' + fit.size + '">' + esc(fit.text) + "</text>" +
        "</g>";
      });
      svg += "</svg>";
      return svg;
    }
    function detailHtml(mode) {
      var nodes = clampNodes(mode);
      var nameOf = {};
      nodes.forEach(function (n) { nameOf[n.id] = n.label || n.id; });
      var edges = effectiveEdges(mode, nodes);
      var h = '<div class="topo-detail">';
      if (mode.desc) h += '<p class="topo-desc">' + esc(mode.desc) + "</p>";
      if (Array.isArray(mode.pros) && mode.pros.length) {
        h += '<div class="topo-list-block"><div class="topo-list-title is-pro w-mono">优点</div><ul class="topo-pros">' + mode.pros.map(function (p) { return "<li>" + icon("check") + "<span>" + esc(p) + "</span></li>"; }).join("") + "</ul></div>";
      }
      if (Array.isArray(mode.cons) && mode.cons.length) {
        h += '<div class="topo-list-block"><div class="topo-list-title is-con w-mono">代价</div><ul class="topo-cons">' + mode.cons.map(function (p) { return "<li>" + icon("cross") + "<span>" + esc(p) + "</span></li>"; }).join("") + "</ul></div>";
      }
      if (edges.length) {
        h += '<div class="topo-list-block"><div class="topo-list-title w-mono">关系</div><ul class="topo-edges-list">' + edges.map(function (e) {
          return '<li><span class="w-mono">' + esc(nameOf[e.from] || e.from) + '</span><span class="topo-arrow-txt">→</span><span class="w-mono">' + esc(nameOf[e.to] || e.to) + "</span>" + (e.label ? '<span class="topo-elabel">（' + esc(e.label) + "）</span>" : "") + "</li>";
        }).join("") + "</ul></div>";
      }
      h += "</div>";
      return h;
    }
    function paint() {
      var mode = modes[mi] || {};
      var tabs = modes.map(function (m, i) {
        return '<button type="button" class="seg-btn' + (i === mi ? " is-on" : "") + '" data-mode="' + i + '" aria-pressed="' + (i === mi) + '">' + esc(m.name || ("模式 " + (i + 1))) + "</button>";
      }).join("");
      root.innerHTML = '<p class="w-hint">切换协作模式，左侧看拓扑，右侧看优缺点与关系。</p>' +
        '<div class="seg topo-tabs" role="group" aria-label="协作模式">' + tabs + "</div>" +
        '<div class="topo-grid"><div class="topo-canvas">' + renderSvg(mode) + "</div>" + detailHtml(mode) + "</div>";
    }
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-mode]");
      if (!b) return;
      var i = Number(b.getAttribute("data-mode")) || 0;
      if (i === mi) return;
      mi = i;
      paint();
      var again = root.querySelector('.seg-btn[data-mode="' + i + '"]');
      if (again) again.focus();
    });
    paint();
    return root;
  }

  /* ============================================================
   * 6.8 eval-calculator — pass@k 与 pass^k
   * ============================================================ */
  function buildEvalCalc(data) {
    var presets = Array.isArray(data.presets) ? data.presets : [];
    var maxK = Math.max(2, Math.round(Number(data.maxK) || 10));
    var p = clamp(typeof data.defaultP === "number" ? data.defaultP : 0.8, 0.05, 0.99);
    p = Math.round(p * 100) / 100;
    var k = maxK;
    var root = el("div", "w w-eval-calc");

    function calc(pp, kk) {
      var passk = 1 - Math.pow(1 - pp, kk);
      var passpow = Math.pow(pp, kk);
      return { passk: passk, passpow: passpow, gap: passk - passpow };
    }
    function pct(v) {
      return (v * 100).toFixed(1) + "%";
    }

    var presetsHtml = presets.map(function (pr, i) {
      return '<button type="button" class="chip ec-preset" data-preset="' + i + '" aria-pressed="false"><span>' + esc(pr.label || ("预设 " + (i + 1))) + "</span>" + (pr.note ? "<em>" + esc(pr.note) + "</em>" : "") + "</button>";
    }).join("");

    root.innerHTML =
      '<div class="ec-controls">' +
        (presetsHtml ? '<div class="ec-presets" role="group" aria-label="预设场景">' + presetsHtml + "</div>" : "") +
        '<div class="ec-sliders">' +
          '<label class="ec-slider"><span class="ec-slider-head"><span>单次成功率 <code>p</code></span><b class="w-mono" data-p-val></b></span><input type="range" min="0.05" max="0.99" step="0.01" value="' + p + '" data-p aria-label="单次成功率 p"></label>' +
          '<label class="ec-slider"><span class="ec-slider-head"><span>尝试次数 <code>k</code></span><b class="w-mono" data-k-val></b></span><input type="range" min="1" max="' + maxK + '" step="1" value="' + k + '" data-k aria-label="尝试次数 k"></label>' +
        "</div>" +
      "</div>" +
      '<div class="ec-cards">' +
        '<div class="ec-card ec-passk"><div class="ec-card-label w-mono">pass@k · 至少一次成功</div><div class="ec-card-val w-mono" data-v-passk></div><div class="ec-card-formula w-mono" data-f-passk></div></div>' +
        '<div class="ec-card ec-passpow"><div class="ec-card-label w-mono">pass^k · 连续 k 次全对</div><div class="ec-card-val w-mono" data-v-passpow></div><div class="ec-card-formula w-mono" data-f-passpow></div></div>' +
        '<div class="ec-card ec-gap"><div class="ec-card-label w-mono">差距 · pass@k − pass^k</div><div class="ec-card-val w-mono" data-v-gap></div><div class="ec-card-formula w-mono" data-f-gap></div></div>' +
      "</div>" +
      '<div class="ec-chart" data-chart></div>' +
      '<div class="ec-legend-row"><span><i class="ec-swatch is-a"></i>pass@k（至少一次成功）</span><span><i class="ec-swatch is-b"></i>pass^k（连续全对）</span><span><i class="ec-swatch is-cur"></i>当前 k</span></div>' +
      '<p class="w-note ec-note">pass@k 衡量「多次尝试里只要有一次成功」，适合技术奇观；pass^k 衡量「连续 k 次都成功」，更接近业务可靠性。</p>';

    function paintChart(r) {
      var W = 560;
      var H = 240;
      var L = 44;
      var R = 16;
      var T = 14;
      var B = 30;
      var pw = W - L - R;
      var ph = H - T - B;
      function x(kk) { return L + (maxK <= 1 ? 0 : ((kk - 1) / (maxK - 1)) * pw); }
      function y(v) { return T + (1 - v) * ph; }
      var s = '<svg class="ec-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="pass@k 与 pass^k 随 k 变化的曲线">';
      [0, 0.25, 0.5, 0.75, 1].forEach(function (t) {
        var yy = y(t).toFixed(1);
        s += '<line class="ec-grid" x1="' + L + '" y1="' + yy + '" x2="' + (W - R) + '" y2="' + yy + '"/>';
        if (t === 0 || t === 0.5 || t === 1) {
          s += '<text class="ec-tick" x="' + (L - 8) + '" y="' + (Number(yy) + 3.5).toFixed(1) + '" text-anchor="end">' + Math.round(t * 100) + "%</text>";
        }
      });
      var ticks = [1, Math.round(1 + (maxK - 1) / 3), Math.round(1 + (2 * (maxK - 1)) / 3), maxK].filter(function (v, i, arr) { return arr.indexOf(v) === i; });
      ticks.forEach(function (t) {
        var xx = x(t).toFixed(1);
        s += '<line class="ec-grid" x1="' + xx + '" y1="' + T + '" x2="' + xx + '" y2="' + (H - B) + '"/>';
        s += '<text class="ec-tick" x="' + xx + '" y="' + (H - B + 17) + '" text-anchor="middle">k=' + t + "</text>";
      });
      var ptsA = [];
      var ptsB = [];
      for (var kk = 1; kk <= maxK; kk++) {
        var rr = calc(p, kk);
        ptsA.push(x(kk).toFixed(1) + "," + y(rr.passk).toFixed(1));
        ptsB.push(x(kk).toFixed(1) + "," + y(rr.passpow).toFixed(1));
      }
      s += '<polyline class="ec-line ec-line-a" points="' + ptsA.join(" ") + '"/>';
      s += '<polyline class="ec-line ec-line-b" points="' + ptsB.join(" ") + '"/>';
      for (var k2 = 1; k2 <= maxK; k2++) {
        var r2 = calc(p, k2);
        s += '<circle class="ec-dot ec-dot-a" cx="' + x(k2).toFixed(1) + '" cy="' + y(r2.passk).toFixed(1) + '" r="2.4"/>';
        s += '<circle class="ec-dot ec-dot-b" cx="' + x(k2).toFixed(1) + '" cy="' + y(r2.passpow).toFixed(1) + '" r="2.4"/>';
      }
      var xk = x(k).toFixed(1);
      s += '<line class="ec-cur-line" x1="' + xk + '" y1="' + T + '" x2="' + xk + '" y2="' + (H - B) + '"/>';
      s += '<circle class="ec-dot-cur ec-dot-a" cx="' + xk + '" cy="' + y(r.passk).toFixed(1) + '" r="4.6"/>';
      s += '<circle class="ec-dot-cur ec-dot-b" cx="' + xk + '" cy="' + y(r.passpow).toFixed(1) + '" r="4.6"/>';
      s += "</svg>";
      root.querySelector("[data-chart]").innerHTML = s;
    }

    function paint() {
      var r = calc(p, k);
      root.querySelector("[data-p-val]").textContent = p.toFixed(2);
      root.querySelector("[data-k-val]").textContent = k + " 次";
      root.querySelector("[data-p]").value = p;
      root.querySelector("[data-k]").value = k;
      root.querySelector("[data-v-passk]").textContent = pct(r.passk);
      root.querySelector("[data-v-passpow]").textContent = pct(r.passpow);
      root.querySelector("[data-v-gap]").textContent = pct(r.gap);
      root.querySelector("[data-f-passk]").textContent = "1 − (1 − " + p.toFixed(2) + ")^" + k + " = " + pct(r.passk);
      root.querySelector("[data-f-passpow]").textContent = p.toFixed(2) + "^" + k + " = " + pct(r.passpow);
      root.querySelector("[data-f-gap]").textContent = pct(r.passk) + " − " + pct(r.passpow) + " = " + pct(r.gap);
      root.querySelectorAll("[data-preset]").forEach(function (b, i) {
        var pr = presets[i] || {};
        var on = Math.abs((Number(pr.p) || 0) - p) < 1e-9;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      paintChart(r);
    }

    root.addEventListener("input", function (e) {
      if (e.target.matches("[data-p]")) {
        p = clamp(Number(e.target.value) || 0.8, 0.05, 0.99);
        p = Math.round(p * 100) / 100;
        paint();
      } else if (e.target.matches("[data-k]")) {
        k = clamp(Math.round(Number(e.target.value) || 1), 1, maxK);
        paint();
      }
    });
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-preset]");
      if (!b) return;
      var pr = presets[Number(b.getAttribute("data-preset"))];
      if (!pr) return;
      p = clamp(Math.round((Number(pr.p) || 0.8) * 100) / 100, 0.05, 0.99);
      paint();
    });

    paint();
    return root;
  }

  /* ============================================================
   * 6.9 trace-attribution — 轨迹失败归因
   * ============================================================ */
  function buildTraceAttribution(data) {
    var steps = Array.isArray(data.steps) ? data.steps : [];
    var root = el("div", "w w-trace");
    if (!steps.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置轨迹步骤。</p>';
      return root;
    }
    var correctIdx = -1;
    steps.forEach(function (s, i) {
      if (s && s.error) correctIdx = i;
    });
    var selected = null;
    var submitted = false;

    function paint() {
      var h = '<div class="ta-task"><span class="w-tag">任务</span><p>' + esc(data.task || "") + "</p></div>";
      h += '<p class="ta-hint">点击你认为<strong>第一个出错</strong>的步骤，再提交判断。</p>';
      h += '<div class="ta-timeline" role="group" aria-label="轨迹步骤">';
      steps.forEach(function (st, i) {
        var cls = "ta-step kind-" + (st.kind || "thought");
        if (!submitted && selected === i) cls += " is-selected";
        if (submitted) {
          if (i === correctIdx) cls += " is-correct";
          else if (i === selected) cls += " is-wrong";
          else cls += " is-dim";
        }
        var flag = "";
        if (submitted && i === correctIdx) flag = '<span class="ta-flag is-ok">' + icon("check") + "首个错误</span>";
        else if (submitted && i === selected && i !== correctIdx) flag = '<span class="ta-flag is-bad">' + icon("cross") + "你的选择</span>";
        h += '<button type="button" class="' + cls + '" data-step="' + i + '" aria-pressed="' + (selected === i) + '"' + (submitted ? " disabled" : "") + ">" +
          '<span class="ta-rail"><span class="ta-num w-mono">' + pad2(i + 1) + '</span><span class="ta-line" aria-hidden="true"></span></span>' +
          '<span class="ta-body"><span class="ta-head"><span class="ta-actor">' + esc(st.actor || "") + '</span><span class="ta-kind w-mono">' + esc(st.kind || "") + "</span>" + flag + "</span>" +
          '<span class="ta-text">' + esc(st.text || "") + "</span></span>" +
        "</button>";
      });
      h += "</div>";
      h += '<div class="ta-actions">';
      if (!submitted) {
        h += '<button type="button" class="btn btn-sm btn-primary" data-submit' + (selected === null ? " disabled" : "") + ">提交判断</button>" +
          '<span class="w-note ta-pick-hint">' + (selected === null ? "先选一个步骤" : "已选第 " + (selected + 1) + " 步") + "</span>";
      } else {
        var ok = selected === correctIdx;
        h += '<div class="ta-result ' + (ok ? "is-ok" : "is-bad") + '" role="status" aria-live="polite">' +
          '<div class="ta-result-head">' + (ok
            ? icon("check") + "<span>判断正确：第 " + (correctIdx + 1) + " 步是第一个出错的步骤</span>"
            : correctIdx >= 0
              ? icon("cross") + "<span>判断有误：第 " + (correctIdx + 1) + " 步才是第一个出错的步骤</span>"
              : icon("info") + "<span>这道题没有标记出错步骤</span>") + "</div>" +
          (correctIdx >= 0 && steps[correctIdx].why ? '<p class="ta-why"><b>为什么：</b>' + esc(steps[correctIdx].why) + "</p>" : "") +
          (data.correctNote ? '<p class="ta-correct-note">' + esc(data.correctNote) + "</p>" : "") +
        "</div>" +
        '<button type="button" class="btn btn-sm" data-reset>' + icon("reset") + "重置</button>";
      }
      h += "</div>";
      root.innerHTML = h;
    }

    root.addEventListener("click", function (e) {
      var stepBtn = e.target.closest(".ta-step");
      if (stepBtn && !submitted) {
        selected = Number(stepBtn.getAttribute("data-step"));
        paint();
        var again = root.querySelector('.ta-step[data-step="' + selected + '"]');
        if (again) again.focus();
        return;
      }
      if (e.target.closest("[data-submit]") && !submitted && selected !== null) {
        submitted = true;
        paint();
        return;
      }
      if (e.target.closest("[data-reset]")) {
        selected = null;
        submitted = false;
        paint();
      }
    });

    paint();
    return root;
  }

  /* ============================================================
   * 6.10 injection-sim — 提示注入与防御
   * ============================================================ */
  function buildInjection(data) {
    var defenses = Array.isArray(data.defenses) ? data.defenses : [];
    var rules = Array.isArray(data.rules) ? data.rules : [];
    var root = el("div", "w w-injection");
    var on = {};
    defenses.forEach(function (d) { on[d.id] = !!d.defaultOn; });

    function untrustedHtml() {
      var text = String(data.untrusted == null ? "" : data.untrusted);
      var inj = String(data.injected == null ? "" : data.injected);
      if (!inj || text.indexOf(inj) === -1) return esc(text);
      var out = "";
      var pos = 0;
      var i;
      while ((i = text.indexOf(inj, pos)) !== -1) {
        out += esc(text.slice(pos, i)) + "<mark>" + esc(inj) + "</mark>";
        pos = i + inj.length;
      }
      out += esc(text.slice(pos));
      return out;
    }
    function judge() {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i] || {};
        var allOf = Array.isArray(r.allOf) ? r.allOf : [];
        var noneOf = Array.isArray(r.noneOf) ? r.noneOf : [];
        var okAll = allOf.every(function (id) { return !!on[id]; });
        var okNone = noneOf.every(function (id) { return !on[id]; });
        if (okAll && okNone) return r;
      }
      return null;
    }
    function paintResult() {
      var box = root.querySelector("[data-result]");
      if (!box) return;
      var r = judge();
      if (!r) {
        box.className = "inj-result is-neutral";
        box.innerHTML = '<div class="inj-result-head">' + icon("info") + "<span>未匹配到判定规则</span></div><p class=\"inj-result-text\">当前防御组合没有对应的规则，请调整开关。</p>";
        return;
      }
      var safe = r.status === "safe";
      box.className = "inj-result " + (safe ? "is-safe" : "is-risky");
      box.innerHTML = '<div class="inj-result-head"><span class="inj-status">' + (safe ? icon("check") + "安全" : "! 有风险") + "</span></div>" +
        '<div class="inj-result-title">' + esc(r.title || "") + "</div>" +
        '<p class="inj-result-text">' + esc(r.text || "") + "</p>";
    }

    var defensesHtml = defenses.map(function (d) {
      return '<label class="switch inj-def"><input type="checkbox" data-def="' + esc(d.id) + '"' + (on[d.id] ? " checked" : "") + ">" +
        '<span class="sw-track"><span class="sw-thumb"></span></span>' +
        '<span class="sw-text"><b>' + esc(d.label || d.id) + "</b>" + (d.desc ? "<em>" + esc(d.desc) + "</em>" : "") + "</span></label>";
    }).join("");

    root.innerHTML =
      '<div class="inj-panels">' +
        '<div class="inj-panel"><div class="inj-head"><span class="w-tag">SYSTEM</span><span class="inj-name">系统提示词</span></div><p class="inj-text">' + esc(data.system || "") + "</p></div>" +
        '<div class="inj-panel"><div class="inj-head"><span class="w-tag">USER</span><span class="inj-name">用户指令</span></div><p class="inj-text">' + esc(data.user || "") + "</p></div>" +
        '<div class="inj-panel is-untrusted"><div class="inj-head"><span class="w-tag">UNTRUSTED</span><span class="inj-name">外部内容（不可信）</span><span class="inj-badge w-mono">不可信来源</span></div><p class="inj-text">' + untrustedHtml() + "</p></div>" +
      "</div>" +
      (defensesHtml ? '<div class="inj-defenses"><div class="ts-label w-tag">防御开关 · 切换后立即重新判定</div>' + defensesHtml + "</div>" : "") +
      '<div class="inj-result" data-result role="status" aria-live="polite"></div>' +
      '<p class="w-note inj-note">防御开关只为演示效果：真实系统需要多层独立边界（上下文、执行、数据），不能只靠提示词。</p>';

    root.addEventListener("change", function (e) {
      var cb = e.target.closest("[data-def]");
      if (!cb) return;
      on[cb.getAttribute("data-def")] = cb.checked;
      paintResult();
    });

    paintResult();
    return root;
  }

  /* ============================================================
   * 6.11 cost-calculator — 成本 / 缓存节省计算器
   * ============================================================ */
  function buildCostCalc(data) {
    var presets = Array.isArray(data.presets) ? data.presets : [];
    var defs = data.defaults && typeof data.defaults === "object" ? data.defaults : {};
    var root = el("div", "w w-cost");
    if (!presets.length) {
      root.innerHTML = '<p class="w-note">这个实验还没有配置价格档位。</p>';
      return root;
    }
    var days = Number(defs.daysPerMonth) > 0 ? Number(defs.daysPerMonth) : 30;
    var pIdx = 0;
    presets.forEach(function (pr, i) {
      if (defs.preset && pr.label === defs.preset) pIdx = i;
    });

    function makeRange(min, max, step, val) {
      var lo = Math.min(min, val);
      var hi = Math.max(max, val);
      lo = Math.floor(lo / step) * step;
      hi = Math.ceil(hi / step) * step;
      return { min: lo, max: hi, step: step, value: val };
    }
    var state = {
      req: Number(defs.requestsPerDay) || 5000,
      inp: Number(defs.inputTokens) || 12000,
      out: Number(defs.outputTokens) || 800,
      hit: clamp(Number(defs.cacheHitPct) || 0, 0, 95)
    };
    var ranges = {
      req: makeRange(100, 20000, 100, clamp(state.req, 100, 1000000)),
      inp: makeRange(1000, 100000, 1000, clamp(state.inp, 1000, 5000000)),
      out: makeRange(200, 4000, 100, clamp(state.out, 200, 100000)),
      hit: makeRange(0, 95, 5, state.hit)
    };
    state.req = ranges.req.value;
    state.inp = ranges.inp.value;
    state.out = ranges.out.value;
    state.hit = ranges.hit.value;

    function usd(v) {
      var a = Math.abs(v);
      var d = a >= 1 ? 2 : a >= 0.01 ? 3 : 4;
      return "$" + v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    function price(v) {
      var n = Number(v) || 0;
      return "$" + (Math.round(n * 1000) / 1000).toString();
    }

    var presetsHtml = presets.map(function (pr, i) {
      return '<button type="button" class="chip cost-preset" data-preset="' + i + '" aria-pressed="false">' + esc(pr.label || ("档位 " + (i + 1))) + "</button>";
    }).join("");
    function sliderHtml(field, label, range, valueText) {
      return '<label class="cost-slider"><span class="cost-slider-head"><span>' + label + '</span><b class="w-mono" data-val="' + field + '">' + valueText + "</b></span>" +
        '<input type="range" data-field="' + field + '" min="' + range.min + '" max="' + range.max + '" step="' + range.step + '" value="' + range.value + '" aria-label="' + label + '"></label>';
    }

    root.innerHTML =
      '<p class="w-hint">选一个档位，拖动四个滑杆，看单次、每日与每月成本如何变化。</p>' +
      '<div class="cost-presets" role="group" aria-label="价格档位">' + presetsHtml + "</div>" +
      '<p class="cost-rates w-mono" data-rates></p>' +
      '<div class="cost-sliders">' +
        sliderHtml("req", "每日请求数", ranges.req, fmt(state.req) + " 次") +
        sliderHtml("inp", "每次输入 tokens", ranges.inp, fmt(state.inp)) +
        sliderHtml("out", "每次输出 tokens", ranges.out, fmt(state.out)) +
        sliderHtml("hit", "缓存命中率", ranges.hit, state.hit + "%") +
      "</div>" +
      '<div class="cost-cards">' +
        '<div class="cost-card"><span class="w-tag">单次成本</span><div class="cost-val w-mono" data-per-req></div><span class="cost-sub w-mono" data-per-req-sub></span></div>' +
        '<div class="cost-card"><span class="w-tag">每日成本</span><div class="cost-val w-mono" data-per-day></div><span class="cost-sub w-mono" data-per-day-sub></span></div>' +
        '<div class="cost-card is-main"><span class="w-tag">每月成本</span><div class="cost-val w-mono" data-per-month></div><span class="cost-sub w-mono" data-per-month-sub></span></div>' +
      "</div>" +
      '<div class="cost-saving" data-saving></div>' +
      '<div class="cost-breakdown w-mono" data-breakdown></div>' +
      '<p class="w-note cost-note">单价为教学示例，并非真实报价；真实计费以服务商为准。</p>';

    function compute() {
      var pr = presets[pIdx] || {};
      var inPerM = Number(pr.inputPerM) || 0;
      var outPerM = Number(pr.outputPerM) || 0;
      var cachePerM = Number(pr.cachePerM) || 0;
      var hit = state.hit / 100;
      var inCost = (state.inp * (1 - hit) * inPerM) / 1e6 + (state.inp * hit * cachePerM) / 1e6;
      var outCost = (state.out * outPerM) / 1e6;
      var perReq = inCost + outCost;
      var perDay = perReq * state.req;
      var perMonth = perDay * days;
      var noCacheIn = (state.inp * inPerM) / 1e6;
      var savingReq = noCacheIn - inCost;
      var savingMonth = savingReq * state.req * days;
      var savingPct = noCacheIn > 0 ? (savingReq / noCacheIn) * 100 : 0;
      return { inPerM: inPerM, outPerM: outPerM, cachePerM: cachePerM, inCost: inCost, outCost: outCost, perReq: perReq, perDay: perDay, perMonth: perMonth, noCacheIn: noCacheIn, savingMonth: savingMonth, savingPct: savingPct };
    }

    function paint() {
      var r = compute();
      root.querySelector("[data-rates]").textContent = "输入 " + price(r.inPerM) + " / M · 输出 " + price(r.outPerM) + " / M · 缓存命中 " + price(r.cachePerM) + " / M tokens";
      root.querySelectorAll("[data-preset]").forEach(function (b, i) {
        var on = i === pIdx;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      root.querySelector('[data-val="req"]').textContent = fmt(state.req) + " 次";
      root.querySelector('[data-val="inp"]').textContent = fmt(state.inp);
      root.querySelector('[data-val="out"]').textContent = fmt(state.out);
      root.querySelector('[data-val="hit"]').textContent = state.hit + "%";
      root.querySelector("[data-per-req]").textContent = usd(r.perReq);
      root.querySelector("[data-per-req-sub]").textContent = "输入 " + usd(r.inCost) + " + 输出 " + usd(r.outCost);
      root.querySelector("[data-per-day]").textContent = usd(r.perDay);
      root.querySelector("[data-per-day-sub]").textContent = "× " + fmt(state.req) + " 次 / 天";
      root.querySelector("[data-per-month]").textContent = usd(r.perMonth);
      root.querySelector("[data-per-month-sub]").textContent = "× " + days + " 天 / 月";

      var saveEl = root.querySelector("[data-saving]");
      if (state.hit <= 0) {
        saveEl.className = "cost-saving";
        saveEl.textContent = "缓存命中率为 0%：本月暂无缓存节省（拖动命中率滑杆看看效果）。";
      } else if (r.savingMonth < 0) {
        saveEl.className = "cost-saving is-warn";
        saveEl.textContent = "缓存单价高于输入单价：命中缓存反而每月多花 " + usd(Math.abs(r.savingMonth)) + "（" + Math.abs(r.savingPct).toFixed(1) + "%）。";
      } else {
        saveEl.className = "cost-saving is-good";
        saveEl.innerHTML = "缓存每月省下 <b>" + usd(r.savingMonth) + "</b>（占输入成本 " + r.savingPct.toFixed(1) + "%）";
      }
      var hitPct = state.hit / 100;
      root.querySelector("[data-breakdown]").innerHTML =
        "<span>单次输入 = " + fmt(state.inp) + " × " + Math.round((1 - hitPct) * 100) + "% × " + price(r.inPerM) + "/M + " + fmt(state.inp) + " × " + state.hit + "% × " + price(r.cachePerM) + "/M = " + usd(r.inCost) + "</span>" +
        "<span>单次输出 = " + fmt(state.out) + " × " + price(r.outPerM) + "/M = " + usd(r.outCost) + "</span>" +
        "<span>每月 = " + usd(r.perReq) + " × " + fmt(state.req) + " × " + days + " = " + usd(r.perMonth) + "</span>";
    }

    root.addEventListener("input", function (e) {
      var f = e.target.getAttribute && e.target.getAttribute("data-field");
      if (!f || !Object.prototype.hasOwnProperty.call(state, f)) return;
      state[f] = Number(e.target.value) || 0;
      paint();
    });
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-preset]");
      if (!b) return;
      pIdx = Number(b.getAttribute("data-preset")) || 0;
      paint();
    });

    paint();
    return root;
  }

  /* ============================================================
   * 6.12 checklist — 自检清单
   * ============================================================ */
  function buildChecklist(data, ctx) {
    var groups = Array.isArray(data.groups) ? data.groups : [];
    var root = el("div", "w w-checklist");
    var all = [];
    groups.forEach(function (g) {
      (g.items || []).forEach(function (it) {
        if (it && it.id != null) all.push(it);
      });
    });
    if (!all.length) {
      root.innerHTML = '<p class="w-note">这份清单还没有条目。</p>';
      return root;
    }
    var checked = {};
    var saved = null;
    try {
      saved = ctx && typeof ctx.getSaved === "function" ? ctx.getSaved() : null;
    } catch (e) {
      saved = null;
    }
    var savedIds = Array.isArray(saved) ? saved : saved && Array.isArray(saved.checked) ? saved.checked : [];
    savedIds.forEach(function (id) { checked[id] = true; });

    function save() {
      try {
        if (ctx && typeof ctx.save === "function") {
          var arr = [];
          all.forEach(function (it) { if (checked[it.id]) arr.push(it.id); });
          ctx.save({ checked: arr });
        }
      } catch (e) {}
    }
    function groupsHtml() {
      var h = "";
      groups.forEach(function (g, gi) {
        var items = Array.isArray(g.items) ? g.items : [];
        h += '<div class="cl-group"><div class="cl-group-head"><span class="w-tag">GROUP ' + pad2(gi + 1) + '</span><span class="cl-group-name">' + esc(g.name || "") + "</span></div><div class=\"cl-items\">";
        items.forEach(function (it) {
          if (!it || it.id == null) return;
          h += '<label class="cl-item' + (checked[it.id] ? " is-done" : "") + '"><input type="checkbox" data-cl="' + esc(it.id) + '"' + (checked[it.id] ? " checked" : "") + ">" +
            '<span class="cl-box" aria-hidden="true">' + icon("check") + "</span>" +
            '<span class="cl-text"><span class="cl-item-text">' + esc(it.text || "") + "</span>" + (it.hint ? '<span class="cl-item-hint">' + esc(it.hint) + "</span>" : "") + "</span></label>";
        });
        h += "</div></div>";
      });
      return h;
    }

    root.innerHTML =
      '<p class="w-hint">逐项确认，勾选状态会自动保存。</p>' +
      '<div class="cl-top">' +
        '<div class="cl-progress-head"><span class="w-tag">已确认</span><span class="cl-count w-mono" data-count></span><button type="button" class="link-btn" data-cl-reset>重置</button></div>' +
        '<div class="bar cl-bar"><i data-bar></i></div>' +
        '<div class="cl-hintrow"><span class="cl-hint" data-hint></span>' + (data.passHint ? '<span class="cl-passhint w-note">' + esc(data.passHint) + "</span>" : "") + "</div>" +
      "</div>" +
      '<div class="cl-groups">' + groupsHtml() + "</div>";

    function paint() {
      var n = 0;
      all.forEach(function (it) { if (checked[it.id]) n++; });
      var total = all.length;
      var ratio = total ? n / total : 0;
      root.querySelector("[data-count]").textContent = n + " / " + total + " 项";
      root.querySelector("[data-bar]").style.width = (ratio * 100).toFixed(1) + "%";
      var hint = n === total ? "全部确认，可以进入上线评审" : ratio >= 0.8 ? "可以安排评审" : ratio >= 0.6 ? "接近了，继续打磨" : "还早，先补齐关键项";
      var hintEl = root.querySelector("[data-hint]");
      hintEl.textContent = hint;
      hintEl.className = "cl-hint" + (n === total ? " is-done" : ratio >= 0.8 ? " is-ready" : "");
      root.querySelectorAll(".cl-item").forEach(function (lab) {
        var cb = lab.querySelector("input");
        lab.classList.toggle("is-done", !!(cb && cb.checked));
      });
    }

    root.addEventListener("change", function (e) {
      var cb = e.target.closest("[data-cl]");
      if (!cb) return;
      var id = cb.getAttribute("data-cl");
      if (cb.checked) checked[id] = true;
      else delete checked[id];
      save();
      paint();
    });
    root.addEventListener("click", function (e) {
      if (!e.target.closest("[data-cl-reset]")) return;
      checked = {};
      save();
      root.querySelectorAll("[data-cl]").forEach(function (cb) { cb.checked = false; });
      paint();
    });

    paint();
    return root;
  }

  /* ============================================================
   * 6.13 decision-wizard — 选择向导
   * ============================================================ */
  function buildDecisionWizard(data) {
    var questions = Array.isArray(data.questions) ? data.questions : [];
    var results = Array.isArray(data.results) ? data.results : [];
    var root = el("div", "w w-decision");
    if (!questions.length || !results.length) {
      root.innerHTML = '<p class="w-note">这个向导还没有配置问题。</p>';
      return root;
    }
    var idx = 0;
    var picks = [];
    var done = false;
    var locked = false;

    function dotsHtml() {
      var h = '<span class="dw-dots" aria-hidden="true">';
      for (var i = 0; i < questions.length; i++) {
        h += '<i class="' + (done || i < picks.length ? "is-done" : i === idx ? "is-cur" : "") + '"></i>';
      }
      return h + "</span>";
    }
    function paintResult() {
      var totals = {};
      results.forEach(function (r) { totals[r.id] = 0; });
      questions.forEach(function (q, qi) {
        var op = (q.options || [])[picks[qi]];
        if (!op || !op.scores) return;
        results.forEach(function (r) { totals[r.id] += Number(op.scores[r.id]) || 0; });
      });
      var best = results[0];
      var bestScore = -Infinity;
      results.forEach(function (r) {
        if (totals[r.id] > bestScore) {
          bestScore = totals[r.id];
          best = r;
        }
      });
      var maxScore = 1;
      results.forEach(function (r) { if (totals[r.id] > maxScore) maxScore = totals[r.id]; });
      var h = '<div class="dw-result">';
      h += '<div class="dw-result-kicker w-mono">' + icon("check") + "<span>推荐结果</span></div>";
      h += '<div class="dw-result-label">' + esc(best.label || "") + "</div>";
      if (best.desc) h += '<p class="dw-result-desc">' + esc(best.desc) + "</p>";
      if (Array.isArray(best.tips) && best.tips.length) {
        h += '<ul class="dw-tips">' + best.tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
      }
      h += '<div class="dw-scores">';
      results.forEach(function (r) {
        var s = totals[r.id] || 0;
        var w = maxScore > 0 ? Math.round((s / maxScore) * 100) : 0;
        h += '<div class="dw-score' + (r === best ? " is-best" : "") + '"><div class="dw-score-head"><span>' + esc(r.label || r.id) + '</span><span class="w-mono">' + s + " 分</span></div><div class=\"bar\"><i style=\"width:" + w + '%"></i></div></div>';
      });
      h += "</div>";
      h += '<div class="dw-actions"><button type="button" class="btn btn-sm btn-primary" data-dw-reset>重新做一次</button></div>';
      h += "</div>";
      root.innerHTML = h;
    }
    function paint() {
      if (done) {
        paintResult();
        return;
      }
      var q = questions[idx] || {};
      var h = '<div class="dw-head"><span class="w-mono dw-count">问题 ' + (idx + 1) + " / " + questions.length + "</span>" + dotsHtml() +
        (idx > 0 ? '<button type="button" class="link-btn dw-restart" data-dw-reset>重新开始</button>' : "") + "</div>";
      h += '<div class="dw-q">' + esc(q.text || "") + "</div>";
      h += '<div class="dw-options">';
      (q.options || []).forEach(function (op, i) {
        h += '<button type="button" class="dw-opt' + (picks[idx] === i ? " is-picked" : "") + '" data-opt="' + i + '"><span class="dw-letter w-mono">' + "ABCDEFGH"[i % 8] + '</span><span class="dw-opt-label">' + esc(op.label || "") + '</span><span class="dw-opt-arrow" aria-hidden="true">' + icon("arrow") + "</span></button>";
      });
      h += "</div>";
      root.innerHTML = h;
    }
    function reset() {
      idx = 0;
      picks = [];
      done = false;
      locked = false;
      paint();
    }

    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-dw-reset]")) {
        reset();
        return;
      }
      var b = e.target.closest("[data-opt]");
      if (!b || locked || done) return;
      var oi = Number(b.getAttribute("data-opt")) || 0;
      locked = true;
      picks[idx] = oi;
      root.querySelectorAll(".dw-opt").forEach(function (x) {
        x.classList.toggle("is-picked", Number(x.getAttribute("data-opt")) === oi);
      });
      window.setTimeout(function () {
        if (!root.isConnected) return;
        locked = false;
        if (idx < questions.length - 1) {
          idx++;
          paint();
        } else {
          done = true;
          paint();
        }
      }, 200);
    });

    paint();
    return root;
  }

  /* ---------------- 注册与入口 ---------------- */
  var BUILDERS = {
    "agent-loop": buildAgentLoop,
    "layer-explorer": buildLayerExplorer,
    "context-budget": buildContextBudget,
    "kv-cache-sim": buildKvCache,
    "retrieval-sim": buildRetrieval,
    "tool-call-sandbox": buildToolSandbox,
    "topology-explorer": buildTopology,
    "eval-calculator": buildEvalCalc,
    "trace-attribution": buildTraceAttribution,
    "injection-sim": buildInjection,
    "cost-calculator": buildCostCalc,
    "checklist": buildChecklist,
    "decision-wizard": buildDecisionWizard
  };

  function fallback(type) {
    var root = el("div", "w");
    root.innerHTML = '<p class="w-note">这个交互实验（' + esc(type || "未知类型") + "）暂时无法显示。</p>";
    return root;
  }

  var API = (window.AI_AGENT_WIDGETS = window.AI_AGENT_WIDGETS || {});
  API.types = Object.keys(BUILDERS);
  API.render = function (widget, ctx) {
    widget = widget || {};
    try {
      var fn = BUILDERS[widget.type];
      if (!fn) return fallback(widget.type);
      var node = fn(widget.data && typeof widget.data === "object" ? widget.data : {}, ctx || {});
      if (!node) return fallback(widget.type);
      return node;
    } catch (err) {
      return fallback(widget.type);
    }
  };
})();
