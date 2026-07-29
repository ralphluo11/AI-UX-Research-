const DEMO_VERSION = 5;

const defaultState = {
  version: DEMO_VERSION,
  study: {
    id: "study_cooling_2026",
    title: "冷藏室温度体验探索",
    decision: "确定下一代冷藏室温度管理功能的优先改进方向",
    goal: "理解家庭用户在不同使用情境下对冷藏室温度分布、恢复速度和食物保存效果的真实体验。",
    target: "过去 6 个月持续使用多门冰箱、每周做饭 4 次以上的家庭主要使用者",
    questions: [
      "用户在什么情境下感受到温度不均？",
      "温度问题如何影响食物保存与使用行为？",
      "用户如何理解和应对这些问题？",
    ],
    hypotheses: [
      "食物摆放位置影响局部温度体验",
      "高频开门影响用户对恢复速度的判断",
      "用户不理解当前模式与使用场景的对应关系",
    ],
    scope: "Freshness Center / 冷藏室温度管理",
    duration: 15,
    language: "简体中文",
    status: "live",
    guidePublished: true,
  },
  guide: [
    {
      id: "g1",
      text: "最近一次使用冰箱时，有没有遇到让你困扰的温度问题？",
      intent: "建立真实事件与问题范围",
      rq: "RQ1",
      signal: "具体事件、发生位置、时间",
      followups: 2,
    },
    {
      id: "g2",
      text: "当时冰箱里大概放了哪些东西，它们是怎么摆放的？",
      intent: "理解装载状态与使用情境",
      rq: "RQ1",
      signal: "装载量、位置、遮挡",
      followups: 2,
    },
    {
      id: "g3",
      text: "从你注意到问题到恢复正常，大概经历了什么？",
      intent: "理解恢复过程与可观察信号",
      rq: "RQ1",
      signal: "时间、变化、用户判断",
      followups: 1,
    },
    {
      id: "g4",
      text: "这个问题对食物保存或你接下来的操作造成了什么影响？",
      intent: "确认后果与应对行为",
      rq: "RQ2",
      signal: "损失、调整、替代行为",
      followups: 2,
    },
    {
      id: "g5",
      text: "你通常如何调整温度或选择冰箱模式？",
      intent: "理解心智模型与控制策略",
      rq: "RQ3",
      signal: "模式认知、设置依据",
      followups: 1,
    },
    {
      id: "g6",
      text: "如果可以改变一件事，什么会让温度管理更容易？",
      intent: "捕捉期望与优先级",
      rq: "RQ3",
      signal: "期望、成功标准",
      followups: 1,
    },
  ],
  live: {
    sessionId: "INT-007",
    participant: "P-07",
    elapsed: "08:42",
    remaining: "06:18",
    progress: 56,
    probeStatus: "pending",
    currentProbe: "这种情况通常发生在冰箱的哪个位置？",
  },
  evidence: [
    {
      id: "EV-014",
      tag: "温度分布不均",
      secondary: ["食物摆放", "局部过冷"],
      quote: "靠近后壁的蔬菜有时候会冻住，但门边的饮料又感觉不够冷。",
      question: "最近一次使用冰箱时，有没有遇到让你困扰的温度问题？",
      context: "P-07 · Turn 3 · 04:12",
      status: "accepted",
      theme: "空间位置造成不一致的保鲜体验",
    },
    {
      id: "EV-015",
      tag: "温度恢复慢",
      secondary: ["频繁开门", "烹饪场景"],
      quote: "做饭的时候拿东西次数多，关上门以后我会等很久，还是觉得没有冷回来。",
      question: "从你注意到问题到恢复正常，大概经历了什么？",
      context: "P-04 · Turn 5 · 07:36",
      status: "accepted",
      theme: "用户依赖触感判断恢复状态",
    },
    {
      id: "EV-016",
      tag: "模式认知模糊",
      secondary: ["设置策略", "试错"],
      quote: "我不太知道速冷和普通模式到底差在哪里，一般觉得不够冷就调低一格。",
      question: "你通常如何调整温度或选择冰箱模式？",
      context: "P-02 · Turn 7 · 10:08",
      status: "needs_review",
      theme: "控制方式与用户心智模型脱节",
    },
    {
      id: "EV-017",
      tag: "行为补偿",
      secondary: ["重新摆放", "食材损耗"],
      quote: "叶菜冻坏过两次以后，我现在会特意把它们放到中间，再留一点空隙。",
      question: "这个问题对食物保存或你接下来的操作造成了什么影响？",
      context: "P-06 · Turn 6 · 09:22",
      status: "accepted",
      theme: "用户通过重新摆放补偿系统不确定性",
    },
  ],
  selectedEvidence: "EV-014",
  selectedPipelineStage: "report_judge",
  participant: {
    step: "consent",
    questionIndex: 0,
    recording: false,
  },
};

const saved = JSON.parse(localStorage.getItem("ai-ux-demo-state") || "null");
const state = saved?.version === DEMO_VERSION ? saved : structuredClone(defaultState);
let runtime = { generation_mode: "deterministic", model: null };
let framework = null;
let frameworkRunResult = null;
let timer = null;
let recordingSeconds = 0;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function persist() {
  localStorage.setItem("ai-ux-demo-state", JSON.stringify(state));
}

function routeTo(route) {
  window.location.hash = route;
}

