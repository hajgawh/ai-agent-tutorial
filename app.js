/* AI Agent 设计入门 · 应用逻辑（app.js）
 * 路由、视图渲染、QA 判题、搜索、localStorage 状态。
 * 数据来自 window.AI_AGENT_COURSE（由 data/*.js 以 defer 注入）；容忍章节不完整、术语表/资源为空。 */
(function () {
  "use strict";

  var COURSE = window.AI_AGENT_COURSE || {};
  var META = COURSE.meta || {};
  var STORAGE_KEY = META.storageKey || "ai-agent-course-v1";
  var WIDGET_TYPE_COUNT = 13;
  var FALLBACK_PARTS = {
    ch01: "p1", ch02: "p1", ch03: "p1",
    ch04: "p2", ch05: "p2",
    ch06: "p3", ch07: "p3", ch08: "p3", ch09: "p3", ch10: "p3"
  };
  var reducedMotion = false;
  try {
    reducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch (e) {}

  /* ---------------- DOM 引用（init 时赋值） ---------------- */
  var mainEl = null;
  var sidebarEl = null;
  var crumbsEl = null;
  var scrimEl = null;
  var menuBtn = null;
  var overlayEl = null;
  var searchInput = null;
  var searchResults = null;
  var searchCount = null;

  var currentRoute = { name: "home" };
  var tocObserver = null;
  var randomQuiz = null;
  var wrongRetry = {};
  var Q_CTX = {};

  /* ============================================================
   * 基础工具
   * ============================================================ */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function pad2(n) {
    var s = String(n == null ? "" : n);
    return s.length < 2 ? "0" + s : s;
  }
  function cssEsc(s) {
    return String(s == null ? "" : s).replace(/["\\]/g, "\\$&");
  }
  /* 行内标记：先按反引号切出代码段，再对普通段转义并处理 **加粗**；换行按空格处理 */
  function inlineMd(text) {
    var raw = String(text == null ? "" : text).replace(/\r?\n/g, " ");
    var parts = raw.split(/(`[^`]*`)/g);
    var out = "";
    parts.forEach(function (part) {
      if (part.length >= 2 && part.charAt(0) === "`" && part.charAt(part.length - 1) === "`") {
        out += "<code>" + esc(part.slice(1, -1)) + "</code>";
      } else {
        out += esc(part).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      }
    });
    return out;
  }
  function scrollToEl(el) {
    if (!el) return;
    try {
      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    } catch (e) {
      el.scrollIntoView();
    }
  }
  function chapterHash(ch, sec) {
    return "#/learn/" + ch.id + (sec ? "/" + sec.id : "");
  }

  /* ---------------- 图标 ---------------- */
  var ICON_PATHS = {
    home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    book: '<path d="M12 6.5C10.5 5 8.5 4.5 5 4.5v13c3.5 0 5.5.5 7 2 1.5-1.5 3.5-2 7-2v-13c-3.5 0-5.5.5-7 2Z"/><path d="M12 6.5v13"/>',
    bookA: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M8 7.5h8M8 11h5"/>',
    listCheck: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M12.5 16V7M17 16v-8"/>',
    sources: '<path d="M6 4h9l4 4v12H6Z"/><path d="M15 4v4h4"/><path d="M9 12h7M9 16h5"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    external: '<path d="M9 5h10v10"/><path d="M19 5 10 14"/><path d="M7 9H5v10h10v-2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>',
    reset: '<path d="M4 4v6h6"/><path d="M4.5 15a8 8 0 1 0 2-8.5L4 10"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6l-5 8.5A2 2 0 0 0 6.7 21h10.6a2 2 0 0 0 1.7-3.5L14 9V3"/><path d="M7.5 15h9"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
  };
  function ico(name, cls) {
    return '<svg class="ico' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || "") + "</svg>";
  }
  function brandMark() {
    return '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M20 7A13 13 0 0 1 31.3 26.5"/>' +
      '<path d="M31.3 26.5A13 13 0 0 1 8.7 26.5"/>' +
      '<path d="M8.7 26.5A13 13 0 0 1 20 7"/>' +
      '<circle cx="20" cy="7" r="3.1" class="brand-node"/>' +
      '<circle cx="31.3" cy="26.5" r="3.1" class="brand-node"/>' +
      '<circle cx="8.7" cy="26.5" r="3.1" class="brand-node"/>' +
      '<circle cx="20" cy="20" r="2.1" class="brand-core"/>' +
    "</svg>";
  }

  /* ============================================================
   * 数据访问
   * ============================================================ */
  function chapters() {
    return COURSE.chapters && typeof COURSE.chapters === "object" ? COURSE.chapters : {};
  }
  function chapterOrder() {
    var order = Array.isArray(COURSE.chapterOrder) && COURSE.chapterOrder.length ? COURSE.chapterOrder : Object.keys(chapters());
    return order;
  }
  function getChapter(id) {
    return chapters()[id] || null;
  }
  function parts() {
    return Array.isArray(COURSE.parts) ? COURSE.parts : [];
  }
  function getPart(id) {
    var list = parts();
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }
  function glossary() {
    return Array.isArray(COURSE.glossary) ? COURSE.glossary : [];
  }
  function resources() {
    return Array.isArray(COURSE.resources) ? COURSE.resources : [];
  }
  function books() {
    return META.books && typeof META.books === "object" ? META.books : {};
  }
  function loadedChapters() {
    var out = [];
    chapterOrder().forEach(function (id) {
      var ch = getChapter(id);
      if (ch) out.push(ch);
    });
    return out;
  }
  function chapterSections(ch) {
    return ch && Array.isArray(ch.sections) ? ch.sections : [];
  }
  function findSection(chapterId, sectionId) {
    var ch = getChapter(chapterId);
    if (!ch) return null;
    var secs = chapterSections(ch);
    for (var i = 0; i < secs.length; i++) if (secs[i] && secs[i].id === sectionId) return secs[i];
    return null;
  }
  function allSections() {
    var out = [];
    loadedChapters().forEach(function (ch) {
      chapterSections(ch).forEach(function (sec) {
        out.push({ chapter: ch, section: sec });
      });
    });
    return out;
  }
  function allQuestions() {
    var out = [];
    allSections().forEach(function (x) {
      var quiz = Array.isArray(x.section.quiz) ? x.section.quiz : [];
      quiz.forEach(function (q) {
        if (q && q.id != null) out.push({ chapter: x.chapter, section: x.section, q: q });
      });
    });
    return out;
  }
  function buildQuestionMap() {
    Q_CTX = {};
    allQuestions().forEach(function (x) {
      Q_CTX[x.q.id] = x;
    });
  }

  /* ============================================================
   * 状态存储
   * ============================================================ */
  function defaultState() {
    return {
      version: 1,
      theme: document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light",
      answers: {},
      visited: [],
      notes: {},
      widgets: {},
      last: null
    };
  }
  function loadState() {
    var base = defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return base;
      return {
        version: 1,
        theme: parsed.theme === "dark" ? "dark" : parsed.theme === "light" ? "light" : base.theme,
        answers: parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
        visited: Array.isArray(parsed.visited) ? parsed.visited.filter(function (v) { return typeof v === "string"; }) : [],
        notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
        widgets: parsed.widgets && typeof parsed.widgets === "object" ? parsed.widgets : {},
        last: parsed.last && typeof parsed.last === "object" ? parsed.last : null
      };
    } catch (e) {
      return base;
    }
  }
  var store = loadState();
  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function isAnswered(qid) {
    var a = store.answers[qid];
    return !!(a && typeof a.choice === "number");
  }
  function isCorrect(qid) {
    var a = store.answers[qid];
    return !!(a && a.correct === true);
  }
  function sectionMastered(sec) {
    var quiz = sec && Array.isArray(sec.quiz) ? sec.quiz : [];
    if (!quiz.length) return false;
    return quiz.every(function (q) { return isCorrect(q.id); });
  }
  function sectionCorrect(sec) {
    var quiz = sec && Array.isArray(sec.quiz) ? sec.quiz : [];
    return quiz.filter(function (q) { return isCorrect(q.id); }).length;
  }
  function chapterStats(ch) {
    var secs = chapterSections(ch);
    var mastered = 0;
    var qTotal = 0;
    var qCorrect = 0;
    var qAnswered = 0;
    var visited = false;
    secs.forEach(function (sec) {
      if (sectionMastered(sec)) mastered++;
      if (store.visited.indexOf(sec.id) !== -1) visited = true;
      (Array.isArray(sec.quiz) ? sec.quiz : []).forEach(function (q) {
        qTotal++;
        if (isAnswered(q.id)) qAnswered++;
        if (isCorrect(q.id)) qCorrect++;
      });
    });
    return { total: secs.length, mastered: mastered, qTotal: qTotal, qCorrect: qCorrect, qAnswered: qAnswered, visited: visited, minutes: Number(ch.estMinutes) || 0 };
  }
  function stats() {
    var secs = allSections();
    var qs = allQuestions();
    var mastered = 0;
    secs.forEach(function (x) { if (sectionMastered(x.section)) mastered++; });
    var answered = 0;
    var correct = 0;
    var wrong = [];
    qs.forEach(function (x) {
      var a = store.answers[x.q.id];
      if (a && typeof a.choice === "number") {
        answered++;
        if (a.correct === true) correct++;
        else if (a.correct === false) wrong.push(x);
      }
    });
    var notes = 0;
    Object.keys(store.notes || {}).forEach(function (k) {
      if (String(store.notes[k] || "").trim().length > 0) notes++;
    });
    return {
      totalSections: secs.length,
      mastered: mastered,
      totalQuestions: qs.length,
      answered: answered,
      correct: correct,
      accuracy: answered ? Math.round((correct / answered) * 100) : 0,
      wrong: wrong,
      notes: notes
    };
  }

  /* ============================================================
   * 主题 / 抽屉
   * ============================================================ */
  function applyTheme(theme) {
    var t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t === "dark" ? "#0e1319" : "#f4f1e8");
  }
  function toggleTheme() {
    var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    store.theme = next;
    saveStore();
  }
  function openDrawer() {
    if (!sidebarEl) return;
    sidebarEl.classList.add("open");
    if (scrimEl) scrimEl.classList.add("is-visible");
    document.body.classList.add("drawer-open");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
  }
  function closeDrawer() {
    if (!sidebarEl) return;
    sidebarEl.classList.remove("open");
    if (scrimEl) scrimEl.classList.remove("is-visible");
    document.body.classList.remove("drawer-open");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }

  /* ============================================================
   * 侧栏 / 顶栏
   * ============================================================ */
  function renderSidebar() {
    if (!sidebarEl) return;
    var s = stats();
    var html = '<div class="side-inner">';
    html += '<a class="brand" href="#/" aria-label="返回首页">' + brandMark() +
      '<span class="brand-text"><span class="brand-title">' + esc(META.title || "AI Agent 设计入门") + '</span><span class="brand-sub">INTERACTIVE COURSE</span></span></a>';
    html += '<button type="button" class="side-search" id="side-search-btn" aria-label="打开搜索"><span class="side-search-ico">' + ico("search") + '</span><span class="side-search-text">搜索小节、术语…</span><kbd>/</kbd></button>';
    html += '<nav class="side-nav" aria-label="课程导航">';
    var homeCur = currentRoute.name === "home";
    html += '<a class="nav-item nav-home' + (homeCur ? " is-active" : "") + '" href="#/"' + (homeCur ? ' aria-current="page"' : "") + ">" + ico("home") + "<span>首页</span></a>";

    parts().forEach(function (part) {
      var ids = chapterOrder().filter(function (id) {
        var ch = getChapter(id);
        var pid = ch ? ch.part : FALLBACK_PARTS[id];
        return pid === part.id;
      });
      if (!ids.length) return;
      html += '<div class="nav-group"><div class="nav-group-head"><span class="nav-group-tag w-mono">' + esc(part.tag || "") + '</span><span class="nav-group-title">' + esc(part.title || "") + "</span></div>";
      ids.forEach(function (id) {
        var ch = getChapter(id);
        var num = String(id).replace(/^ch/, "");
        if (!ch) {
          html += '<div class="nav-chapter is-missing" aria-disabled="true"><span class="nav-num w-mono">' + esc(num) + '</span><span class="nav-ch-title">内容准备中</span><span class="nav-ch-prog w-mono">—</span></div>';
          return;
        }
        var secs = chapterSections(ch);
        var m = 0;
        secs.forEach(function (sec) { if (sectionMastered(sec)) m++; });
        var cur = currentRoute.name === "chapter" && currentRoute.chapterId === ch.id;
        var done = secs.length > 0 && m === secs.length;
        html += '<a class="nav-chapter' + (cur ? " is-active" : "") + '" href="#/learn/' + esc(ch.id) + '" data-chapter="' + esc(ch.id) + '"' + (cur ? ' aria-current="page"' : "") + ">" +
          '<span class="nav-num w-mono">' + esc(num) + "</span>" +
          '<span class="nav-ch-title">' + esc(ch.title || "") + "</span>" +
          '<span class="nav-ch-prog w-mono' + (done ? " is-done" : "") + '" data-chapter-progress="' + esc(ch.id) + '">' + m + "/" + secs.length + "</span>" +
        "</a>";
      });
      html += "</div>";
    });

    html += '<div class="nav-group nav-tools"><div class="nav-group-head"><span class="nav-group-tag w-mono">TOOLS</span><span class="nav-group-title">练习与资料</span></div>';
    var tools = [
      { key: "review", href: "#/review", label: "自测与错题", icon: "listCheck", badge: s.wrong.length },
      { key: "glossary", href: "#/glossary", label: "术语表", icon: "bookA", badge: 0 },
      { key: "progress", href: "#/progress", label: "学习档案", icon: "chart", badge: 0 },
      { key: "sources", href: "#/sources", label: "来源说明", icon: "sources", badge: 0 }
    ];
    tools.forEach(function (t) {
      var cur = currentRoute.name === t.key;
      html += '<a class="nav-item nav-tool' + (cur ? " is-active" : "") + '" href="' + t.href + '"' + (cur ? ' aria-current="page"' : "") + ">" + ico(t.icon) + "<span>" + t.label + "</span>" +
        (t.badge ? '<span class="nav-badge w-mono">' + t.badge + "</span>" : '<span class="nav-badge w-mono" hidden></span>') + "</a>";
    });
    html += "</div></nav>";
    var pct = s.totalSections ? ((s.mastered / s.totalSections) * 100).toFixed(1) : "0";
    html += '<div class="side-foot"><div class="side-foot-row"><span>已掌握</span><span class="w-mono"><b id="side-total-num">' + s.mastered + '</b> / <span id="side-total-den">' + s.totalSections + ' 小节</span></span></div><div class="bar side-bar"><i id="side-total-bar" style="width:' + pct + '%"></i></div></div>';
    html += "</div>";
    sidebarEl.innerHTML = html;
    var sideBtn = document.getElementById("side-search-btn");
    if (sideBtn) sideBtn.addEventListener("click", function () {
      closeDrawer();
      openSearch();
    });
  }

  function updateSidebarProgress() {
    if (!sidebarEl) return;
    var s = stats();
    var num = document.getElementById("side-total-num");
    if (num) num.textContent = String(s.mastered);
    var den = document.getElementById("side-total-den");
    if (den) den.textContent = s.totalSections + " 小节";
    var bar = document.getElementById("side-total-bar");
    if (bar) bar.style.width = (s.totalSections ? (s.mastered / s.totalSections) * 100 : 0).toFixed(1) + "%";
    loadedChapters().forEach(function (ch) {
      var el2 = sidebarEl.querySelector('[data-chapter-progress="' + cssEsc(ch.id) + '"]');
      if (!el2) return;
      var st = chapterStats(ch);
      el2.textContent = st.mastered + "/" + st.total;
      el2.classList.toggle("is-done", st.total > 0 && st.mastered === st.total);
    });
    var badge = sidebarEl.querySelector('.nav-tool[href="#/review"] .nav-badge');
    if (badge) {
      badge.textContent = s.wrong.length ? String(s.wrong.length) : "";
      badge.hidden = !s.wrong.length;
    }
  }

  function setCrumbs(items) {
    if (!crumbsEl) return;
    var h = "";
    items.forEach(function (it, i) {
      if (i > 0) h += '<span class="crumb-sep' + (it.hideSm ? " hide-sm" : "") + '" aria-hidden="true">/</span>';
      var cls = "crumb" + (it.href ? "" : " is-current") + (it.hideSm ? " hide-sm" : "");
      if (it.href) h += '<a class="' + cls + '" href="' + it.href + '">' + esc(it.label) + "</a>";
      else h += '<span class="' + cls + '" aria-current="page">' + esc(it.label) + "</span>";
    });
    crumbsEl.innerHTML = h;
  }

  /* ============================================================
   * 正文 block 渲染
   * ============================================================ */
  var HL_KEYWORDS = {
    python: "def return if elif else for while in not and or import from as class with try except finally raise pass break continue lambda None True False yield async await is global nonlocal assert del",
    javascript: "const let var function return if else for while new class import export from async await try catch finally throw typeof instanceof null undefined true false this of in switch case break continue default delete extends super yield",
    json: "true false null",
    bash: "if then else elif fi for do done while echo export cd cat grep sed awk function local return set unset source"
  };
  function highlightCode(code, lang) {
    var kws = HL_KEYWORDS[lang];
    if (!kws) return esc(code);
    var kwSet = {};
    kws.split(" ").forEach(function (k) { kwSet[k] = true; });
    var re = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(#[^\n]*|\/\/[^\n]*)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][A-Za-z0-9_$]*)/g;
    var out = "";
    var last = 0;
    var m;
    while ((m = re.exec(code)) !== null) {
      out += esc(code.slice(last, m.index));
      if (m[1] != null) out += '<span class="tok-str">' + esc(m[1]) + "</span>";
      else if (m[2] != null) out += '<span class="tok-com">' + esc(m[2]) + "</span>";
      else if (m[3] != null) out += '<span class="tok-num">' + esc(m[3]) + "</span>";
      else if (m[4] != null) {
        if (kwSet[m[4]]) out += '<span class="tok-kw">' + esc(m[4]) + "</span>";
        else out += esc(m[4]);
      }
      last = re.lastIndex;
    }
    out += esc(code.slice(last));
    return out;
  }
  function codeBlockHtml(b) {
    var lang = String(b.lang || "text").toLowerCase();
    var code = String(b.code == null ? "" : b.code);
    return '<div class="code-block">' +
      '<div class="code-bar"><span class="code-lang w-mono">' + esc(lang) + "</span>" +
      (b.title ? '<span class="code-title">' + esc(b.title) + "</span>" : "") +
      '<button type="button" class="code-copy w-mono" data-copy>' + ico("copy") + "<span>复制</span></button></div>" +
      '<pre><code class="lang-' + esc(lang) + '">' + highlightCode(code, lang) + "</code></pre></div>";
  }
  function tableHtml(b) {
    var head = Array.isArray(b.head) ? b.head : [];
    var rows = Array.isArray(b.rows) ? b.rows : [];
    var h = '<div class="table-wrap"><table>';
    if (head.length) h += "<thead><tr>" + head.map(function (c) { return "<th>" + inlineMd(c) + "</th>"; }).join("") + "</tr></thead>";
    h += "<tbody>" + rows.map(function (r) {
      return "<tr>" + (Array.isArray(r) ? r : []).map(function (c) { return "<td>" + inlineMd(c) + "</td>"; }).join("") + "</tr>";
    }).join("") + "</tbody></table></div>";
    if (b.caption) h += '<p class="table-caption">' + inlineMd(b.caption) + "</p>";
    return h;
  }
  function compareHtml(b) {
    var left = b.left || {};
    var right = b.right || {};
    function side(o, cls) {
      return '<div class="compare-side ' + cls + '"><div class="compare-title">' + inlineMd(o.title || "") + "</div><ul>" +
        (Array.isArray(o.items) ? o.items : []).map(function (it) { return "<li>" + inlineMd(it) + "</li>"; }).join("") + "</ul></div>";
    }
    return '<div class="compare">' + side(left, "compare-left") + side(right, "compare-right") + "</div>" +
      (b.caption ? '<p class="compare-caption">' + inlineMd(b.caption) + "</p>" : "");
  }
  function citeHtml(b) {
    var bk = books()[b.book] || {};
    var shortName = bk.short || (b.book === "A" ? "《深入理解 AI Agent》" : b.book === "B" ? "《智能体 AI 权威指南》" : "参考书");
    var badge = b.book === "B" ? "b" : "a";
    return '<figure class="cite-block"><blockquote>' + inlineMd("“" + (b.quote || "") + "”") + "</blockquote>" +
      '<figcaption><span class="book-badge book-' + badge + '">' + esc(b.book || "A") + "</span><span>" + esc(shortName) + " " + esc(b.ref || "") + " · p." + esc(b.page || "") + "</span></figcaption></figure>";
  }
  function renderBlock(b) {
    if (!b || typeof b !== "object") return "";
    switch (b.type) {
      case "p":
        return "<p>" + inlineMd(b.text) + "</p>";
      case "h":
        return "<h3>" + inlineMd(b.text) + "</h3>";
      case "list": {
        var tag = b.ordered ? "ol" : "ul";
        return "<" + tag + ' class="prose-list' + (b.ordered ? " is-ordered" : "") + '">' +
          (Array.isArray(b.items) ? b.items : []).map(function (it) { return "<li>" + inlineMd(it) + "</li>"; }).join("") +
          "</" + tag + ">";
      }
      case "steps":
        return '<ol class="steps">' + (Array.isArray(b.items) ? b.items : []).map(function (it, i) {
          return '<li class="step"><span class="step-num w-mono">' + pad2(i + 1) + '</span><div class="step-body"><div class="step-title">' + inlineMd(it.title) + "</div>" +
            (it.text ? '<div class="step-text">' + inlineMd(it.text) + "</div>" : "") + "</div></li>";
        }).join("") + "</ol>";
      case "callout": {
        var tone = ["key", "warn", "tip", "note"].indexOf(b.tone) !== -1 ? b.tone : "note";
        var label = { key: "要点", warn: "注意", tip: "提示", note: "备注" }[tone];
        return '<div class="callout tone-' + tone + '"><div class="callout-label w-mono">' + label + "</div>" +
          (b.title ? '<div class="callout-title">' + inlineMd(b.title) + "</div>" : "") +
          '<div class="callout-text">' + inlineMd(b.text) + "</div></div>";
      }
      case "code":
        return codeBlockHtml(b);
      case "table":
        return tableHtml(b);
      case "compare":
        return compareHtml(b);
      case "cite":
        return citeHtml(b);
      default:
        return "";
    }
  }
  function renderBlocks(blocks) {
    if (!Array.isArray(blocks)) return "";
    return blocks.map(renderBlock).join("");
  }

  /* ============================================================
   * 首页
   * ============================================================ */
  function heroLoopSvg() {
    return '<svg class="loop-svg" viewBox="0 0 420 360" role="img" aria-label="ReAct 循环示意：上下文与决策、工具调用、观察结果三者循环">' +
      "<defs>" +
        '<marker id="loop-arrow" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" class="loop-arrow-head"/></marker>' +
      "</defs>" +
      '<circle cx="210" cy="196" r="136" class="loop-orbit"/>' +
      '<path class="loop-arc" d="M288 85 A136 136 0 0 1 342 229" marker-end="url(#loop-arrow)"/>' +
      '<path class="loop-arc" d="M297 300 A136 136 0 0 1 123 300" marker-end="url(#loop-arrow)"/>' +
      '<path class="loop-arc" d="M78 229 A136 136 0 0 1 132 85" marker-end="url(#loop-arrow)"/>' +
      '<g class="loop-node">' +
        '<rect x="135" y="36" width="150" height="52" rx="12" class="loop-node-box is-thought"/>' +
        '<text x="210" y="57" text-anchor="middle" class="loop-node-title">上下文 · 决策</text>' +
        '<text x="210" y="75" text-anchor="middle" class="loop-node-sub">thought</text>' +
      "</g>" +
      '<g class="loop-node">' +
        '<rect x="257" y="244" width="136" height="48" rx="12" class="loop-node-box is-tool"/>' +
        '<text x="325" y="264" text-anchor="middle" class="loop-node-title">工具调用</text>' +
        '<text x="325" y="281" text-anchor="middle" class="loop-node-sub">action</text>' +
      "</g>" +
      '<g class="loop-node">' +
        '<rect x="27" y="244" width="136" height="48" rx="12" class="loop-node-box is-obs"/>' +
        '<text x="95" y="264" text-anchor="middle" class="loop-node-title">观察结果</text>' +
        '<text x="95" y="281" text-anchor="middle" class="loop-node-sub">observation</text>' +
      "</g>" +
      '<g class="loop-plate">' +
        '<rect x="112" y="166" width="196" height="58" rx="12"/>' +
        '<text x="210" y="189" text-anchor="middle" class="loop-plate-text">Agent = LLM</text>' +
        '<text x="210" y="207" text-anchor="middle" class="loop-plate-text">+ 上下文 + 工具</text>' +
      "</g>" +
      '<text x="16" y="22" class="loop-corner">thought → action → observation</text>' +
      '<text x="404" y="346" text-anchor="end" class="loop-corner">one turn · step by step</text>' +
      '<path d="M16 332h8M20 328v8M396 22h8M400 18v8" class="loop-cross"/>' +
    "</svg>";
  }

  function renderHome() {
    currentRoute = { name: "home" };
    document.title = (META.title || "AI Agent 设计入门") + " · 交互式学习站";
    setCrumbs([{ label: "首页" }]);
    mainEl.className = "content is-home";
    var s = stats();
    var chCount = chapterOrder().length;
    var firstCh = loadedChapters()[0] || null;
    var lastCh = store.last && getChapter(store.last.chapterId) ? getChapter(store.last.chapterId) : null;
    var lastSec = lastCh && store.last.sectionId ? findSection(lastCh.id, store.last.sectionId) : null;
    var startLabel = lastCh ? "继续学习" + (lastSec ? " · " + lastSec.number : " · 第 " + lastCh.number + " 章") : "开始学习";
    var startHref = lastCh ? chapterHash(lastCh, lastSec) : firstCh ? chapterHash(firstCh) : "#/review";

    var h = '<section class="hero">';
    h += '<div class="hero-copy">';
    h += '<p class="eyebrow"><span class="eyebrow-mark" aria-hidden="true"></span>INTERACTIVE COURSE · 基于两本开源书</p>';
    h += '<h1 class="hero-title">' + esc(META.title || "AI Agent 设计入门") + "</h1>";
    h += '<p class="hero-subtitle">' + esc(META.subtitle || "从 LLM + 上下文 + 工具，到能交付的智能体") + "</p>";
    h += '<p class="hero-desc">' + esc(META.description || "围绕两本开源书组织的交互式入门课：每节都有可视化实验与 QA 自测，所有知识点都标注了出处页码。") + "</p>";
    h += '<div class="hero-actions"><a class="btn btn-primary btn-lg" href="' + startHref + '">' + esc(startLabel) + ico("arrowRight") + '</a><a class="btn btn-lg" href="#course-map" data-scroll="course-map">查看课程地图</a></div>';
    h += '<div class="hero-stats w-mono">' +
      '<span class="hero-stat"><b>' + chCount + "</b> 章</span><span class=\"hero-stat-sep\">·</span>" +
      '<span class="hero-stat"><b>' + s.totalSections + "</b> 小节</span><span class=\"hero-stat-sep\">·</span>" +
      '<span class="hero-stat"><b>' + s.totalQuestions + "</b> 道 QA</span><span class=\"hero-stat-sep\">·</span>" +
      '<span class="hero-stat"><b>' + WIDGET_TYPE_COUNT + "</b> 种交互实验</span>" +
      "</div>";
    h += "</div>";
    h += '<figure class="hero-art"><div class="hero-art-top w-mono"><span>REACT LOOP</span><span>fig. 01</span></div>' + heroLoopSvg() +
      '<figcaption class="hero-art-cap w-mono">每一轮：组装上下文 → 模型决策 → 工具执行 → 追加观测</figcaption></figure>';
    h += "</section>";

    h += '<section class="home-section how-section"><p class="sec-eyebrow w-mono">HOW IT WORKS</p><h2 class="home-h2">怎么学</h2><div class="how-grid">' +
      '<div class="how-card"><span class="how-num w-mono">01</span><h3>读</h3><p>每节 450–900 字，先讲问题再讲机制</p></div>' +
      '<div class="how-card"><span class="how-num w-mono">02</span><h3>玩</h3><p>13 种可动手的实验：预算、缓存、检索、拓扑、成本……</p></div>' +
      '<div class="how-card"><span class="how-num w-mono">03</span><h3>测</h3><p>每节 3 道 QA，答对才算掌握，答错进错题本</p></div>' +
      "</div></section>";

    h += '<section class="home-section" id="course-map"><p class="sec-eyebrow w-mono">CURRICULUM</p><h2 class="home-h2">课程地图</h2>' +
      '<p class="home-lead">分成三个部分：先认识零件，再把系统跑起来，最后打磨到能交付。每章都配有可动手的交互实验。</p>';
    parts().forEach(function (part) {
      var ids = chapterOrder().filter(function (id) {
        var ch = getChapter(id);
        return (ch ? ch.part : FALLBACK_PARTS[id]) === part.id;
      });
      if (!ids.length) return;
      h += '<div class="part-block"><div class="part-head"><div class="part-tag w-mono">' + esc(part.tag || "") + '</div><div class="part-head-text"><h3>' + esc(part.title || "") + "</h3>" + (part.desc ? "<p>" + esc(part.desc) + "</p>" : "") + "</div></div>";
      h += '<div class="chapter-grid">';
      ids.forEach(function (id) {
        var ch = getChapter(id);
        var num = String(id).replace(/^ch/, "");
        if (!ch) {
          h += '<div class="ch-card is-placeholder" aria-disabled="true"><div class="ch-card-top"><span class="ch-card-num">' + esc(num) + '</span><span class="ch-card-status is-todo">内容准备中</span></div>' +
            '<h4 class="ch-card-title">第 ' + esc(num) + ' 章</h4><p class="ch-card-sub">内容编写中，数据就位后会自动出现</p></div>';
          return;
        }
        var st = chapterStats(ch);
        var ratio = st.total ? st.mastered / st.total : 0;
        var statusCls = "is-todo";
        var statusText = "未开始";
        if (st.total > 0 && st.mastered === st.total) {
          statusCls = "is-done";
          statusText = "已掌握";
        } else if (st.visited || st.qAnswered > 0 || st.mastered > 0) {
          statusCls = "is-progress";
          statusText = "进行中";
        }
        h += '<a class="ch-card" href="#/learn/' + esc(ch.id) + '"><div class="ch-card-top"><span class="ch-card-num">' + esc(pad2(ch.number != null ? ch.number : num)) + '</span><span class="ch-card-status ' + statusCls + '">' + statusText + "</span></div>" +
          '<h4 class="ch-card-title">' + esc(ch.title || "") + "</h4>" +
          '<p class="ch-card-sub">' + esc(ch.subtitle || "") + "</p>" +
          '<div class="ch-card-meta w-mono"><span>' + st.total + " 小节</span><span>" + st.minutes + " 分钟</span><span>" + st.qTotal + " 道 QA</span></div>" +
          '<div class="ch-card-prog"><div class="bar"><i style="width:' + (ratio * 100).toFixed(1) + '%"></i></div><span class="w-mono">已掌握 ' + st.mastered + "/" + st.total + "</span></div></a>";
      });
      h += "</div></div>";
    });
    h += "</section>";

    var bks = books();
    h += '<section class="home-section books-section"><p class="sec-eyebrow w-mono">REFERENCES</p><h2 class="home-h2">两本参考书</h2><div class="books-grid">';
    ["A", "B"].forEach(function (code) {
      var bk = bks[code] || {};
      var cls = code === "B" ? "book-b" : "book-a";
      h += '<article class="book-card"><div class="book-head"><span class="book-badge book-badge-lg ' + cls + '">' + code + "</span><div><h3>" + esc(bk.title || (code === "A" ? "深入理解 AI Agent：设计原理与工程实践" : "智能体 AI 权威指南")) + "</h3>" +
        '<p class="book-author">' + esc([bk.author, bk.edition].filter(Boolean).join(" · ")) + "</p></div></div>" +
        (bk.role ? '<p class="book-role">' + esc(bk.role) + "</p>" : "") +
        '<dl class="book-meta"><div><dt>页码规则</dt><dd>' + esc(bk.pageRule || "") + '</dd></div><div><dt>许可</dt><dd><a class="ext-link" href="' + (code === "A" ? "https://www.apache.org/licenses/LICENSE-2.0" : "https://creativecommons.org/licenses/by-nc-sa/4.0/") + '" target="_blank" rel="noopener">' + esc(bk.license || "") + "</a></dd></div></dl>" +
        '<div class="book-links">' + (bk.url ? '<a class="ext-link" href="' + esc(bk.url) + '" target="_blank" rel="noopener">GitHub 仓库' + ico("external") + "</a>" : "") +
        (bk.online ? '<a class="ext-link" href="' + esc(bk.online) + '" target="_blank" rel="noopener">在线阅读' + ico("external") + "</a>" : "") + "</div></article>";
    });
    h += '</div><p class="home-note">本课程是对两本开源书的主题式整理（非官方学习整理，遵循原书许可）；所有引用页码为书页（印刷页码），详见 <a href="#/sources">来源与许可说明</a>。</p></section>';

    h += '<footer class="home-footer"><div class="home-foot-left"><span class="w-mono">' + esc(META.title || "AI Agent 设计入门") + " · v" + esc(META.version || "1.0") + " · " + esc(META.updated || "2026-12-23") + '</span><span class="home-foot-sep">·</span><span>非官方学习整理 · 遵循原书许可</span></div><a href="#/sources">来源与许可说明</a></footer>';

    mainEl.innerHTML = h;
  }

  /* ============================================================
   * 章阅读页
   * ============================================================ */
  function emptyChapterHtml(chapterId) {
    var num = String(chapterId || "").replace(/^ch/, "");
    return '<div class="empty-state"><div class="empty-mark">' + ico("flask") + '</div><p class="eyebrow">COMING SOON</p><h1 class="empty-title">这一章还在准备中</h1>' +
      '<p class="empty-text">第 ' + esc(num) + ' 章的内容尚未发布。你可以先读已开放的章节，或回到首页查看课程地图。</p>' +
      '<div class="empty-actions"><a class="btn btn-primary" href="#/">回到首页</a><a class="btn" href="#/review">去自测</a></div></div>';
  }

  function widgetsHtml(sec) {
    var ws = Array.isArray(sec.widgets) ? sec.widgets : [];
    return ws.map(function (w, i) {
      w = w || {};
      var type = w.type || "";
      return '<div class="lab-card" data-widget-type="' + esc(type) + '">' +
        '<div class="lab-bar"><span class="lab-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="lab-label w-mono">LAB · 交互实验</span><span class="lab-rule" aria-hidden="true"></span><span class="lab-idx w-mono">' + pad2(i + 1) + "</span></div>" +
        '<div class="lab-head"><h4>' + esc(w.title || "交互实验") + "</h4>" + (w.subtitle ? '<p class="lab-sub">' + esc(w.subtitle) + "</p>" : "") + "</div>" +
        '<div class="lab-body" data-widget-mount data-widget-index="' + i + '"></div>' +
      "</div>";
    }).join("");
  }
  function takeawaysHtml(sec) {
    var items = Array.isArray(sec.takeaways) ? sec.takeaways : [];
    if (!items.length) return "";
    return '<div class="takeaways"><div class="mini-label is-teal">TAKEAWAYS</div><h3>带走这几点</h3><ul class="takeaways-list">' +
      items.map(function (t, i) { return '<li><span class="tk-mark w-mono">' + pad2(i + 1) + "</span><span>" + inlineMd(t) + "</span></li>"; }).join("") + "</ul></div>";
  }
  function sourcesHtml(sec) {
    var items = Array.isArray(sec.sources) ? sec.sources : [];
    if (!items.length) return "";
    return '<div class="sec-sources"><div class="mini-label">SOURCES</div><h3>本节来源</h3><ul class="source-list">' +
      items.map(function (s) {
        var bk = s.book === "B" ? "b" : "a";
        var title = [s.ref || "", s.page ? "p." + s.page : "", s.note || ""].filter(Boolean).join(" · ");
        return '<li class="source-chip" title="' + esc(title) + '"><span class="book-badge book-' + bk + '">' + esc(s.book || "A") + '</span><span class="source-ref">' + esc(s.ref || "") + "</span>" +
          (s.page ? '<span class="source-page w-mono">· p.' + esc(s.page) + "</span>" : "") +
          (s.note ? '<span class="source-note">' + esc(s.note) + "</span>" : "") + "</li>";
      }).join("") + "</ul></div>";
  }
  function qaCardHtml(sec) {
    var quiz = Array.isArray(sec.quiz) ? sec.quiz : [];
    if (!quiz.length) return "";
    var correct = sectionCorrect(sec);
    var all = correct === quiz.length;
    return '<div class="qa-card" data-section-id="' + esc(sec.id) + '">' +
      '<div class="qa-head"><div class="qa-head-left"><div class="mini-label">QA · 本节自测</div><h3>' + quiz.length + " 道题，检验你是否真的懂了</h3></div>" +
      '<div class="qa-head-right"><span class="qa-badge' + (all ? " is-ok" : "") + '">' + (all ? "已掌握" : "答对 " + correct + "/" + quiz.length) + "</span>" +
      '<span class="qa-allok"' + (all ? "" : " hidden") + ">" + ico("check") + "<span>本节 QA 全部通过</span></span></div></div>" +
      '<div class="qa-list" data-qa-list></div>' +
      '<div class="qa-foot"><span class="qa-hint">答对 ' + quiz.length + ' 题即掌握本节；答错会自动进入「错题本」。</span><button type="button" class="link-btn" data-qa-reset>重置本节 QA</button></div>' +
    "</div>";
  }
  function notesHtml(sec) {
    var note = store.notes && typeof store.notes[sec.id] === "string" ? store.notes[sec.id] : "";
    var saved = note.trim().length > 0;
    return '<details class="notes" data-section-id="' + esc(sec.id) + '"><summary><span class="notes-title">我的笔记</span><span class="notes-state w-mono"' + (saved ? "" : " hidden") + '>· 已保存</span></summary>' +
      '<div class="notes-body"><textarea data-note="' + esc(sec.id) + '" placeholder="记下你的理解、疑问或例子……（自动保存）" aria-label="本节笔记" spellcheck="false"></textarea></div></details>';
  }
  function sectionHtml(ch, sec) {
    var mastered = sectionMastered(sec);
    var h = '<section class="lesson" id="' + esc(sec.id) + '" data-section-id="' + esc(sec.id) + '">';
    h += '<header class="sec-head" data-section-id="' + esc(sec.id) + '">' +
      '<span class="sec-num w-mono">' + esc(sec.number || "") + "</span>" +
      '<div class="sec-title-wrap"><h2>' + esc(sec.title || "") + "</h2></div>" +
      '<div class="sec-meta"><span class="sec-min w-mono">约 ' + (Number(sec.minutes) || 0) + ' 分钟</span><span class="pill ' + (mastered ? "pill-ok" : "pill-muted") + '">' + (mastered ? "已掌握" : "学习中") + "</span></div>" +
    "</header>";
    if (sec.lead) h += '<p class="lead">' + inlineMd(sec.lead) + "</p>";
    h += '<div class="prose">' + renderBlocks(sec.body) + "</div>";
    var wHtml = widgetsHtml(sec);
    if (wHtml) h += '<div class="widgets">' + wHtml + "</div>";
    h += takeawaysHtml(sec);
    h += sourcesHtml(sec);
    h += qaCardHtml(sec);
    h += notesHtml(sec);
    h += "</section>";
    return h;
  }
  function tocHtml(ch) {
    var secs = chapterSections(ch);
    if (!secs.length) return '<aside class="toc" aria-label="本章目录"></aside>';
    return '<aside class="toc" aria-label="本章目录"><div class="toc-title w-mono">本章目录</div><nav class="toc-list">' +
      secs.map(function (sec) {
        return '<a class="toc-link' + (sectionMastered(sec) ? " is-mastered" : "") + '" href="#/learn/' + esc(ch.id) + "/" + esc(sec.id) + '" data-toc="' + esc(sec.id) + '"><span class="toc-num w-mono">' + esc(sec.number || "") + '</span><span class="toc-text">' + esc(sec.title || "") + "</span></a>";
      }).join("") + "</nav></aside>";
  }
  function chapterEndHtml(ch) {
    var h = '<div class="chapter-end">';
    if (Array.isArray(ch.recap) && ch.recap.length) {
      h += '<div class="recap-card"><div class="mini-label">RECAP</div><h3>章末回顾</h3><ul class="recap-list">' +
        ch.recap.map(function (r, i) { return '<li><span class="recap-num w-mono">' + pad2(i + 1) + "</span><span>" + inlineMd(r) + "</span></li>"; }).join("") + "</ul></div>";
    }
    var order = [];
    chapterOrder().forEach(function (id) { if (getChapter(id)) order.push(id); });
    var pos = order.indexOf(ch.id);
    var prev = pos > 0 ? getChapter(order[pos - 1]) : null;
    var next = pos >= 0 && pos < order.length - 1 ? getChapter(order[pos + 1]) : null;
    h += '<nav class="chapter-nav" aria-label="章节导航">';
    if (prev) {
      h += '<a class="ch-nav-card ch-nav-prev" href="#/learn/' + esc(prev.id) + '"><span class="ch-nav-dir w-mono">' + ico("arrowLeft") + "上一章</span><span class=\"ch-nav-title\">" + esc(prev.title || "") + "</span></a>";
    } else {
      h += '<a class="ch-nav-card ch-nav-prev" href="#/"><span class="ch-nav-dir w-mono">' + ico("arrowLeft") + "返回首页</span><span class=\"ch-nav-title\">课程地图</span></a>";
    }
    if (next) {
      h += '<a class="ch-nav-card ch-nav-next" href="#/learn/' + esc(next.id) + '"><span class="ch-nav-dir w-mono">下一章' + ico("arrowRight") + '</span><span class="ch-nav-title">' + esc(next.title || "") + "</span></a>";
    } else {
      h += '<a class="ch-nav-card ch-nav-next" href="#/review"><span class="ch-nav-dir w-mono">去自测' + ico("arrowRight") + '</span><span class="ch-nav-title">检验整门课的掌握度</span></a>';
    }
    h += "</nav></div>";
    return h;
  }

  function mountWidgets(sec) {
    var ws = Array.isArray(sec.widgets) ? sec.widgets : [];
    if (!ws.length) return;
    var sectionEl = document.getElementById(sec.id);
    if (!sectionEl) return;
    var mounts = sectionEl.querySelectorAll("[data-widget-mount]");
    mounts.forEach(function (m) {
      var i = Number(m.getAttribute("data-widget-index")) || 0;
      var w = ws[i];
      if (!w) return;
      var key = sec.id + ":" + i;
      var ctx = {
        key: key,
        getSaved: function () {
          return Object.prototype.hasOwnProperty.call(store.widgets, key) ? store.widgets[key] : null;
        },
        save: function (v) {
          store.widgets[key] = v;
          saveStore();
        }
      };
      var api = window.AI_AGENT_WIDGETS;
      if (!api || typeof api.render !== "function") {
        m.innerHTML = '<p class="w-note">交互实验脚本尚未加载。</p>';
        return;
      }
      try {
        var node = api.render(w, ctx);
        if (node) {
          m.innerHTML = "";
          m.appendChild(node);
        }
      } catch (err) {
        m.innerHTML = '<p class="w-note">这个实验暂时无法显示。</p>';
      }
    });
  }

  function refreshChapterQuizUI(ch, sec) {
    var card = mainEl.querySelector('.qa-card[data-section-id="' + cssEsc(sec.id) + '"]');
    if (card) {
      var quiz = Array.isArray(sec.quiz) ? sec.quiz : [];
      var correct = sectionCorrect(sec);
      var all = correct === quiz.length && quiz.length > 0;
      var badge = card.querySelector(".qa-badge");
      if (badge) {
        badge.textContent = all ? "已掌握" : "答对 " + correct + "/" + quiz.length;
        badge.classList.toggle("is-ok", all);
      }
      var allok = card.querySelector(".qa-allok");
      if (allok) allok.hidden = !all;
    }
    var pill = mainEl.querySelector('.sec-head[data-section-id="' + cssEsc(sec.id) + '"] .pill');
    if (pill) {
      var m = sectionMastered(sec);
      pill.textContent = m ? "已掌握" : "学习中";
      pill.className = "pill " + (m ? "pill-ok" : "pill-muted");
    }
    var chStat = chapterStats(ch);
    var mEl = mainEl.querySelector("[data-ch-mastered]");
    if (mEl) mEl.textContent = String(chStat.mastered);
    var pText = mainEl.querySelector("[data-ch-progress-text]");
    if (pText) pText.textContent = "已掌握 " + chStat.mastered + " / " + chStat.total + " 小节";
    var pBar = mainEl.querySelector("[data-ch-progress-bar]");
    if (pBar) pBar.style.width = (chStat.total ? (chStat.mastered / chStat.total) * 100 : 0).toFixed(1) + "%";
    var tocItem = mainEl.querySelector('.toc-link[data-toc="' + cssEsc(sec.id) + '"]');
    if (tocItem) tocItem.classList.toggle("is-mastered", sectionMastered(sec));
    updateSidebarProgress();
    store.last = { chapterId: ch.id, sectionId: sec.id, ts: Date.now() };
    saveStore();
  }

  function bindSectionQa(ch, sec, card) {
    if (!card) return;
    var list = card.querySelector("[data-qa-list]");
    var quiz = Array.isArray(sec.quiz) ? sec.quiz : [];
    if (!list || !quiz.length) return;
    mountQaList(list, quiz, {
      onAnswer: function () { refreshChapterQuizUI(ch, sec); },
      onRedo: function () { refreshChapterQuizUI(ch, sec); }
    });
    var resetBtn = card.querySelector("[data-qa-reset]");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        quiz.forEach(function (q) { delete store.answers[q.id]; });
        saveStore();
        var tmp = document.createElement("div");
        tmp.innerHTML = qaCardHtml(sec);
        var fresh = tmp.firstElementChild;
        if (!fresh) return;
        card.replaceWith(fresh);
        bindSectionQa(ch, sec, fresh);
        refreshChapterQuizUI(ch, sec);
      });
    }
  }

  function bindNotes() {
    var timers = {};
    mainEl.querySelectorAll("textarea[data-note]").forEach(function (ta) {
      var id = ta.getAttribute("data-note");
      ta.value = store.notes && typeof store.notes[id] === "string" ? store.notes[id] : "";
      var details = ta.closest(".notes");
      var stateEl = details ? details.querySelector(".notes-state") : null;
      function flush() {
        if (timers[id]) {
          clearTimeout(timers[id]);
          delete timers[id];
        }
        var v = ta.value;
        if (!store.notes) store.notes = {};
        if (v.trim().length) store.notes[id] = v;
        else delete store.notes[id];
        saveStore();
        if (stateEl) {
          stateEl.hidden = v.trim().length === 0;
          stateEl.textContent = "· 已保存";
        }
      }
      ta.addEventListener("input", function () {
        if (stateEl) {
          stateEl.hidden = false;
          stateEl.textContent = "· 保存中…";
        }
        if (timers[id]) clearTimeout(timers[id]);
        timers[id] = setTimeout(flush, 300);
      });
      ta.addEventListener("blur", function () {
        if (timers[id]) flush();
      });
    });
  }

  function setTocActive(id) {
    mainEl.querySelectorAll(".toc-link").forEach(function (l) {
      l.classList.toggle("is-active", l.getAttribute("data-toc") === id);
    });
  }
  function setupTocObserver() {
    if (tocObserver) {
      tocObserver.disconnect();
      tocObserver = null;
    }
    var links = mainEl.querySelectorAll(".toc-link");
    if (!links.length || !("IntersectionObserver" in window)) return;
    tocObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) setTocActive(en.target.id);
      });
    }, { rootMargin: "-90px 0px -68% 0px", threshold: 0 });
    mainEl.querySelectorAll(".lesson").forEach(function (s) { tocObserver.observe(s); });
  }

  function renderChapter(chapterId, sectionId) {
    var ch = getChapter(chapterId);
    currentRoute = { name: "chapter", chapterId: chapterId, sectionId: sectionId || null };
    if (!ch) {
      document.title = "章节准备中 · " + (META.title || "AI Agent 设计入门");
      setCrumbs([{ label: "首页", href: "#/" }, { label: "章节准备中" }]);
      mainEl.className = "content";
      mainEl.innerHTML = emptyChapterHtml(chapterId);
      window.scrollTo(0, 0);
      return;
    }
    var secs = chapterSections(ch);
    var target = sectionId ? findSection(chapterId, sectionId) : null;
    var part = getPart(ch.part);
    secs.forEach(function (sec) {
      if (store.visited.indexOf(sec.id) === -1) store.visited.push(sec.id);
    });
    store.last = { chapterId: ch.id, sectionId: target ? target.id : null, ts: Date.now() };
    saveStore();

    document.title = "第 " + (ch.number != null ? ch.number : "") + " 章 · " + (ch.title || "") + " · " + (META.title || "AI Agent 设计入门");
    var crumbItems = [{ label: "首页", href: "#/" }, { label: "第 " + (ch.number != null ? ch.number : "") + " 章 · " + (ch.title || "") }];
    if (target) {
      crumbItems[1].hideSm = true;
      crumbItems.push({ label: (target.number || "") + " " + (target.title || ""), hideSm: false });
    }
    setCrumbs(crumbItems);

    mainEl.className = "content with-toc";
    var chStat = chapterStats(ch);
    var pct = chStat.total ? (chStat.mastered / chStat.total) * 100 : 0;
    var h = '<div class="chapter-layout"><div class="chapter-main">';
    h += '<header class="chapter-head">';
    h += '<p class="eyebrow"><span>第 ' + pad2(ch.number != null ? ch.number : "") + ' 章</span><span class="eyebrow-dot">·</span><span>' + esc(part ? part.title : "") + "</span></p>";
    h += '<h1 class="chapter-title">' + esc(ch.title || "") + "</h1>";
    if (ch.subtitle) h += '<p class="chapter-subtitle">' + esc(ch.subtitle) + "</p>";
    h += '<div class="chapter-meta w-mono"><span>预计 ' + chStat.minutes + ' 分钟</span><span class="meta-dot">·</span><span>' + secs.length + ' 小节</span><span class="meta-dot">·</span><span>' + chStat.qTotal + ' 道 QA</span><span class="meta-dot">·</span><span>已掌握 <b data-ch-mastered>' + chStat.mastered + "</b>/" + secs.length + "</span></div>";
    if (Array.isArray(ch.goals) && ch.goals.length) {
      h += '<div class="goals-card"><div class="mini-label">本章你会</div><ul class="goals-list">' +
        ch.goals.map(function (g) { return '<li><span class="goal-arrow w-mono">→</span><span>' + inlineMd(g) + "</span></li>"; }).join("") + "</ul></div>";
    }
    if (ch.intro) {
      h += '<div class="chapter-intro">' + String(ch.intro).split(/\n\s*\n/).map(function (p) { return "<p>" + inlineMd(p) + "</p>"; }).join("") + "</div>";
    }
    h += '<div class="chapter-progress"><div class="chapter-progress-head"><span class="w-mono">本章进度</span><span class="w-mono" data-ch-progress-text>已掌握 ' + chStat.mastered + " / " + chStat.total + ' 小节</span></div><div class="bar"><i data-ch-progress-bar style="width:' + pct.toFixed(1) + '%"></i></div></div>';
    h += "</header>";

    secs.forEach(function (sec) { h += sectionHtml(ch, sec); });
    h += chapterEndHtml(ch);
    h += "</div>" + tocHtml(ch) + "</div>";
    mainEl.innerHTML = h;

    secs.forEach(function (sec) { mountWidgets(sec); });
    secs.forEach(function (sec) {
      var card = mainEl.querySelector('.qa-card[data-section-id="' + cssEsc(sec.id) + '"]');
      bindSectionQa(ch, sec, card);
    });
    bindNotes();
    setupTocObserver();

    if (target) {
      setTocActive(target.id);
      requestAnimationFrame(function () {
        var secEl = document.getElementById(target.id);
        if (secEl) scrollToEl(secEl);
      });
    } else {
      window.scrollTo(0, 0);
      setTocActive(secs[0] ? secs[0].id : "");
    }
  }

  /* ============================================================
   * QA 渲染与判题（章节页、错题本、随机自测共用）
   * ============================================================ */
  function qaItemHtml(q, opts) {
    opts = opts || {};
    var ans = opts.answer !== undefined ? opts.answer : store.answers[q.id];
    var answered = !!(ans && typeof ans.choice === "number");
    var choices = Array.isArray(q.choices) ? q.choices : [];
    var letters = ["A", "B", "C", "D", "E", "F"];
    var h = '<div class="qa-item" data-qid="' + esc(q.id) + '">';
    if (opts.meta) h += '<div class="qa-meta">' + opts.meta + "</div>";
    h += '<div class="qa-q"><span class="qa-num w-mono">' + esc(opts.number || "") + "</span><p>" + inlineMd(q.q || "") + "</p></div>";
    h += '<div class="qa-options">';
    choices.forEach(function (c, i) {
      var cls = "qa-option";
      var mark = "";
      if (answered) {
        if (i === q.answer) {
          cls += " is-correct";
          mark = '<span class="qa-mark is-ok">' + ico("check") + "</span>";
        } else if (i === ans.choice) {
          cls += " is-wrong";
          mark = '<span class="qa-mark is-bad">' + ico("x") + "</span>";
        } else {
          cls += " is-dim";
        }
      }
      h += '<button type="button" class="' + cls + '" data-choice="' + i + '"' + (answered ? " disabled" : "") + ">" +
        '<span class="qa-letter w-mono">' + (letters[i] || String(i + 1)) + '</span><span class="qa-option-text">' + inlineMd(c) + "</span>" + (mark || '<span class="qa-mark"></span>') + "</button>";
    });
    h += "</div>";
    if (answered) {
      var ok = ans.correct === true;
      h += '<div class="qa-explain" aria-live="polite">' +
        '<div class="qa-result ' + (ok ? "is-ok" : "is-bad") + '">' + ico(ok ? "check" : "x") + "<span>" + (ok ? "回答正确" : "回答不正确") + "</span></div>" +
        '<p class="qa-explain-text">' + inlineMd(q.explain || "") + "</p>" +
        (q.source ? '<div class="qa-source-row"><span class="qa-source w-mono">来源：' + esc(q.source) + "</span></div>" : "") +
        (opts.allowRedo !== false ? '<div class="qa-actions"><button type="button" class="link-btn" data-qa-redo>' + esc(opts.redoLabel || "重做本题") + "</button></div>" : "") +
      "</div>";
    }
    h += "</div>";
    return h;
  }

  /* 通用 QA 列表：渲染 + 选项提交 + 重做。onAnswer / onRedo 在替换 DOM 前调用，便于调用方同步状态。 */
  function mountQaList(container, questions, opts) {
    opts = opts || {};
    function one(q, i) {
      return qaItemHtml(q, {
        number: opts.numberFor ? opts.numberFor(q, i) : pad2(i + 1),
        meta: opts.metaFor ? opts.metaFor(q, i) : "",
        answer: opts.answerFor ? opts.answerFor(q, i) : undefined,
        allowRedo: opts.allowRedo,
        redoLabel: opts.redoLabel
      });
    }
    container.innerHTML = questions.map(one).join("");
    container.addEventListener("click", function (e) {
      var item = e.target.closest(".qa-item");
      if (!item || !container.contains(item)) return;
      var qid = item.getAttribute("data-qid");
      var ctx = Q_CTX[qid];
      if (!ctx) return;
      var q = ctx.q;
      var i = questions.indexOf(q);
      if (i === -1) return;
      var optBtn = e.target.closest(".qa-option");
      if (optBtn) {
        if (optBtn.disabled) return;
        var choice = Number(optBtn.getAttribute("data-choice"));
        var correct = choice === q.answer;
        store.answers[qid] = { choice: choice, correct: correct, ts: Date.now() };
        saveStore();
        if (opts.onAnswer) opts.onAnswer(q, { choice: choice, correct: correct }, i);
        if (item.isConnected) {
          var tmp = document.createElement("div");
          tmp.innerHTML = one(q, i);
          if (tmp.firstElementChild) item.replaceWith(tmp.firstElementChild);
        }
        return;
      }
      if (e.target.closest("[data-qa-redo]")) {
        /* onRedo 返回 false 表示调用方自行处理重做（例如错题本原地重练，不删除错题记录） */
        if (opts.onRedo && opts.onRedo(q, i) === false) return;
        delete store.answers[qid];
        saveStore();
        if (opts.onRedo) opts.onRedo(q, i);
        if (item.isConnected) {
          var tmp2 = document.createElement("div");
          tmp2.innerHTML = one(q, i);
          if (tmp2.firstElementChild) item.replaceWith(tmp2.firstElementChild);
        }
      }
    });
  }

  /* ============================================================
   * 自测与错题
   * ============================================================ */
  function statStripHtml() {
    var s = stats();
    return '<div class="stat-strip">' +
      '<div class="stat-cell"><span class="w-tag">已答题目</span><span class="stat-val w-mono">' + s.answered + " <i>/ " + s.totalQuestions + "</i></span></div>" +
      '<div class="stat-cell"><span class="w-tag">正确率</span><span class="stat-val w-mono">' + (s.answered ? s.accuracy + "%" : "—") + "</span></div>" +
      '<div class="stat-cell"><span class="w-tag">已掌握小节</span><span class="stat-val w-mono">' + s.mastered + " <i>/ " + s.totalSections + "</i></span></div>" +
      '<div class="stat-cell"><span class="w-tag">错题</span><span class="stat-val w-mono' + (s.wrong.length ? " is-bad" : "") + '">' + s.wrong.length + "</span></div>" +
    "</div>";
  }
  function refreshReviewStats() {
    var strip = mainEl.querySelector(".stat-strip");
    if (!strip) return;
    var tmp = document.createElement("div");
    tmp.innerHTML = statStripHtml();
    if (tmp.firstElementChild) strip.replaceWith(tmp.firstElementChild);
  }
  function paintWrongList() {
    var wrap = mainEl.querySelector("[data-wrong-list]");
    if (!wrap) return;
    var wrong = stats().wrong;
    var countEl = mainEl.querySelector("#wrong-panel .panel-count");
    if (countEl) countEl.textContent = wrong.length + " 题";
    if (!wrong.length) {
      wrap.innerHTML = '<div class="empty-inline"><p>还没有错题——去学几节，或来一组随机自测。</p><button type="button" class="btn btn-sm" data-random-start>随机自测</button></div>';
      var b = wrap.querySelector("[data-random-start]");
      if (b) b.addEventListener("click", function () { startRandomQuiz(true); });
      return;
    }
    wrap.innerHTML = "";
    wrong.forEach(function (x) {
      var row = document.createElement("div");
      row.className = "wrong-item";
      var idx = (Array.isArray(x.section.quiz) ? x.section.quiz : []).indexOf(x.q);
      row.innerHTML = '<div class="wrong-meta-wrap"><a class="wrong-meta" href="#/learn/' + esc(x.chapter.id) + "/" + esc(x.section.id) + '"><span class="book-badge book-a">' + esc(x.section.number || "") + "</span><span>" + esc(x.chapter.title || "") + " · " + esc(x.section.title || "") + '</span></a></div><div class="wrong-qa" data-wrong-qa></div>';
      wrap.appendChild(row);
      var holder = row.querySelector("[data-wrong-qa]");
      mountQaList(holder, [x.q], {
        numberFor: function () { return pad2(idx >= 0 ? idx + 1 : 1); },
        answerFor: function (q) { return wrongRetry[q.id] ? null : undefined; },
        redoLabel: "重练这道题",
        onAnswer: function (q) {
          delete wrongRetry[q.id];
          refreshReviewStats();
          paintWrongList();
        },
        onRedo: function (q) {
          wrongRetry[q.id] = true;
          paintWrongList();
          return false;
        }
      });
    });
  }
  function refreshReviewPanels() {
    refreshReviewStats();
    paintWrongList();
  }

  function startRandomQuiz(scrollToPanel) {
    var all = allQuestions();
    if (!all.length) return;
    var pool = all.slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool[i];
      pool[i] = pool[j];
      pool[j] = t;
    }
    var qs = pool.slice(0, Math.min(10, pool.length));
    randomQuiz = { active: true, questions: qs, idx: 0, answers: new Array(qs.length).fill(null), finished: false };
    paintRandom();
    if (scrollToPanel) {
      var panel = document.getElementById("random-panel");
      if (panel) {
        try {
          panel.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
        } catch (e) {}
      }
    }
  }
  function paintRandom() {
    var body = mainEl.querySelector("[data-random-body]");
    if (!body) return;
    if (!randomQuiz || !randomQuiz.active) {
      body.innerHTML = '<p class="random-intro">从全部已加载的题目中随机抽最多 10 题，一次一题，答完立刻看到解析。答题结果会写入学习档案，答错的题自动进入错题本。</p>' +
        '<div class="random-actions"><button type="button" class="btn btn-primary" data-random-start>' + ico("flask") + "开始随机自测</button></div>";
      var b = body.querySelector("[data-random-start]");
      if (b) b.addEventListener("click", function () { startRandomQuiz(false); });
      return;
    }
    var rq = randomQuiz;
    if (rq.finished) {
      var score = 0;
      rq.answers.forEach(function (a) { if (a && a.correct) score++; });
      var pct = rq.questions.length ? Math.round((score / rq.questions.length) * 100) : 0;
      var msg = pct >= 80 ? "掌握得不错，可以试试更难的章节。" : pct >= 50 ? "还有一些模糊的地方，回到错题本再看一遍解析。" : "别急，先回错题本把解析读透，再抽一组。";
      body.innerHTML = '<div class="random-done"><div class="mini-label">RESULT</div><div class="random-score w-mono">本组得分 <b>' + score + "</b> / " + rq.questions.length + '</div><div class="bar random-bar"><i style="width:' + pct + '%"></i></div><p class="random-done-text">' + msg + '</p><div class="random-actions"><button type="button" class="btn btn-primary" data-random-again>再抽一组</button><button type="button" class="btn" data-random-back>回到错题本</button></div></div>';
      body.querySelector("[data-random-again]").addEventListener("click", function () { startRandomQuiz(false); });
      body.querySelector("[data-random-back]").addEventListener("click", function () {
        randomQuiz = { active: false, questions: [], idx: 0, answers: [], finished: false };
        paintRandom();
        var wp = document.getElementById("wrong-panel");
        if (wp) {
          try {
            wp.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
          } catch (e) {}
        }
      });
      return;
    }
    var x = rq.questions[rq.idx];
    body.innerHTML = '<div class="random-head"><span class="w-mono random-count">第 ' + (rq.idx + 1) + " / " + rq.questions.length + ' 题</span><a class="random-src" href="#/learn/' + esc(x.chapter.id) + "/" + esc(x.section.id) + '">' + esc(x.section.number || "") + " " + esc(x.section.title || "") + '</a></div><div class="random-qa" data-random-qa></div><div class="random-foot" data-random-foot></div>';
    var holder = body.querySelector("[data-random-qa]");
    mountQaList(holder, [x.q], {
      numberFor: function () { return pad2(rq.idx + 1); },
      answerFor: function () { return rq.answers[rq.idx] || null; },
      allowRedo: false,
      onAnswer: function (q, res) {
        rq.answers[rq.idx] = { choice: res.choice, correct: res.correct };
        var foot = body.querySelector("[data-random-foot]");
        if (foot) {
          var last = rq.idx >= rq.questions.length - 1;
          foot.innerHTML = '<button type="button" class="btn btn-primary" data-random-next>' + (last ? "查看本组结果" : "下一题") + ico("arrowRight") + "</button>";
          foot.querySelector("[data-random-next]").addEventListener("click", function () {
            if (rq.idx < rq.questions.length - 1) rq.idx++;
            else rq.finished = true;
            paintRandom();
          });
        }
        refreshReviewPanels();
      }
    });
  }
  function renderReview() {
    currentRoute = { name: "review" };
    document.title = "自测与错题 · " + (META.title || "AI Agent 设计入门");
    setCrumbs([{ label: "首页", href: "#/" }, { label: "自测与错题" }]);
    mainEl.className = "content";
    randomQuiz = { active: false, questions: [], idx: 0, answers: [], finished: false };
    wrongRetry = {};
    var h = '<div class="page-head"><p class="eyebrow">REVIEW</p><h1 class="page-title">自测与错题</h1><p class="page-lead">答错的题会自动进入错题本；也可以随时抽一组随机题，检验自己是否真的记住了。</p></div>';
    h += statStripHtml();
    h += '<div class="review-stack">' +
      '<section class="panel wrong-panel" id="wrong-panel"><div class="panel-head"><div><div class="mini-label">MISTAKES</div><h2>错题本</h2></div><span class="panel-count w-mono"></span></div><div class="wrong-list" data-wrong-list></div></section>' +
      '<section class="panel random-panel" id="random-panel"><div class="panel-head"><div><div class="mini-label">RANDOM QUIZ</div><h2>随机自测</h2></div><span class="panel-count w-mono">最多 10 题</span></div><div class="random-body" data-random-body></div></section>' +
    "</div>";
    mainEl.innerHTML = h;
    paintWrongList();
    paintRandom();
    window.scrollTo(0, 0);
  }

  /* ============================================================
   * 术语表
   * ============================================================ */
  function renderGlossary(term) {
    currentRoute = { name: "glossary", term: term || null };
    document.title = "术语表 · " + (META.title || "AI Agent 设计入门");
    setCrumbs([{ label: "首页", href: "#/" }, { label: "术语表" }]);
    mainEl.className = "content";
    var list = glossary();
    var h = '<div class="page-head"><p class="eyebrow">GLOSSARY</p><h1 class="page-title">术语表</h1><p class="page-lead">共 ' + list.length + " 条 · 来自两本书的术语与概念</p></div>";
    if (!list.length) {
      h += '<div class="empty-inline"><p>术语表正在整理中，稍后再来看看。</p><a class="btn btn-sm" href="#/">回到首页</a></div>';
      mainEl.innerHTML = h;
      window.scrollTo(0, 0);
      return;
    }
    h += '<div class="gloss-toolbar"><label class="gloss-search"><span class="gloss-search-ico">' + ico("search") + '</span><input type="text" id="gloss-filter" placeholder="过滤术语：中文、英文或释义…" autocomplete="off" spellcheck="false" aria-label="过滤术语" value="' + esc(term || "") + '"><button type="button" class="gloss-clear" id="gloss-clear" aria-label="清空过滤" hidden>' + ico("x") + '</button></label><span class="gloss-count w-mono" id="gloss-count"></span></div>';
    h += '<div class="gloss-grid" id="gloss-grid">';
    list.forEach(function (g, i) {
      var ch = g.chapter ? getChapter(g.chapter) : null;
      var chapterHtml = "";
      if (g.chapter) {
        if (ch) chapterHtml = '<a class="gloss-chapter" href="#/learn/' + esc(ch.id) + '">→ 去第 ' + esc(ch.number) + " 章 · " + esc(ch.title) + "</a>";
        else chapterHtml = '<span class="gloss-chapter is-plain">第 ' + esc(String(g.chapter).replace(/^ch0?/, "")) + " 章</span>";
      }
      h += '<article class="gloss-card" id="g-' + i + '" data-gloss="' + i + '">' +
        '<div class="gloss-head"><h3 class="gloss-term">' + esc(g.term || "") + "</h3>" + (g.en ? '<span class="gloss-en w-mono">' + esc(g.en) + "</span>" : "") + "</div>" +
        '<p class="gloss-def">' + inlineMd(g.def || "") + "</p>" +
        '<div class="gloss-foot">' + (g.source ? '<span class="gloss-source w-mono">' + esc(g.source) + "</span>" : "") + chapterHtml + "</div>" +
      "</article>";
    });
    h += '</div><div class="empty-inline gloss-empty" id="gloss-empty" hidden><p>没有匹配的术语，换个关键词试试。</p></div>';
    mainEl.innerHTML = h;
    window.scrollTo(0, 0);

    var input = document.getElementById("gloss-filter");
    var clearBtn = document.getElementById("gloss-clear");
    var emptyEl = document.getElementById("gloss-empty");
    var countEl = document.getElementById("gloss-count");
    var cards = mainEl.querySelectorAll(".gloss-card");
    var hays = list.map(function (g) {
      return [g.term, g.en, g.def, g.source].filter(Boolean).join(" ").toLowerCase();
    });
    function applyFilter() {
      var q = input.value.trim().toLowerCase();
      if (clearBtn) clearBtn.hidden = !q;
      var shown = 0;
      cards.forEach(function (card, i) {
        var ok = !q || hays[i].indexOf(q) !== -1;
        card.hidden = !ok;
        if (ok) shown++;
      });
      if (emptyEl) emptyEl.hidden = shown > 0;
      if (countEl) countEl.textContent = q ? "显示 " + shown + " / " + list.length + " 条" : "共 " + list.length + " 条";
    }
    input.addEventListener("input", applyFilter);
    applyFilter();
    clearBtn.addEventListener("click", function () {
      input.value = "";
      applyFilter();
      input.focus();
    });
    if (term) {
      var tl = String(term).toLowerCase();
      var hitIdx = -1;
      list.forEach(function (g, i) {
        if (hitIdx === -1 && String(g.term || "").toLowerCase() === tl) hitIdx = i;
      });
      if (hitIdx === -1) {
        list.forEach(function (g, i) {
          if (hitIdx === -1 && String(g.term || "").toLowerCase().indexOf(tl) !== -1) hitIdx = i;
        });
      }
      if (hitIdx >= 0) {
        var hitCard = document.getElementById("g-" + hitIdx);
        if (hitCard) {
          hitCard.classList.add("is-hit");
          requestAnimationFrame(function () {
            try {
              hitCard.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
            } catch (e) {}
          });
        }
      }
    }
  }

  /* ============================================================
   * 学习档案
   * ============================================================ */
  function exportProgress() {
    try {
      var blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "ai-agent-progress.json";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a);
        URL.revokeObjectURL(url);
      }, 600);
    } catch (e) {}
  }
  function renderProgress() {
    currentRoute = { name: "progress" };
    document.title = "学习档案 · " + (META.title || "AI Agent 设计入门");
    setCrumbs([{ label: "首页", href: "#/" }, { label: "学习档案" }]);
    mainEl.className = "content";
    var s = stats();
    var total = s.totalSections;
    var ratio = total ? s.mastered / total : 0;
    var R = 54;
    var C = 2 * Math.PI * R;
    var dash = (C * ratio).toFixed(2);
    var h = '<div class="page-head"><p class="eyebrow">PROGRESS</p><h1 class="page-title">学习档案</h1><p class="page-lead">所有数据只保存在本机浏览器里，换设备或清理浏览器数据后不会同步。</p></div>';
    h += '<section class="overview-card"><div class="ring-wrap">' +
      '<svg class="ring" viewBox="0 0 132 132" role="img" aria-label="已掌握 ' + s.mastered + " / " + total + ' 小节"><circle class="ring-bg" cx="66" cy="66" r="' + R + '"/><circle class="ring-fg' + (s.mastered === 0 ? " is-empty" : "") + '" cx="66" cy="66" r="' + R + '" stroke-dasharray="' + dash + " " + C.toFixed(2) + '"/></svg>' +
      '<div class="ring-center"><span class="ring-num w-mono">' + s.mastered + "<i> / " + total + '</i></span><span class="ring-label">已掌握小节</span></div></div>' +
      '<div class="overview-stats">' +
        '<div class="ov-stat"><span class="w-tag">已答题目</span><span class="ov-val w-mono">' + s.answered + "<i> / " + s.totalQuestions + "</i></span></div>" +
        '<div class="ov-stat"><span class="w-tag">正确率</span><span class="ov-val w-mono">' + (s.answered ? s.accuracy + "%" : "—") + "</span></div>" +
        '<div class="ov-stat"><span class="w-tag">笔记条数</span><span class="ov-val w-mono">' + s.notes + "</span></div>" +
      "</div></section>";

    var lastCh = store.last && store.last.chapterId ? getChapter(store.last.chapterId) : null;
    if (lastCh) {
      var lastSec = store.last.sectionId ? findSection(lastCh.id, store.last.sectionId) : null;
      h += '<div class="last-card"><div><span class="w-tag">最近学习</span><p class="last-text">上次学到：第 ' + esc(lastCh.number) + " 章 · " + esc(lastSec ? lastSec.number + " " + lastSec.title : lastCh.title) + '</p></div><a class="btn btn-primary btn-sm" href="' + chapterHash(lastCh, lastSec) + '">继续' + ico("arrowRight") + "</a></div>";
    }

    h += '<section class="progress-parts">';
    parts().forEach(function (part) {
      var ids = chapterOrder().filter(function (id) {
        var ch = getChapter(id);
        return (ch ? ch.part : FALLBACK_PARTS[id]) === part.id;
      });
      if (!ids.length) return;
      h += '<div class="progress-part"><div class="progress-part-head"><span class="w-mono">' + esc(part.tag || "") + "</span><h2>" + esc(part.title || "") + "</h2></div>";
      ids.forEach(function (id) {
        var ch = getChapter(id);
        if (!ch) {
          h += '<div class="progress-row is-missing"><span class="progress-num w-mono">' + esc(String(id).replace(/^ch/, "")) + '</span><span class="progress-title">内容准备中</span></div>';
          return;
        }
        var st = chapterStats(ch);
        var pct = st.total ? Math.round((st.mastered / st.total) * 100) : 0;
        h += '<a class="progress-row" href="#/learn/' + esc(ch.id) + '"><span class="progress-num w-mono">' + esc(pad2(ch.number != null ? ch.number : "")) + "</span>" +
          '<span class="progress-main"><span class="progress-title">' + esc(ch.title || "") + '</span><span class="bar progress-bar"><i style="width:' + pct + '%"></i></span></span>' +
          '<span class="progress-meta w-mono">已掌握 ' + st.mastered + "/" + st.total + " · QA 正确 " + st.qCorrect + "/" + st.qTotal + "</span>" +
          '<span class="progress-go">继续学习' + ico("arrowRight") + "</span></a>";
      });
      h += "</div>";
    });
    h += "</section>";

    h += '<section class="data-card"><div><div class="mini-label">DATA</div><h2>数据管理</h2><p class="data-text">导出为 JSON 备份，或清空本机的学习进度（答案、笔记、清单、访问记录）。</p></div>' +
      '<div class="data-actions"><button type="button" class="btn" id="export-btn">' + ico("download") + '导出学习数据</button><button type="button" class="btn btn-danger" id="reset-btn">' + ico("reset") + "重置全部进度</button></div></section>";
    h += '<p class="page-note">数据只保存在本机浏览器 localStorage（键名 <code>' + esc(STORAGE_KEY) + "</code>），不会上传到任何服务器。</p>";
    mainEl.innerHTML = h;
    window.scrollTo(0, 0);

    var ex = document.getElementById("export-btn");
    if (ex) ex.addEventListener("click", exportProgress);
    var rs = document.getElementById("reset-btn");
    if (rs) {
      rs.addEventListener("click", function () {
        if (window.confirm("确定要重置全部学习进度吗？答案、笔记、清单与访问记录都会被清空，且无法恢复。")) {
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch (e) {}
          window.location.reload();
        }
      });
    }
  }

  /* ============================================================
   * 来源说明
   * ============================================================ */
  function renderSources() {
    currentRoute = { name: "sources" };
    document.title = "来源与说明 · " + (META.title || "AI Agent 设计入门");
    setCrumbs([{ label: "首页", href: "#/" }, { label: "来源说明" }]);
    mainEl.className = "content";
    var bks = books();
    var h = '<div class="page-head"><p class="eyebrow">SOURCES</p><h1 class="page-title">来源与说明</h1><p class="page-lead">课程内容是对两本开源书的主题式整理（非官方学习整理，遵循原书许可），所有引用都标注了书页页码，方便回到原文核对。</p></div>';

    h += '<div class="source-books">';
    ["A", "B"].forEach(function (code) {
      var bk = bks[code] || {};
      var cls = code === "B" ? "book-b" : "book-a";
      h += '<article class="source-book"><div class="source-book-head"><span class="book-badge book-badge-lg ' + cls + '">' + code + "</span><div><h2>" + esc(bk.title || (code === "A" ? "深入理解 AI Agent：设计原理与工程实践" : "智能体 AI 权威指南")) + '</h2><p class="book-author">' + esc([bk.author, bk.edition].filter(Boolean).join(" · ")) + "</p></div></div>" +
        '<dl class="book-dl">' +
          '<div><dt>角色</dt><dd>' + esc(bk.role || "") + "</dd></div>" +
          "<div><dt>页码规则</dt><dd><code>" + esc(bk.pageRule || "") + "</code></dd></div>" +
          "<div><dt>许可</dt><dd><a class=\"ext-link\" href=\"" + (code === "A" ? "https://www.apache.org/licenses/LICENSE-2.0" : "https://creativecommons.org/licenses/by-nc-sa/4.0/") + "\" target=\"_blank\" rel=\"noopener\">" + esc(bk.license || "") + ico("external") + "</a></dd></div>" +
        "</dl>" +
        '<div class="book-links">' + (bk.url ? '<a class="ext-link" href="' + esc(bk.url) + '" target="_blank" rel="noopener">GitHub 仓库' + ico("external") + "</a>" : "") +
        (bk.online ? '<a class="ext-link" href="' + esc(bk.online) + '" target="_blank" rel="noopener">在线阅读' + ico("external") + "</a>" : "") + "</div></article>";
    });
    h += "</div>";

    h += '<section class="src-section"><div class="mini-label">HOW TO READ</div><h2>怎么读引用</h2>' +
      "<p>正文与出处里会出现两种来源标记：<code>[A]</code> 指《深入理解 AI Agent》，<code>[B]</code> 指《智能体 AI 权威指南》。例如：</p>" +
      '<ul class="src-examples"><li><code>[A] 第1章 §1.2 · p.19</code> —— A 书第 1 章第 1.2 节，书页第 19 页（对应 PDF 第 27 页，因为书页 = PDF 页码 − 8）。</li>' +
      "<li><code>[B] 第1章 §1.1.2 · p.8</code> —— B 书第 1 章第 1.1.2 节，书页第 8 页（B 书书页与 PDF 页码一致）。</li></ul>" +
      '<div class="src-forms">' +
        '<div class="src-form"><span class="w-tag">① 正文引用块</span><p>正文中的引文卡片：逐字摘录原书短句，下方标注书徽、章节与书页页码。</p></div>' +
        '<div class="src-form"><span class="w-tag">② 本节来源</span><p>每节末尾的「本节来源」：列出该节依据的章节范围、书页与一句话说明。</p></div>' +
        '<div class="src-form"><span class="w-tag">③ QA 出处</span><p>自测题解析下方的 <code>来源：A §1.2 p.19</code>：说明这道题依据的原文位置。</p></div>' +
      "</div></section>";

    h += '<section class="src-section"><div class="mini-label">CHAPTER SOURCES</div><h2>课程如何取材</h2>' +
      "<p>本课程不是逐章翻译，而是按主题重新组织的自学路径：每一章对应两本书中的若干章节，并补充了交互实验与自测题。各章主要来源如下：</p><ul class=\"src-chapters\">";
    chapterOrder().forEach(function (id) {
      var ch = getChapter(id);
      if (!ch) return;
      var seen = {};
      var refs = [];
      chapterSections(ch).forEach(function (sec) {
        (Array.isArray(sec.sources) ? sec.sources : []).forEach(function (s) {
          var key = (s.book || "") + "|" + (s.ref || "");
          if (!seen[key]) {
            seen[key] = true;
            refs.push((s.book || "") + " " + (s.ref || ""));
          }
        });
      });
      h += '<li><span class="src-ch-num w-mono">' + esc(pad2(ch.number != null ? ch.number : "")) + '</span><span class="src-ch-title">' + esc(ch.title || "") + '</span><span class="src-ch-refs w-mono">' + esc(refs.join(" · ") || "—") + "</span></li>";
    });
    h += "</ul></section>";

    h += '<section class="src-section"><div class="mini-label">VERSION</div><h2>版本与声明</h2><ul class="src-version">' +
      "<li>课程版本：<code>v" + esc(META.version || "1.0") + "</code>，更新于 <code>" + esc(META.updated || "2026-12-23") + "</code>。</li>" +
      "<li>内容以原书最新版为准；如发现与原文有出入，请以原书为准，并欢迎反馈更正。</li>" +
      "<li>本课程是独立的学习整理项目，与两位作者及原书出版方无关联，未获其背书；书名、引文与相关标识的权利归原作者所有。</li></ul></section>";

    h += '<section class="src-section"><div class="mini-label">LICENSE &amp; COPYRIGHT</div><h2>版权与许可声明</h2><ul class="src-version">' +
      "<li><strong>书 A</strong>：《深入理解 AI Agent：设计原理与工程实践》© 2025 Bojie Li（李博杰），以 <a class=\"ext-link\" href=\"https://www.apache.org/licenses/LICENSE-2.0\" target=\"_blank\" rel=\"noopener\">Apache License 2.0</a> 许可开源。本站对其内容做了主题式摘编、改写与再组织（并新增导读、QA 与交互实验），保留原作者版权声明与许可声明，并在此说明修改；完整许可文本见仓库 <code>LICENSES/Apache-2.0.txt</code>。</li>" +
      "<li><strong>书 B</strong>：《智能体 AI 权威指南》© yeasy，以 <a class=\"ext-link\" href=\"https://creativecommons.org/licenses/by-nc-sa/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY-NC-SA 4.0</a> 许可发布。本站对其内容进行了署名、非商业性的改编与再组织（摘要、短摘录、新增 QA 与交互实验），相关改编内容以相同许可 CC BY-NC-SA 4.0 共享；完整许可文本见仓库 <code>LICENSES/CC-BY-NC-SA-4.0.txt</code>。</li>" +
      "<li>除另有注明外，本站原创的课程组织、交互实验、自测题与代码同样以 CC BY-NC-SA 4.0 共享：可署名、非商业性分享与改编，需以相同方式共享。</li>" +
      "<li>本站免费公开、无广告、无付费内容，仅用于个人学习与交流；如权利人认为某处引用不妥，请通过仓库 Issues 联系修改或删除。</li></ul></section>";

    var res = resources();
    if (res.length) {
      h += '<section class="src-section"><div class="mini-label">FURTHER READING</div><h2>延伸资源</h2>';
      res.forEach(function (group) {
        var items = group && Array.isArray(group.items) ? group.items : [];
        if (!items.length) return;
        h += '<div class="res-group"><h3>' + esc(group.group || "") + "</h3>" + (group.desc ? '<p class="res-group-desc">' + esc(group.desc) + "</p>" : "") + '<ul class="res-list">' + items.map(function (it) {
          return '<li>' + (it.tag ? '<span class="res-tag w-mono">' + esc(it.tag) + "</span>" : "") + '<a class="ext-link" href="' + esc(it.url || "#") + '" target="_blank" rel="noopener">' + esc(it.title || it.url || "") + ico("external") + "</a>" + (it.desc ? '<span class="res-desc">' + esc(it.desc) + "</span>" : "") + "</li>";
        }).join("") + "</ul></div>";
      });
      h += "</section>";
    }
    h += '<p class="page-note">发现引用页码或表述有误？请以两本原书为准。课程版本 ' + esc(META.version || "1.0") + " · " + esc(META.updated || "") + "。</p>";
    mainEl.innerHTML = h;
    window.scrollTo(0, 0);
  }

  /* ============================================================
   * 搜索
   * ============================================================ */
  var searchIndex = [];
  var searchState = { results: [], active: 0, tokens: [], lastFocus: null };

  function buildSearchIndex() {
    searchIndex = [];
    chapterOrder().forEach(function (id) {
      var ch = getChapter(id);
      if (!ch) return;
      var introPlain = String(ch.intro || "").replace(/\*\*/g, "").replace(/`/g, "");
      searchIndex.push({
        type: "章",
        title: ch.title || "",
        sub: ch.subtitle || "",
        body: introPlain,
        href: "#/learn/" + ch.id,
        hayTitle: (ch.title || "") + " " + (ch.subtitle || ""),
        hayBody: introPlain,
        order: searchIndex.length
      });
      chapterSections(ch).forEach(function (sec) {
        var pieces = [sec.lead || ""];
        (Array.isArray(sec.takeaways) ? sec.takeaways : []).forEach(function (t) { pieces.push(t); });
        (Array.isArray(sec.body) ? sec.body : []).forEach(function (b) {
          if (!b || typeof b !== "object") return;
          if (typeof b.text === "string") pieces.push(b.text);
          if (Array.isArray(b.items)) {
            b.items.forEach(function (it) {
              if (typeof it === "string") pieces.push(it);
              else if (it && typeof it.text === "string") pieces.push((it.title ? it.title + " " : "") + it.text);
            });
          }
          if (b.type === "table") {
            (Array.isArray(b.head) ? b.head : []).forEach(function (c) { pieces.push(c); });
            (Array.isArray(b.rows) ? b.rows : []).forEach(function (r) { if (Array.isArray(r)) pieces.push(r.join(" ")); });
          }
          if (b.type === "compare") {
            [b.left, b.right].forEach(function (side) {
              if (!side) return;
              pieces.push(side.title || "");
              (Array.isArray(side.items) ? side.items : []).forEach(function (it) { pieces.push(it); });
            });
          }
          if (b.type === "code" && typeof b.code === "string") pieces.push(b.code);
        });
        var body = pieces.join(" ").replace(/\*\*/g, "").replace(/`/g, "");
        searchIndex.push({
          type: "小节",
          title: sec.title || "",
          sub: ch.title || "",
          body: body,
          href: "#/learn/" + ch.id + "/" + sec.id,
          hayTitle: (sec.title || "") + " " + (sec.number || ""),
          hayBody: body,
          order: searchIndex.length
        });
      });
    });
    glossary().forEach(function (g) {
      searchIndex.push({
        type: "术语",
        title: g.term || "",
        sub: g.en || "",
        body: g.def || "",
        href: "#/glossary/" + encodeURIComponent(g.term || ""),
        hayTitle: (g.term || "") + " " + (g.en || ""),
        hayBody: (g.def || "") + " " + (g.source || ""),
        order: searchIndex.length
      });
    });
  }

  function runSearch(query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    var tokens = q.split(/\s+/).filter(Boolean);
    var out = [];
    searchIndex.forEach(function (item) {
      var hay = (item.hayTitle + " " + item.hayBody + " " + item.sub).toLowerCase();
      var all = true;
      tokens.forEach(function (t) { if (hay.indexOf(t) === -1) all = false; });
      if (!all) return;
      var titleLower = item.hayTitle.toLowerCase();
      var titleHits = 0;
      tokens.forEach(function (t) { if (titleLower.indexOf(t) !== -1) titleHits++; });
      var allTitle = titleHits === tokens.length ? 1 : 0;
      out.push({ item: item, score: allTitle * 100 + titleHits * 10, order: item.order });
    });
    out.sort(function (a, b) { return b.score - a.score || a.order - b.order; });
    return out.slice(0, 12);
  }

  function highlightMatch(text, tokens) {
    var raw = String(text == null ? "" : text);
    if (!tokens.length) return esc(raw);
    var lower = raw.toLowerCase();
    if (lower.length !== raw.length) return esc(raw);
    var ranges = [];
    tokens.forEach(function (t) {
      if (!t) return;
      var from = 0;
      var idx;
      while ((idx = lower.indexOf(t, from)) !== -1) {
        ranges.push([idx, idx + t.length]);
        from = idx + t.length;
        if (ranges.length > 40) break;
      }
    });
    if (!ranges.length) return esc(raw);
    ranges.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) {
        if (r[1] > last[1]) last[1] = r[1];
      } else {
        merged.push([r[0], r[1]]);
      }
    });
    var out = "";
    var pos = 0;
    merged.forEach(function (r) {
      if (r[0] > pos) out += esc(raw.slice(pos, r[0]));
      out += "<mark>" + esc(raw.slice(r[0], r[1])) + "</mark>";
      pos = r[1];
    });
    out += esc(raw.slice(pos));
    return out;
  }

  function makeSnippet(item, tokens) {
    var body = String(item.body || "").replace(/\s+/g, " ").trim();
    if (!body) return "";
    var lower = body.toLowerCase();
    var first = -1;
    tokens.forEach(function (t) {
      var i = lower.indexOf(t);
      if (i !== -1 && (first === -1 || i < first)) first = i;
    });
    if (first === -1) return body.length > 78 ? body.slice(0, 78) + "…" : body;
    var start = Math.max(0, first - 28);
    var end = Math.min(body.length, first + 64);
    return (start > 0 ? "…" : "") + body.slice(start, end) + (end < body.length ? "…" : "");
  }

  function renderSearchResults() {
    var q = searchInput.value;
    var tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var res = runSearch(q);
    searchState.results = res;
    searchState.tokens = tokens;
    if (searchState.active >= res.length) searchState.active = 0;
    if (!q.trim()) {
      searchResults.innerHTML = '<div class="search-empty"><p>输入关键词，搜索章节、小节与术语。</p><div class="search-suggests"><span class="w-tag">试试</span>' +
        ["上下文", "缓存", "ReAct", "评估", "工具调用"].map(function (t) {
          return '<button type="button" class="chip search-sug" data-sug="' + esc(t) + '">' + esc(t) + "</button>";
        }).join("") + "</div></div>";
      searchCount.textContent = "";
      return;
    }
    if (!res.length) {
      searchResults.innerHTML = '<div class="search-empty"><p>没有找到「' + esc(q.trim()) + "」相关的内容。</p></div>";
      searchCount.textContent = "0 条";
      return;
    }
    searchResults.innerHTML = res.map(function (r, i) {
      var it = r.item;
      var snippet = makeSnippet(it, tokens);
      return '<button type="button" class="sr-item' + (i === searchState.active ? " is-active" : "") + '" data-idx="' + i + '" role="option" aria-selected="' + (i === searchState.active) + '">' +
        '<span class="sr-type w-mono">' + it.type + "</span>" +
        '<span class="sr-main"><span class="sr-title">' + highlightMatch(it.title, tokens) + "</span>" +
        (it.sub ? '<span class="sr-sub">' + highlightMatch(it.sub, tokens) + "</span>" : "") +
        (snippet ? '<span class="sr-snippet">' + highlightMatch(snippet, tokens) + "</span>" : "") +
        "</span>" +
        '<span class="sr-arrow">' + ico("arrowRight") + "</span>" +
      "</button>";
    }).join("");
    searchCount.textContent = res.length + " 条结果";
  }
  function updateSearchActive() {
    var items = searchResults.querySelectorAll(".sr-item");
    items.forEach(function (el2, i) {
      var on = i === searchState.active;
      el2.classList.toggle("is-active", on);
      el2.setAttribute("aria-selected", on ? "true" : "false");
      if (on) {
        try {
          el2.scrollIntoView({ block: "nearest" });
        } catch (e) {}
      }
    });
  }
  function openSearch() {
    if (!overlayEl) return;
    if (!overlayEl.hidden) {
      searchInput.focus();
      return;
    }
    searchState.lastFocus = document.activeElement;
    overlayEl.hidden = false;
    document.documentElement.classList.add("search-open");
    document.body.classList.add("search-open");
    searchInput.value = "";
    searchState.active = 0;
    renderSearchResults();
    requestAnimationFrame(function () {
      overlayEl.classList.add("is-open");
      searchInput.focus();
    });
  }
  function closeSearch() {
    if (!overlayEl || overlayEl.hidden) return;
    overlayEl.classList.remove("is-open");
    overlayEl.hidden = true;
    document.documentElement.classList.remove("search-open");
    document.body.classList.remove("search-open");
    searchInput.value = "";
    var lf = searchState.lastFocus;
    searchState.lastFocus = null;
    if (lf && typeof lf.focus === "function") {
      try {
        lf.focus();
      } catch (e) {}
    }
  }
  function openSearchResult(idx) {
    var r = searchState.results[idx];
    if (!r) return;
    var href = r.item.href;
    closeSearch();
    if (location.hash === href) renderRoute();
    else location.hash = href;
  }
  function onSearchInput() {
    searchState.active = 0;
    renderSearchResults();
  }
  function onSearchKey(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (searchState.results.length) {
        searchState.active = (searchState.active + 1) % searchState.results.length;
        updateSearchActive();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (searchState.results.length) {
        searchState.active = (searchState.active - 1 + searchState.results.length) % searchState.results.length;
        updateSearchActive();
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (searchState.results.length) openSearchResult(searchState.active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeSearch();
    }
  }
  function onGlobalKey(e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (overlayEl && overlayEl.hidden) openSearch();
      else closeSearch();
      return;
    }
    if (e.key === "Escape") {
      if (overlayEl && !overlayEl.hidden) {
        closeSearch();
        return;
      }
      if (sidebarEl && sidebarEl.classList.contains("open")) {
        closeDrawer();
        return;
      }
    }
    if (e.key === "/" && overlayEl && overlayEl.hidden) {
      var t = e.target;
      var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select" || (t && t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      openSearch();
    }
  }

  /* ============================================================
   * 全局点击（滚动、复制、TOC）与复制工具
   * ============================================================ */
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      return false;
    }
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function onMainClick(e) {
    var scrollTarget = e.target.closest("[data-scroll]");
    if (scrollTarget) {
      e.preventDefault();
      var t = document.getElementById(scrollTarget.getAttribute("data-scroll"));
      if (t) {
        try {
          t.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
        } catch (err) {
          t.scrollIntoView();
        }
      }
      return;
    }
    var copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      var block = copyBtn.closest(".code-block");
      var codeEl = block ? block.querySelector("code") : null;
      if (!codeEl) return;
      copyText(codeEl.textContent || "").then(function (ok) {
        var span = copyBtn.querySelector("span");
        if (span) span.textContent = ok ? "已复制" : "复制失败";
        copyBtn.classList.toggle("is-done", ok);
        setTimeout(function () {
          if (span) span.textContent = "复制";
          copyBtn.classList.remove("is-done");
        }, 1600);
      });
      return;
    }
    var tocLink = e.target.closest(".toc-link");
    if (tocLink) {
      e.preventDefault();
      var sid = tocLink.getAttribute("data-toc");
      var secEl = document.getElementById(sid);
      if (secEl && currentRoute.name === "chapter") {
        scrollToEl(secEl);
        try {
          history.replaceState(null, "", "#/learn/" + currentRoute.chapterId + "/" + sid);
        } catch (err) {}
        store.last = { chapterId: currentRoute.chapterId, sectionId: sid, ts: Date.now() };
        saveStore();
        setTocActive(sid);
      }
    }
  }

  /* ============================================================
   * 路由
   * ============================================================ */
  function parseHash() {
    var raw = location.hash.replace(/^#\/?/, "");
    return raw.split("/").filter(Boolean).map(function (p) {
      try {
        return decodeURIComponent(p);
      } catch (e) {
        return p;
      }
    });
  }
  function renderRoute() {
    var p = parseHash();
    if (tocObserver) {
      tocObserver.disconnect();
      tocObserver = null;
    }
    if (p[0] === "learn" && p[1]) {
      renderChapter(p[1], p[2] || null);
    } else if (p[0] === "review") {
      renderReview();
    } else if (p[0] === "glossary") {
      renderGlossary(p[1] || null);
    } else if (p[0] === "progress") {
      renderProgress();
    } else if (p[0] === "sources") {
      renderSources();
    } else {
      renderHome();
      window.scrollTo(0, 0);
    }
    renderSidebar();
    closeDrawer();
  }

  /* ============================================================
   * 启动
   * ============================================================ */
  function init() {
    mainEl = document.getElementById("main");
    sidebarEl = document.getElementById("sidebar");
    crumbsEl = document.getElementById("crumbs");
    scrimEl = document.getElementById("scrim");
    menuBtn = document.getElementById("menu-btn");
    overlayEl = document.getElementById("search-overlay");
    searchInput = document.getElementById("search-input");
    searchResults = document.getElementById("search-results");
    searchCount = document.getElementById("search-count");

    buildQuestionMap();
    buildSearchIndex();

    menuBtn.addEventListener("click", function () {
      if (sidebarEl.classList.contains("open")) closeDrawer();
      else openDrawer();
    });
    scrimEl.addEventListener("click", closeDrawer);
    document.getElementById("theme-btn").addEventListener("click", toggleTheme);
    document.getElementById("topbar-search-btn").addEventListener("click", openSearch);
    document.getElementById("search-close").addEventListener("click", closeSearch);
    overlayEl.addEventListener("mousedown", function (e) {
      if (e.target === overlayEl) closeSearch();
    });
    searchInput.addEventListener("input", onSearchInput);
    searchInput.addEventListener("keydown", onSearchKey);
    searchResults.addEventListener("click", function (e) {
      var sug = e.target.closest("[data-sug]");
      if (sug) {
        searchInput.value = sug.getAttribute("data-sug");
        searchState.active = 0;
        renderSearchResults();
        searchInput.focus();
        return;
      }
      var item = e.target.closest(".sr-item");
      if (item) openSearchResult(Number(item.getAttribute("data-idx")));
    });
    document.addEventListener("keydown", onGlobalKey);
    window.addEventListener("hashchange", renderRoute);
    mainEl.addEventListener("click", onMainClick);
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1000 && sidebarEl.classList.contains("open")) closeDrawer();
    });

    var skip = document.querySelector(".skip-link");
    if (skip) {
      skip.addEventListener("click", function (e) {
        e.preventDefault();
        mainEl.focus();
        mainEl.scrollIntoView({ block: "start" });
      });
    }

    renderRoute();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