function currentRoute() {
  return window.location.hash.replace(/^#\/?/, "") || "home";
}

function toast(message) {
  const region = $("#toast-region");
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  region.appendChild(item);
  window.setTimeout(() => item.remove(), 3200);
}

function openModal(content) {
  $("#modal-root").innerHTML = `<div class="modal-backdrop">${content}</div>`;
}

function closeModal() {
  $("#modal-root").innerHTML = "";
}

function navItem(route, label, short) {
  const active = currentRoute() === route ? " active" : "";
  return `
    <button class="nav-item${active}" data-route="${route}">
      <span class="nav-icon">${short}</span>
      <span>${label}</span>
    </button>
  `;
}

function shell(content, title = state.study.title) {
  const route = currentRoute();
  return `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="brand">
          <span class="brand-mark">R</span>
          <div><strong>AI Research Copilot</strong><small>Research workspace</small></div>
        </div>
        <nav>
          <div class="nav-section">
            <p class="nav-label">Workspace</p>
            ${navItem("home", "Overview", "O")}
            ${navItem("studies", "Studies", "S")}
            ${navItem("live", "Live interviews", "L")}
          </div>
          <div class="nav-section">
            <p class="nav-label">Research assets</p>
            ${navItem("analysis", "Evidence & insights", "E")}
            ${navItem("knowledge", "Knowledge", "K")}
            ${navItem("evaluation", "Evaluations", "V")}
          </div>
        </nav>
        <div class="sidebar-foot">
          <button class="workspace-switcher">
            <span class="workspace-avatar">UX</span>
            <span class="workspace-copy">
              <strong>China UX Research</strong>
              <small>Enterprise pilot</small>
            </span>
            <span>⌄</span>
          </button>
        </div>
      </aside>
      <header class="topbar">
        <button class="icon-button mobile-menu" id="mobile-menu" title="打开导航">☰</button>
        <div class="breadcrumb">
          <span>Workspace</span><span>/</span><strong>${escapeHtml(title)}</strong>
        </div>
        <div class="topbar-actions">
          <div class="runtime ${runtime.generation_mode === "llm" ? "" : "offline"}">
            <span class="runtime-dot"></span>
            ${runtime.generation_mode === "llm" ? escapeHtml(runtime.model) : "Demo mode · API pending"}
          </div>
          <button class="icon-button" title="通知">•</button>
          <span class="avatar">YL</span>
        </div>
      </header>
      ${content}
    </div>
  `;
}

function stageNav(active) {
  const stages = [
    ["setup", "Setup", "Research brief"],
    ["guide", "Guide", "6 questions"],
    ["live", "Interview", "4 / 8 sessions"],
    ["analysis", "Analysis", "18 evidence"],
    ["report", "Report", "Draft"],
  ];
  const activeIndex = stages.findIndex(([route]) => route === active);
  return `
    <div class="stage-nav">
      ${stages
        .map(
          ([route, label, sub], index) => `
            <button class="stage ${route === active ? "active" : ""} ${index < activeIndex ? "complete" : ""}" data-route="${route}">
              <span class="stage-number">${index < activeIndex ? "✓" : index + 1}</span>
              <span class="stage-copy"><strong>${label}</strong><small>${sub}</small></span>
            </button>
          `,
        )
        .join("")}
    </div>
  `;
}

function pageHeader(title, description, actions = "") {
  return `
    <header class="page-header">
      <div><h1>${title}</h1><p>${description}</p></div>
      <div class="page-actions">${actions}</div>
    </header>
  `;
}

function renderHome() {
  const studies = [
    [state.study.title, "Freshness Center", "live", "4 / 8", "今天 14:30"],
    ["清洁程序可发现性研究", "Dish Care", "analysis", "10 / 10", "昨天"],
    ["首次安装体验诊断", "Home Connect", "draft", "0 / 6", "7 月 24 日"],
  ];
  return shell(`
    <main class="page">
      ${pageHeader(
        "Research overview",
        "把正在进行的访谈、待审核证据和报告进度放在同一个工作区。",
        '<button class="button primary" data-route="setup"><span>＋</span> New study</button>',
      )}
      <section class="metric-grid">
        <div class="metric"><span class="metric-label">Active studies</span><strong>3</strong><small>1 live now</small></div>
        <div class="metric"><span class="metric-label">Interviews this month</span><strong>24</strong><small>+8 vs. last month</small></div>
        <div class="metric"><span class="metric-label">Evidence to review</span><strong>7</strong><small>18 accepted</small></div>
        <div class="metric"><span class="metric-label">Insight traceability</span><strong>100%</strong><small>All claims linked</small></div>
      </section>
      <section class="grid-2">
        <div class="panel">
          <div class="panel-header"><div><h2>Recent studies</h2><p>Current work across the workspace</p></div><button class="button text" data-route="studies">View all →</button></div>
          <div class="panel-body">
            <div class="study-list">
              ${studies
                .map(
                  ([title, scope, status, sessions, updated]) => `
                    <div class="study-row">
                      <div class="study-title"><strong>${title}</strong><small>${scope}</small></div>
                      <div class="study-cell"><span class="status ${status}">${status === "live" ? "Live" : status === "analysis" ? "Analysis" : "Draft"}</span></div>
                      <div class="study-cell">${sessions}<small>sessions</small></div>
                      <div class="study-cell">${updated}<small>updated</small></div>
                      <button class="icon-button" data-route="${status === "draft" ? "setup" : status === "analysis" ? "analysis" : "live"}" title="打开研究">→</button>
                    </div>
                  `,
                )
                .join("")}
            </div>
          </div>
        </div>
        <div>
          <section class="panel">
            <div class="panel-header"><div><h2>Next up</h2><p>Actions that need a researcher</p></div></div>
            <div class="panel-body">
              <div class="trace-list">
                <div class="trace-step"><strong>Review 3 evidence units</strong><p>冷藏室温度体验探索 · generated 12 min ago</p></div>
                <div class="trace-step"><strong>Join participant P-07</strong><p>Live interview starts today at 14:30</p></div>
                <div class="trace-step"><strong>Publish installation guide</strong><p>6 questions are ready for review</p></div>
              </div>
            </div>
          </section>
          <section class="panel">
            <div class="panel-header"><div><h2>Research quality</h2><p>Last 30 days</p></div><span class="chip green">Healthy</span></div>
            <div class="panel-body coverage-list">
              <div class="coverage-item"><div class="coverage-head"><span>Neutrality</span><strong>4.8 / 5</strong></div><div class="bar"><span style="width:96%"></span></div></div>
              <div class="coverage-item"><div class="coverage-head"><span>Grounding</span><strong>4.6 / 5</strong></div><div class="bar"><span style="width:92%"></span></div></div>
              <div class="coverage-item"><div class="coverage-head"><span>Discriminating power</span><strong>4.2 / 5</strong></div><div class="bar"><span style="width:84%"></span></div></div>
            </div>
          </section>
        </div>
      </section>
    </main>
  `, "Overview");
}

function renderStudies() {
  return shell(`
    <main class="page">
      ${pageHeader(
        "Studies",
        "从一个业务决策开始，管理研究设计、访谈、分析与报告。",
        '<button class="button primary" data-route="setup">＋ New study</button>',
      )}
      <section class="panel">
        <div class="panel-header">
          <div class="segmented"><button class="segment active">All</button><button class="segment">Live</button><button class="segment">Draft</button><button class="segment">Complete</button></div>
          <button class="button">Filter</button>
        </div>
        <div class="panel-body">
          <div class="study-list">
            <div class="study-row">
              <div class="study-title"><strong>${escapeHtml(state.study.title)}</strong><small>${escapeHtml(state.study.scope)} · Owner: Yan Li</small></div>
              <div class="study-cell"><span class="status live">Live</span></div>
              <div class="study-cell">4 / 8<small>sessions</small></div>
              <div class="study-cell">62%<small>research progress</small></div>
              <button class="icon-button" data-route="live" title="打开研究">→</button>
            </div>
            <div class="study-row">
              <div class="study-title"><strong>清洁程序可发现性研究</strong><small>Dish Care · Owner: Mei Chen</small></div>
              <div class="study-cell"><span class="status analysis">Analysis</span></div>
              <div class="study-cell">10 / 10<small>sessions</small></div>
              <div class="study-cell">84%<small>research progress</small></div>
              <button class="icon-button" data-route="analysis" title="打开研究">→</button>
            </div>
            <div class="study-row">
              <div class="study-title"><strong>首次安装体验诊断</strong><small>Home Connect · Owner: Yan Li</small></div>
              <div class="study-cell"><span class="status draft">Draft</span></div>
              <div class="study-cell">0 / 6<small>sessions</small></div>
              <div class="study-cell">18%<small>research progress</small></div>
              <button class="icon-button" data-route="setup" title="打开研究">→</button>
            </div>
          </div>
        </div>
      </section>
    </main>
  `, "Studies");
}

function renderSetup() {
  const s = state.study;
  return shell(`
    <main class="page">
      ${pageHeader(
        "Research setup",
        "所有 Guide、动态追问与分析都使用同一份 Research Brief。",
        '<button class="button" id="save-setup">Save draft</button><button class="button primary" id="generate-guide">Save & generate guide →</button>',
      )}
      ${stageNav("setup")}
      <form class="panel" id="setup-form">
        <section class="form-section">
          <h2>Decision & objective</h2>
          <p>先定义研究将支持什么决策，以及必须补足哪些证据。</p>
          <div class="form-grid">
            <div class="field full"><label for="study-title">Study name</label><input id="study-title" name="title" value="${escapeHtml(s.title)}" required /></div>
            <div class="field full"><label for="decision">Business decision <small>Required</small></label><textarea id="decision" name="decision">${escapeHtml(s.decision)}</textarea></div>
            <div class="field full"><label for="goal">Research goal <small>Required</small></label><textarea id="goal" name="goal">${escapeHtml(s.goal)}</textarea></div>
          </div>
        </section>
        <section class="form-section">
          <h2>Audience & scope</h2>
          <p>约束受访者范围、产品边界与访谈方式。</p>
          <div class="form-grid">
            <div class="field full"><label for="target">Target participant</label><textarea id="target" name="target">${escapeHtml(s.target)}</textarea></div>
            <div class="field"><label for="scope">Product scope</label><input id="scope" name="scope" value="${escapeHtml(s.scope)}" /></div>
            <div class="field"><label for="language">Language</label><select id="language" name="language"><option>${escapeHtml(s.language)}</option><option>English</option><option>Deutsch</option></select></div>
            <div class="field"><label for="duration">Interview duration</label><select id="duration" name="duration"><option value="10">10 minutes</option><option value="15" selected>15 minutes</option><option value="20">20 minutes</option><option value="30">30 minutes</option></select></div>
            <div class="field"><label>Knowledge mode</label><div class="segmented"><button class="segment" type="button">Generic</button><button class="segment active" type="button">Knowledge-enhanced</button></div></div>
          </div>
        </section>
        <section class="form-section">
          <h2>Research questions & hypotheses</h2>
          <p>内部假设只帮助系统寻找区分性证据，不会直接展示给参与者。</p>
          <div class="form-grid">
            <div class="field">
              <label>Research questions</label>
              <div class="tag-input">${s.questions.map((item) => `<span class="chip blue">${escapeHtml(item)}</span>`).join("")}</div>
            </div>
            <div class="field">
              <label>Candidate hypotheses</label>
              <div class="tag-input">${s.hypotheses.map((item) => `<span class="chip amber">${escapeHtml(item)}</span>`).join("")}</div>
            </div>
            <div class="field full">
              <label>Approved knowledge scope</label>
              <div class="tag-input"><span class="chip teal">Freshness Center · Product mechanism v2.1</span><span class="chip teal">Approved historical research · 2025</span><button class="button text" type="button" data-route="knowledge">＋ Add source</button></div>
            </div>
          </div>
        </section>
        <section class="form-section">
          <h2>Evidence policy</h2>
          <p>分析对象默认保留完整 Q+A 与精确引语定位。</p>
          <div class="grid-even">
            <label class="check-row"><input type="checkbox" checked /> Direct quotes must be exact transcript substrings</label>
            <label class="check-row"><input type="checkbox" checked /> Human review required before insight publication</label>
            <label class="check-row"><input type="checkbox" checked /> Store AI raw and human final separately</label>
            <label class="check-row"><input type="checkbox" /> Retain interview audio after transcription</label>
          </div>
        </section>
      </form>
    </main>
  `);
}

function renderGuide() {
  return shell(`
    <main class="page">
      ${pageHeader(
        "Interview guide",
        "AI 已根据研究目标生成 6 个主问题。发布前可以编辑、排序和调整追问上限。",
        `<button class="button" id="regenerate-guide">Regenerate</button><button class="button primary" id="publish-guide">${state.study.guidePublished ? "Published ✓" : "Publish guide"}</button>`,
      )}
      ${stageNav("guide")}
      <div class="callout"><strong>AI draft</strong><span>Guide 覆盖了 3 / 3 个 Research Questions。所有候选问题都通过了中性、可回答和单一问题检查。</span></div>
      <div class="guide-layout" style="margin-top:16px">
        <aside class="panel">
          <div class="panel-header"><div><h3>Coverage map</h3><p>Research question coverage</p></div></div>
          <div class="panel-body coverage-list">
            <div class="coverage-item"><div class="coverage-head"><span>RQ1 · 发生情境</span><strong>3 questions</strong></div><div class="bar"><span style="width:100%"></span></div></div>
            <div class="coverage-item"><div class="coverage-head"><span>RQ2 · 影响与行为</span><strong>1 question</strong></div><div class="bar"><span style="width:68%"></span></div></div>
            <div class="coverage-item"><div class="coverage-head"><span>RQ3 · 理解与期望</span><strong>2 questions</strong></div><div class="bar"><span style="width:82%"></span></div></div>
            <div class="callout amber"><span>RQ2 目前只有一个主问题。动态追问预算已提高到 2。</span></div>
          </div>
        </aside>
        <section class="panel">
          <div class="panel-header"><div><h2>Published guide</h2><p>Version 3 · last edited today 11:42</p></div><span class="chip green">All checks passed</span></div>
          <div class="panel-body guide-list" id="guide-list">
            ${state.guide
              .map(
                (q, index) => `
                  <article class="guide-item" data-guide-id="${q.id}">
                    <span class="drag-handle" title="拖动排序">⋮⋮</span>
                    <div>
                      <span class="question-order">QUESTION ${index + 1}</span>
                      <textarea class="editable-question" rows="2" data-guide-text="${q.id}">${escapeHtml(q.text)}</textarea>
                      <div class="question-meta">
                        <span class="chip gray">${escapeHtml(q.rq)}</span>
                        <span class="chip teal">${escapeHtml(q.intent)}</span>
                        <span class="chip blue">Max ${q.followups} probes</span>
                      </div>
                    </div>
                    <div class="question-tools">
                      <button class="icon-button" data-move="up" data-id="${q.id}" title="上移">↑</button>
                      <button class="icon-button" data-move="down" data-id="${q.id}" title="下移">↓</button>
                      <button class="icon-button" data-delete-guide="${q.id}" title="删除">×</button>
                    </div>
                  </article>
                `,
              )
              .join("")}
            <button class="button" id="add-question">＋ Add question</button>
          </div>
        </section>
      </div>
    </main>
  `);
}

function renderLive() {
  return shell(`
    <main class="page">
      ${pageHeader(
        "Live interview",
        "Researcher 可以在问题发送给参与者之前接受、修改、拒绝或覆盖 AI 建议。",
        '<button class="button" id="participant-link">Participant link</button><button class="button danger" id="end-interview">End interview</button>',
      )}
      ${stageNav("live")}
      <div class="live-grid">
        <section class="panel">
          <div class="panel-header">
            <div><h2>Participant P-07</h2><p>${state.live.sessionId} · Started 14:30</p></div>
            <div class="live-status"><span class="pulse"></span> Live · ${state.live.elapsed}</div>
          </div>
          <div class="transcript">
            <div class="turn">
              <span class="turn-speaker">AI</span>
              <div class="turn-head"><strong>Moderator</strong><span>14:32</span><span class="chip gray">Guide Q1</span></div>
              <p>最近一次使用冰箱时，有没有遇到让你困扰的温度问题？</p>
            </div>
            <div class="turn participant">
              <span class="turn-speaker">P</span>
              <div class="turn-head"><strong>Participant P-07</strong><span>14:33</span><span class="chip green">Final transcript</span></div>
              <p>上周买了很多菜，塞进去以后发现靠近后壁的蔬菜有时候会冻住，但门边的饮料又感觉不够冷。</p>
            </div>
            <div class="turn">
              <span class="turn-speaker">AI</span>
              <div class="turn-head"><strong>Moderator</strong><span>14:34</span><span class="chip blue">Knowledge probe</span></div>
              <p>你刚才说“塞进去很多菜”，当时大概是怎么摆放的？</p>
            </div>
            <div class="turn participant">
              <span class="turn-speaker">P</span>
              <div class="turn-head"><strong>Participant P-07</strong><span>Now</span><span class="chip amber">Interim transcript</span></div>
              <p class="interim">我会把叶菜放在下面的盒子里，饮料在门上，有时候盒子上面也会堆一些熟食……</p>
              <div class="waveform" aria-label="正在接收语音">${Array.from({ length: 26 }, (_, i) => `<span style="height:${6 + ((i * 7) % 22)}px"></span>`).join("")}</div>
            </div>
          </div>
        </section>
        <aside>
          <section class="probe-card">
            <div class="panel-header"><div><h3>Candidate next question</h3><p>Generated 1.8s ago</p></div><span class="chip green">Guardrail passed</span></div>
            <div class="probe-body">
              <p class="probe-label">Differentiate location · 82% confidence</p>
              <p class="probe-question">${escapeHtml(state.live.currentProbe)}</p>
              <p class="probe-reason">回答说明了装载量，但尚未确认发生局部过冷的具体空间位置。</p>
              <div class="question-meta">
                <span class="chip blue">Knowledge-enhanced</span>
                <span class="chip gray">KC-014</span>
              </div>
              <div class="probe-actions">
                <button class="button teal" id="accept-probe">Accept</button>
                <button class="button" id="edit-probe">Edit</button>
                <button class="button" id="reject-probe">Reject</button>
              </div>
              <button class="button text" id="override-probe" style="width:100%;margin-top:7px">Write my own question</button>
            </div>
          </section>
          <section class="panel">
            <div class="panel-header"><div><h3>Knowledge trace</h3><p>Visible to researcher only</p></div></div>
            <div class="panel-body">
              <div class="source-card"><strong>KC-014 · 冷藏室风道与出风口</strong><p>摆放位置与出风口遮挡会改变局部温度分布。</p><div class="question-meta"><span class="chip green">Approved</span><span class="chip gray">Score 0.86</span></div></div>
              <div class="source-card"><strong>Coverage & time budget</strong><p>RQ1 partially covered · 1 follow-up remaining · ${state.live.remaining} left</p></div>
            </div>
          </section>
        </aside>
      </div>
    </main>
  `);
}

function renderAnalysis() {
  const selected = state.evidence.find((item) => item.id === state.selectedEvidence) || state.evidence[0];
  return shell(`
    <main class="page">
      ${pageHeader(
        "Evidence & insights",
        "AI 提取保留原始版本；研究员审核后的内容作为报告使用的最终版本。",
        '<button class="button">Export evidence</button><button class="button primary" data-route="report">Open report →</button>',
      )}
      ${stageNav("analysis")}
      <div class="analysis-layout">
        <aside class="panel">
          <div class="panel-header"><div><h3>Analysis</h3><p>4 sessions · 18 evidence</p></div></div>
          <div class="panel-body">
            <p class="nav-label" style="margin-left:9px">Status</p>
            <div class="filter-list">
              <button class="filter-button active"><span>All evidence</span><strong>18</strong></button>
              <button class="filter-button"><span>Needs review</span><strong>3</strong></button>
              <button class="filter-button"><span>Accepted</span><strong>14</strong></button>
              <button class="filter-button"><span>Rejected</span><strong>1</strong></button>
            </div>
            <p class="nav-label" style="margin:22px 9px 8px">Themes</p>
            <div class="filter-list">
              <button class="filter-button"><span>空间位置</span><strong>6</strong></button>
              <button class="filter-button"><span>恢复判断</span><strong>4</strong></button>
              <button class="filter-button"><span>模式心智</span><strong>5</strong></button>
              <button class="filter-button"><span>补偿行为</span><strong>3</strong></button>
            </div>
          </div>
        </aside>
        <section class="panel">
          <div class="panel-header"><div><h2>Evidence units</h2><p>Q + A adjacency pairs with exact quote offsets</p></div><span class="chip green">100% quote match</span></div>
          <div class="panel-body evidence-list">
            ${state.evidence
              .map(
                (item) => `
                  <article class="evidence-card ${selected.id === item.id ? "selected" : ""}" data-evidence="${item.id}">
                    <div class="evidence-top">
                      <span class="chip ${item.status === "accepted" ? "green" : "amber"}">${item.status === "accepted" ? "Accepted" : "Needs review"}</span>
                      <span class="chip gray">${item.id}</span>
                      <div class="question-tools">
                        <button class="icon-button" data-accept-evidence="${item.id}" title="接受">✓</button>
                        <button class="icon-button" data-reject-evidence="${item.id}" title="拒绝">×</button>
                      </div>
                    </div>
                    <blockquote class="quote">“${escapeHtml(item.quote)}”</blockquote>
                    <p class="evidence-context">${escapeHtml(item.context)} · Exact match</p>
                    <div class="question-meta"><span class="chip teal">${escapeHtml(item.tag)}</span>${item.secondary.map((tag) => `<span class="chip gray">${escapeHtml(tag)}</span>`).join("")}</div>
                  </article>
                `,
              )
              .join("")}
          </div>
        </section>
        <aside class="panel">
          <div class="panel-header"><div><h3>Traceability</h3><p>${selected.id} · Human final</p></div><span class="chip green">Linked</span></div>
          <div class="panel-body">
            <div class="trace-list">
              <div class="trace-step"><strong>Interview turn</strong><p>${escapeHtml(selected.question)}</p></div>
              <div class="trace-step"><strong>Exact answer quote</strong><p>${escapeHtml(selected.quote)}</p></div>
              <div class="trace-step"><strong>Primary tag</strong><p>${escapeHtml(selected.tag)}</p></div>
              <div class="trace-step"><strong>Theme</strong><p>${escapeHtml(selected.theme)}</p></div>
              <div class="trace-step"><strong>Candidate insight</strong><p>温度体验并非单一“冷或不冷”，而是不同位置间的不一致。</p></div>
            </div>
            <button class="button" style="width:100%" id="open-transcript">Open source transcript</button>
          </div>
        </aside>
      </div>
    </main>
  `);
}

function renderReport() {
  return shell(`
    <main class="page">
      ${pageHeader(
        "Research report",
        "报告可直接编辑；每条洞察与建议都保留回到 Evidence 的链接。",
        '<button class="button" id="export-report">Export HTML</button><button class="button primary" id="publish-report">Publish report</button>',
      )}
      ${stageNav("report")}
      <div class="report-layout">
        <article class="report-page">
          <span class="report-kicker">Research report · Draft</span>
          <h1 contenteditable="true">${escapeHtml(state.study.title)}</h1>
          <div class="report-meta"><span>4 participant interviews</span><span>18 evidence units</span><span>Updated July 28, 2026</span><span>Owner: Yan Li</span></div>
          <h2 contenteditable="true">Executive summary</h2>
          <p contenteditable="true">用户对冷藏温度的判断来自多个位置和多个时间点，而不是一个稳定的整体感受。空间位置差异、做饭时的高频开门，以及对模式作用的模糊理解，共同造成了“不确定冰箱是否正常工作”的体验。</p>
          <h2>Key insights</h2>
          <div class="report-insight">
            <strong contenteditable="true">1. 空间位置的不一致比整体温度更影响信任</strong>
            <p contenteditable="true">4 位参与者中有 3 位描述了“后部过冷、门边不够冷”的并存体验。用户因此主动重新摆放食物，并把位置管理当作自己的责任。</p>
            <div class="question-meta"><button class="button text" data-route="analysis">View 6 evidence →</button><span class="chip green">High confidence</span></div>
          </div>
          <div class="report-insight">
            <strong contenteditable="true">2. 用户缺少判断温度是否已恢复的可见信号</strong>
            <p contenteditable="true">高频开门后，用户主要依靠触感和等待时间估计恢复状态。等待的不确定性比实际等待时长更容易形成负面体验。</p>
            <div class="question-meta"><button class="button text" data-route="analysis">View 4 evidence →</button><span class="chip blue">Medium confidence</span></div>
          </div>
          <h2>Recommendations</h2>
          <ol contenteditable="true">
            <li>优先探索能够说明不同区域温度状态的轻量反馈，而不是只提供单一设定值。</li>
            <li>在高频开门或大量装载后，提供“正在恢复”与预计状态的可理解提示。</li>
            <li>用用户情境解释模式差异，减少“调低一格”的试错式控制。</li>
          </ol>
        </article>
        <aside>
          <section class="panel">
            <div class="panel-header"><div><h3>Report checks</h3><p>Before publishing</p></div></div>
            <div class="panel-body coverage-list">
              <div class="coverage-item"><div class="coverage-head"><span>Insight traceability</span><strong>100%</strong></div><div class="bar"><span style="width:100%"></span></div></div>
              <div class="coverage-item"><div class="coverage-head"><span>Exact quote match</span><strong>100%</strong></div><div class="bar"><span style="width:100%"></span></div></div>
              <div class="coverage-item"><div class="coverage-head"><span>Human review</span><strong>83%</strong></div><div class="bar"><span style="width:83%"></span></div></div>
              <div class="callout amber"><span>3 Evidence Units still need review. The report can be shared as a draft.</span></div>
            </div>
          </section>
          <section class="panel">
            <div class="panel-header"><div><h3>Versions</h3><p>AI raw and human final</p></div></div>
            <div class="panel-body trace-list">
              <div class="trace-step"><strong>Human draft v3</strong><p>Today 13:46 · Yan Li</p></div>
              <div class="trace-step"><strong>AI report v1</strong><p>Today 12:18 · batch-text-adapter</p></div>
              <div class="trace-step"><strong>Analysis snapshot</strong><p>18 evidence · schema v0.6</p></div>
            </div>
          </section>
        </aside>
      </div>
    </main>
  `);
}

function renderKnowledge() {
  const cards = [
    ["KC-014", "冷藏室风道与出风口", "Product mechanism v2.1", "Approved", "冷风通过后部风道进入冷藏室，摆放位置与遮挡会改变局部温度分布。"],
    ["KC-021", "门封与开门行为", "Product mechanism v2.1", "Approved", "门封状态和开门频率会影响温度恢复速度与冷凝表现。"],
    ["KC-033", "速冷模式使用边界", "Feature specification v1.4", "Review", "大量装载后的短时温度恢复策略及用户可观察信号。"],
  ];
  return shell(`
    <main class="page">
      ${pageHeader(
        "Knowledge",
        "只有已审核、未过期且符合研究权限范围的 Knowledge Card 可以进入正式访谈。",
        '<button class="button">Connect source</button><button class="button primary">＋ New card</button>',
      )}
      <section class="metric-grid">
        <div class="metric"><span class="metric-label">Approved cards</span><strong>42</strong><small>3 updated this week</small></div>
        <div class="metric"><span class="metric-label">Needs review</span><strong>6</strong><small>2 expiring soon</small></div>
        <div class="metric"><span class="metric-label">Connected sources</span><strong>3</strong><small>Connectors pending API</small></div>
        <div class="metric"><span class="metric-label">Probe source fidelity</span><strong>100%</strong><small>No invalid citation</small></div>
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2>Knowledge cards</h2><p>Mechanism → signal → hypothesis → neutral probe</p></div><div class="segmented"><button class="segment active">Cards</button><button class="segment">Sources</button><button class="segment">Retrieval test</button></div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Card</th><th>Feature / component</th><th>Source</th><th>Status</th><th>Research-ready knowledge</th><th></th></tr></thead>
            <tbody>
              ${cards.map(([id, feature, source, status, copy]) => `<tr><td><strong>${id}</strong></td><td>${feature}</td><td>${source}</td><td><span class="chip ${status === "Approved" ? "green" : "amber"}">${status}</span></td><td>${copy}</td><td><button class="icon-button" title="打开">→</button></td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2>Connector readiness</h2><p>API contracts are reserved; no credentials are stored in this demo</p></div></div>
        <div class="panel-body grid-even">
          <div class="source-card"><strong>SharePoint / approved documents</strong><p>Connector adapter ready · permission filter pending</p><div class="question-meta"><span class="chip amber">API pending</span></div></div>
          <div class="source-card"><strong>Internal product database</strong><p>SourceDocument and SourceChunk contract ready</p><div class="question-meta"><span class="chip amber">API pending</span></div></div>
        </div>
      </section>
    </main>
  `, "Knowledge");
}

function renderEvaluation() {
  const fallbackStages = [
    ["answer_interpreter", "Answer interpretation", "llm", "low"],
    ["evidence_extractor", "Evidence extraction", "llm", "medium"],
    ["quote_validator", "Exact quote validation", "deterministic", null],
    ["theme_generator", "Theme synthesis", "llm", "medium"],
    ["insight_generator", "Candidate insights", "llm", "high"],
    ["insight_judge", "Insight judge", "judge", "high"],
    ["report_generator", "Report generation", "llm", "high"],
    ["report_hard_validation", "Report hard validation", "deterministic", null],
    ["report_judge", "Report judge", "judge", "high"],
    ["report_reviser", "Targeted revision", "llm", "medium"],
    ["human_approval", "Researcher approval", "human", null],
  ].map(([id, label, kind, reasoning_effort], index) => ({
    id,
    label,
    kind,
    reasoning_effort,
    order: index + 1,
    prompt_version: kind === "llm" || kind === "judge" ? "v1" : null,
    schema_version: kind === "llm" || kind === "judge" ? "v1" : null,
    rubric_version: kind === "judge" ? "v1" : null,
  }));
  const stages = framework?.stages?.length ? framework.stages : fallbackStages;
  const selected =
    stages.find((stage) => stage.id === state.selectedPipelineStage) ||
    stages.find((stage) => stage.id === "report_judge") ||
    stages[0];
  const stageNotes = {
    answer_interpreter: ["Research Brief + Q+A Turn", "Structured interpretation", "No participant-answer completion"],
    evidence_extractor: ["Reviewed Q+A adjacency pairs", "Evidence Unit candidates", "Exact quotes verified next"],
    quote_validator: ["Evidence candidates + source transcript", "Pass / block with offsets", "Deterministic, model cannot override"],
    theme_generator: ["Reviewed Evidence Units", "Themes + variation", "No Insights in this stage"],
    insight_generator: ["Themes + reviewed Evidence", "Candidate Insights", "Must include uncertainty"],
    insight_judge: ["Candidate Insight + Evidence + Rubric", "Scores + issue list", "Independent context"],
    report_generator: ["Reviewed Insights + Evidence", "Traceable report draft", "No outside facts"],
    report_hard_validation: ["Report bundle + version metadata", "Blocking rule results", "Runs before LLM Judge"],
    report_judge: ["Report + Evidence graph + Rubric", "Scores + targeted issues", "Cannot rewrite report"],
    report_reviser: ["Judge issues + original report", "Localized revisions", "Untargeted sections preserved"],
    human_approval: ["AI raw + revised output + trace", "Human final", "Required before publication"],
  };
  const notes = stageNotes[selected.id] || ["Stage input", "Structured output", "Versioned control"];
  const hardStatus = frameworkRunResult?.deterministic_validation?.status;
  const judgeStatus = frameworkRunResult?.judge_trace?.status;
  return shell(`
    <main class="page">
      ${pageHeader(
        "Evaluation & Pipeline Lab",
        "逐层检查从 Transcript 到 Reviewed Report 的输入、输出、硬规则和模型评分。",
        '<button class="button">Export traces</button><button class="button primary" id="run-framework-check">Run demo check</button>',
      )}
      <section class="metric-grid">
        <div class="metric"><span class="metric-label">Pipeline stages</span><strong>${stages.length}</strong><small>Each stage replayable</small></div>
        <div class="metric"><span class="metric-label">Hard rules</span><strong>${framework?.hard_rules?.length || 7}</strong><small>Model cannot override</small></div>
        <div class="metric"><span class="metric-label">Methodology</span><strong>${framework?.status === "configured" ? "Ready" : "Draft"}</strong><small>${framework?.status === "configured" ? "Content loaded" : "Waiting for your v1"}</small></div>
        <div class="metric"><span class="metric-label">Framework assets</span><strong>${framework?.asset_errors?.length || 0}</strong><small>${framework?.asset_errors?.length ? "Issues found" : "All linked"}</small></div>
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2>Interview → Result pipeline</h2><p>Framework ${framework?.version || "1.0.0"} · provider-neutral</p></div><span class="chip ${framework?.status === "configured" ? "green" : "amber"}">${framework?.status === "configured" ? "Configured" : "Awaiting methodology"}</span></div>
        <div class="pipeline-lab">
          <div class="pipeline-stage-list">
            ${stages
              .map(
                (stage) => `
                  <button class="pipeline-stage ${stage.id === selected.id ? "active" : ""}" data-pipeline-stage="${stage.id}">
                    <span class="pipeline-order">${String(stage.order).padStart(2, "0")}</span>
                    <span class="pipeline-copy"><strong>${escapeHtml(stage.label)}</strong><small>${escapeHtml(stage.kind)}${stage.reasoning_effort ? ` · ${escapeHtml(stage.reasoning_effort)}` : ""}</small></span>
                    <span class="pipeline-state ${stage.kind}">${stage.kind === "deterministic" ? "RULE" : stage.kind === "human" ? "HUMAN" : stage.kind === "judge" ? "JUDGE" : "LLM"}</span>
                  </button>
                `,
              )
              .join("")}
          </div>
          <div class="pipeline-detail">
            <div class="pipeline-detail-head">
              <div><span class="report-kicker">Stage ${String(selected.order).padStart(2, "0")}</span><h3>${escapeHtml(selected.label)}</h3></div>
              <span class="chip ${selected.kind === "deterministic" ? "green" : selected.kind === "judge" ? "blue" : "gray"}">${escapeHtml(selected.kind)}</span>
            </div>
            <div class="audit-grid">
              <div><span>Input</span><strong>${escapeHtml(notes[0])}</strong></div>
              <div><span>Output</span><strong>${escapeHtml(notes[1])}</strong></div>
              <div><span>Control</span><strong>${escapeHtml(notes[2])}</strong></div>
              <div><span>Reasoning</span><strong>${escapeHtml(selected.reasoning_effort || "Not applicable")}</strong></div>
              <div><span>Prompt</span><strong>${escapeHtml(selected.prompt_version || "Deterministic")}</strong></div>
              <div><span>Schema / Rubric</span><strong>${escapeHtml([selected.schema_version, selected.rubric_version].filter(Boolean).join(" / ") || "Policy v1")}</strong></div>
            </div>
            ${
              selected.kind === "judge"
                ? `<div class="callout" style="margin-top:16px"><span>Judge 接收 Evidence graph、Rubric 和生成结果，但不读取 Generator rationale，也不能绕过 hard validation。</span></div>`
                : ""
            }
            <div class="framework-run">
              <div>
                <strong>Latest framework check</strong>
                <p>${hardStatus ? `Hard validation: ${escapeHtml(hardStatus)} · Judge: ${escapeHtml(judgeStatus)}` : "使用内置可追溯样例运行硬规则；LLM Judge 会保持等待，直到 API provider 接入。"}</p>
              </div>
              <span class="chip ${hardStatus === "passed" ? "green" : "gray"}">${hardStatus ? escapeHtml(hardStatus) : "Not run"}</span>
            </div>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2>Your methodology inbox</h2><p>Write natural-language research judgment first; prompts and rubrics stay versioned separately</p></div><span class="chip amber">Waiting for v1</span></div>
        <div class="panel-body">
          <div class="callout amber"><strong>Next input</strong><span><code>research_logic/inbox/research_methodology.md</code> 已准备好。填写 Evidence、Theme、Insight、Report 和 Judge 的标准及正反案例即可，不需要先写成 Prompt。</span></div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2>Golden set results</h2><p>Latest batch · evaluation schema v0.4</p></div><span class="chip green">24 / 24 complete</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Case</th><th>Signal</th><th>Generic</th><th>Knowledge</th><th>Preference</th><th>Bad case</th></tr></thead>
            <tbody>
              <tr><td>GP-001</td><td>后壁结冰 / 门边不冷</td><td class="score">3.6</td><td class="score">4.7</td><td><span class="chip green">Knowledge</span></td><td>—</td></tr>
              <tr><td>GP-002</td><td>频繁开门 / 恢复慢</td><td class="score">3.8</td><td class="score">4.5</td><td><span class="chip green">Knowledge</span></td><td>—</td></tr>
              <tr><td>GP-003</td><td>描述模糊</td><td class="score">4.1</td><td class="score">4.0</td><td><span class="chip gray">Tie</span></td><td>generic / shallow</td></tr>
              <tr><td>GP-004</td><td>模式设置不确定</td><td class="score">3.4</td><td class="score">4.6</td><td><span class="chip green">Knowledge</span></td><td>—</td></tr>
              <tr><td>GP-005</td><td>无相关 Card 命中</td><td class="score">4.2</td><td class="score">4.2</td><td><span class="chip blue">Safe fallback</span></td><td>—</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  `, "Evaluations");
}

function demoValidationBundle() {
  const answer = "靠近后壁的蔬菜有时候会冻住，但门边的饮料又感觉不够冷。";
  const quote = "靠近后壁的蔬菜有时候会冻住";
  return {
    evidence: [
      {
        evidence_id: "EV-DEMO-001",
        turn_id: "TURN-DEMO-001",
        full_answer: answer,
        exact_quote: quote,
        review_status: "accepted",
        ai_raw: { exact_quote: quote },
        human_final: { exact_quote: quote },
      },
    ],
    insights: [
      {
        insight_id: "INS-DEMO-001",
        claim: "用户感受到不同存储位置之间的温度体验不一致。",
        evidence_ids: ["EV-DEMO-001"],
      },
    ],
    recommendations: [
      {
        recommendation_id: "REC-DEMO-001",
        text: "探索能够解释不同区域状态的反馈。",
        insight_ids: ["INS-DEMO-001"],
      },
    ],
    report: {
      report_id: "REPORT-DEMO-001",
      direct_quotes: [{ evidence_id: "EV-DEMO-001", quote }],
      versions: {
        prompt: "report_generator_v1",
        model: "provider_pending",
        schema: "report_v1",
        rubric: "report_rubric_v1",
      },
    },
  };
}

function participantQuestions() {
  return [
    "最近一次使用冰箱时，有没有遇到让你困扰的温度问题？",
    "这种情况通常发生在冰箱的哪个位置？",
    "这个问题对食物保存或你接下来的操作造成了什么影响？",
  ];
}

function renderParticipant() {
  const p = state.participant;
  let content = "";
  if (p.step === "consent") {
    content = `
      <div class="participant-card">
        <span class="participant-step">Before we begin · 1 of 2</span>
        <h1>聊一聊你的冰箱使用体验</h1>
        <p>这是一场约 15 分钟的研究访谈。我们希望了解你的真实经历，没有标准答案。</p>
        <div class="consent-list">
          <label class="check-row"><input type="checkbox" id="consent-research" /> 我同意将回答用于本次产品研究。</label>
          <label class="check-row"><input type="checkbox" id="consent-transcript" /> 我同意将语音实时转换为文字并用于研究分析。</label>
        </div>
        <div class="participant-actions"><button class="button primary" id="continue-device">Continue</button></div>
      </div>
    `;
  } else if (p.step === "device") {
    content = `
      <div class="participant-card">
        <span class="participant-step">Device check · 2 of 2</span>
        <h1>检查麦克风</h1>
        <p>说几句话确认输入正常。正式访谈中也可以随时切换为文字输入。</p>
        <div class="device-check">
          <div><strong>MacBook Microphone</strong><small>Input detected · browser permission granted</small></div>
          <span class="chip green">Ready</span>
        </div>
        <div class="waveform">${Array.from({ length: 34 }, (_, i) => `<span style="height:${6 + ((i * 9) % 22)}px"></span>`).join("")}</div>
        <div class="participant-actions"><button class="button" id="back-consent">Back</button><button class="button primary" id="start-participant">Start interview</button></div>
      </div>
    `;
  } else if (p.step === "complete") {
    content = `
      <div class="participant-card">
        <span class="participant-step">Interview complete</span>
        <h1>谢谢你的分享</h1>
        <p>你的回答已经安全提交。研究团队会将多位参与者的反馈综合分析，不会把未经审核的 AI 判断作为最终结论。</p>
        <div class="participant-actions"><button class="button" id="return-researcher">Return to researcher demo</button></div>
      </div>
    `;
  } else {
    const questions = participantQuestions();
    const question = questions[p.questionIndex];
    const samples = [
      "上周买了很多菜，塞进去以后发现靠近后壁的蔬菜有时候会冻住，但门边的饮料又感觉不够冷。",
      "通常是靠近后壁的位置，特别是东西放得比较满、贴着后面的时候更明显。",
      "叶菜冻坏过两次以后，我现在会把它们移到中间，还会特意留一点空隙。",
    ];
    content = `
      <div class="participant-card">
        <span class="participant-step">Question ${p.questionIndex + 1} of ${questions.length}</span>
        <h1>${escapeHtml(question)}</h1>
        <div class="recording-zone">
          <button class="record-button ${p.recording ? "recording" : ""}" id="record-button">${p.recording ? "Stop" : "Record"}</button>
          <div class="record-time" id="record-time">${p.recording ? "00:01 · Listening…" : "Tap to answer"}</div>
        </div>
        <textarea class="participant-answer" id="participant-answer" placeholder="实时转写会显示在这里，也可以直接输入文字。">${p.recording ? escapeHtml(samples[p.questionIndex]) : ""}</textarea>
        <div class="participant-actions">
          <button class="button text" id="use-sample">Use sample response</button>
          <button class="button primary" id="submit-participant-answer">Done answering</button>
        </div>
      </div>
    `;
  }
  return `
    <div class="participant-shell">
      <header class="participant-topbar">
        <div class="brand" style="border:0;padding:0;color:var(--ink);min-height:auto"><span class="brand-mark">R</span><div><strong>AI Research Copilot</strong><small>Participant interview</small></div></div>
        <span class="chip green">Secure session</span>
      </header>
      <main class="participant-main">${content}</main>
    </div>
  `;
}

function render() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  const route = currentRoute();
  const views = {
    home: renderHome,
    studies: renderStudies,
    setup: renderSetup,
    guide: renderGuide,
    live: renderLive,
    analysis: renderAnalysis,
    report: renderReport,
    knowledge: renderKnowledge,
    evaluation: renderEvaluation,
    participant: renderParticipant,
  };
  $("#app").innerHTML = (views[route] || renderHome)();
  bindPageEvents();
}

function saveSetup() {
  const form = $("#setup-form");
  if (!form) return;
  const data = new FormData(form);
  state.study.title = String(data.get("title") || state.study.title);
  state.study.decision = String(data.get("decision") || "");
  state.study.goal = String(data.get("goal") || "");
  state.study.target = String(data.get("target") || "");
  state.study.scope = String(data.get("scope") || "");
  state.study.language = String(data.get("language") || "");
  state.study.duration = Number(data.get("duration") || 15);
  persist();
  toast("Research brief 已保存为新版本。");
}

function participantLinkModal() {
  const url = `${window.location.origin}${window.location.pathname}#participant`;
  openModal(`
    <section class="modal">
      <header class="modal-header"><h2>Participant link</h2><button class="icon-button" id="close-modal" title="关闭">×</button></header>
      <div class="modal-body">
        <div class="callout"><span>Guide v3 已发布。参与者只能看到发布版本，Knowledge 来源与内部假设不会显示。</span></div>
        <div class="field" style="margin-top:18px"><label>Secure interview link</label><div class="link-box"><input id="participant-url" value="${escapeHtml(url)}" readonly /><button class="button" id="copy-link">Copy</button></div></div>
        <div class="grid-even" style="margin-top:18px">
          <div class="source-card"><strong>Consent</strong><p>Research use + live transcription required</p></div>
          <div class="source-card"><strong>Expires</strong><p>August 11, 2026 · one participant</p></div>
        </div>
      </div>
      <footer class="modal-footer"><button class="button" id="open-participant">Open participant view</button><button class="button primary" id="copy-link-footer">Copy link</button></footer>
    </section>
  `);
}

function probeEditModal(override = false) {
  openModal(`
    <section class="modal">
      <header class="modal-header"><h2>${override ? "Write next question" : "Edit AI question"}</h2><button class="icon-button" id="close-modal" title="关闭">×</button></header>
      <div class="modal-body">
        <div class="field"><label for="probe-editor">Question shown to participant</label><textarea id="probe-editor">${override ? "" : escapeHtml(state.live.currentProbe)}</textarea></div>
        <div class="callout" style="margin-top:14px"><span>修改会保留 AI original、Researcher final、原因、时间和 reviewer。</span></div>
      </div>
      <footer class="modal-footer"><button class="button" id="close-modal-secondary">Cancel</button><button class="button primary" id="save-probe-edit">${override ? "Use question" : "Save & accept"}</button></footer>
    </section>
  `);
}

function bindPageEvents() {
  $$("[data-route]").forEach((element) =>
    element.addEventListener("click", () => routeTo(element.dataset.route)),
  );
  $("#mobile-menu")?.addEventListener("click", () => $("#sidebar")?.classList.toggle("open"));
  $$("[data-pipeline-stage]").forEach((button) =>
    button.addEventListener("click", () => {
      state.selectedPipelineStage = button.dataset.pipelineStage;
      persist();
      render();
    }),
  );
  $("#run-framework-check")?.addEventListener("click", async () => {
    const button = $("#run-framework-check");
    button.disabled = true;
    button.textContent = "Checking…";
    try {
      frameworkRunResult = await window.ResearchAPI.validateReportBundle(
        demoValidationBundle(),
      );
      const status = frameworkRunResult.deterministic_validation.status;
      toast(
        status === "passed"
          ? "7 项硬规则全部通过；LLM Judge 正等待 provider 接入。"
          : "硬规则发现阻断问题，请查看 Pipeline Lab。",
      );
      render();
    } catch (error) {
      toast(`Framework check failed: ${error.message}`);
      button.disabled = false;
      button.textContent = "Run demo check";
    }
  });

  $("#save-setup")?.addEventListener("click", saveSetup);
  $("#generate-guide")?.addEventListener("click", () => {
    saveSetup();
    toast("Guide 已根据 Research Brief 生成并通过基础检查。");
    window.setTimeout(() => routeTo("guide"), 450);
  });

  $("#regenerate-guide")?.addEventListener("click", () => toast("已生成新版本。当前编辑内容仍保留，可在版本记录中比较。"));
  $("#publish-guide")?.addEventListener("click", () => {
    state.study.guidePublished = true;
    persist();
    participantLinkModal();
  });
  $("#add-question")?.addEventListener("click", () => {
    state.guide.push({
      id: `g${Date.now()}`,
      text: "新增一个主问题",
      intent: "待补充研究意图",
      rq: "RQ2",
      signal: "待定义",
      followups: 1,
    });
    persist();
    render();
  });
  $$("[data-guide-text]").forEach((field) =>
    field.addEventListener("change", () => {
      const item = state.guide.find((q) => q.id === field.dataset.guideText);
      if (item) item.text = field.value.trim() || item.text;
      persist();
      toast("Guide question 已保存。");
    }),
  );
  $$("[data-move]").forEach((button) =>
    button.addEventListener("click", () => {
      const index = state.guide.findIndex((q) => q.id === button.dataset.id);
      const target = button.dataset.move === "up" ? index - 1 : index + 1;
      if (index < 0 || target < 0 || target >= state.guide.length) return;
      [state.guide[index], state.guide[target]] = [state.guide[target], state.guide[index]];
      persist();
      render();
    }),
  );
  $$("[data-delete-guide]").forEach((button) =>
    button.addEventListener("click", () => {
      if (state.guide.length <= 3) return toast("Guide 至少保留 3 个主问题。");
      state.guide = state.guide.filter((q) => q.id !== button.dataset.deleteGuide);
      persist();
      render();
    }),
  );

  $("#participant-link")?.addEventListener("click", participantLinkModal);
  $("#accept-probe")?.addEventListener("click", () => {
    state.live.probeStatus = "accepted";
    state.live.currentProbe = "关上门以后，你通过什么判断温度已经恢复了？";
    persist();
    toast("追问已接受并同步给 Participant。原始决策已写入审计记录。");
    render();
  });
  $("#edit-probe")?.addEventListener("click", () => probeEditModal(false));
  $("#override-probe")?.addEventListener("click", () => probeEditModal(true));
  $("#reject-probe")?.addEventListener("click", () => {
    state.live.probeStatus = "rejected";
    state.live.currentProbe = "这个问题对食物保存造成了什么影响？";
    persist();
    toast("已拒绝追问，访谈进入下一主问题。");
    render();
  });
  $("#end-interview")?.addEventListener("click", () => {
    toast("访谈已安全结束，正在生成 Evidence 草稿。");
    window.setTimeout(() => routeTo("analysis"), 600);
  });

  $$("[data-evidence]").forEach((card) =>
    card.addEventListener("click", (event) => {
      if (event.target.closest("button")) return;
      state.selectedEvidence = card.dataset.evidence;
      persist();
      render();
    }),
  );
  $$("[data-accept-evidence]").forEach((button) =>
    button.addEventListener("click", () => {
      const item = state.evidence.find((e) => e.id === button.dataset.acceptEvidence);
      if (item) item.status = "accepted";
      persist();
      toast("Evidence 已接受，AI raw 与 Human final 均已保留。");
      render();
    }),
  );
  $$("[data-reject-evidence]").forEach((button) =>
    button.addEventListener("click", () => toast(`Evidence ${button.dataset.rejectEvidence} 已标记为 rejected。`)),
  );
  $("#open-transcript")?.addEventListener("click", () => routeTo("live"));
  $("#export-report")?.addEventListener("click", () => toast("Demo 已准备 HTML 导出；接入文件 API 后会生成真实文件。"));
  $("#publish-report")?.addEventListener("click", () => toast("报告已发布为内部可分享版本。所有引用仍可反向定位。"));

  $("#continue-device")?.addEventListener("click", () => {
    if (!$("#consent-research")?.checked || !$("#consent-transcript")?.checked) {
      return toast("请先确认两项 consent。");
    }
    state.participant.step = "device";
    persist();
    render();
  });
  $("#back-consent")?.addEventListener("click", () => {
    state.participant.step = "consent";
    persist();
    render();
  });
  $("#start-participant")?.addEventListener("click", () => {
    state.participant.step = "interview";
    persist();
    render();
  });
  $("#record-button")?.addEventListener("click", () => {
    state.participant.recording = !state.participant.recording;
    persist();
    render();
    if (state.participant.recording) startRecordingTimer();
  });
  $("#use-sample")?.addEventListener("click", () => {
    const samples = [
      "上周买了很多菜，塞进去以后发现靠近后壁的蔬菜有时候会冻住，但门边的饮料又感觉不够冷。",
      "通常是靠近后壁的位置，特别是东西放得比较满、贴着后面的时候更明显。",
      "叶菜冻坏过两次以后，我现在会把它们移到中间，还会特意留一点空隙。",
    ];
    $("#participant-answer").value = samples[state.participant.questionIndex];
  });
  $("#submit-participant-answer")?.addEventListener("click", () => {
    const answer = $("#participant-answer")?.value.trim();
    if (!answer) return toast("请先录音或输入回答。");
    state.participant.recording = false;
    if (state.participant.questionIndex >= participantQuestions().length - 1) {
      state.participant.step = "complete";
    } else {
      state.participant.questionIndex += 1;
    }
    persist();
    render();
  });
  $("#return-researcher")?.addEventListener("click", () => routeTo("live"));
}

function startRecordingTimer() {
  recordingSeconds = 1;
  timer = setInterval(() => {
    recordingSeconds += 1;
    const node = $("#record-time");
    if (!node) return clearInterval(timer);
    node.textContent = `00:${String(recordingSeconds).padStart(2, "0")} · Listening…`;
  }, 1000);
}

document.addEventListener("click", async (event) => {
  if (event.target.id === "close-modal" || event.target.id === "close-modal-secondary") closeModal();
  if (event.target.classList.contains("modal-backdrop")) closeModal();
  if (event.target.id === "copy-link" || event.target.id === "copy-link-footer") {
    const value = $("#participant-url")?.value || `${window.location.origin}${window.location.pathname}#participant`;
    try {
      await navigator.clipboard.writeText(value);
      toast("Participant link 已复制。");
    } catch {
      toast("Participant link 已准备好。");
    }
  }
  if (event.target.id === "open-participant") {
    closeModal();
    routeTo("participant");
  }
  if (event.target.id === "save-probe-edit") {
    const value = $("#probe-editor")?.value.trim();
    if (!value) return toast("问题不能为空。");
    state.live.currentProbe = value;
    state.live.probeStatus = "edited";
    persist();
    closeModal();
    toast("Researcher 修改版已同步；AI 原始问题仍保留。");
    render();
  }
});

window.addEventListener("hashchange", render);

async function initialize() {
  const [healthResult, frameworkResult] = await Promise.allSettled([
    fetch("/api/health").then((response) => {
      if (!response.ok) throw new Error("health_unavailable");
      return response.json();
    }),
    window.ResearchAPI.getEvaluationFramework(),
  ]);
  runtime =
    healthResult.status === "fulfilled"
      ? healthResult.value
      : { generation_mode: "deterministic", model: null };
  framework =
    frameworkResult.status === "fulfilled" ? frameworkResult.value : null;
  render();
}

initialize();
