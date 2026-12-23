const $ = (q) => document.querySelector(q),
  main = $("main"),
  dialog = $("dialog"),
  form = $("form");
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const paths = [
  "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "M16 21v-2a6 6 0 00-6-6H8a6 6 0 00-6 6v2M9 3a4 4 0 100 8 4 4 0 000-8M17 5q6 3 0 6M18 14q4 2 4 7",
  "M9 3h6v6H9zM12 9v4M5 16v-3h14v3M2 16h6v6H2zM16 16h6v6h-6z",
  "M20 12v8H4V4h11M9 10l3 3L22 3",
  "M3 12a9 9 0 119 9M3 6v6h6M12 7v6l4 2",
  "M4 20V11M11 20V4M18 20V8",
  "M14 2L4 14h7l-1 8 10-13h-7z",
  "M12 2L2 12l10 10 10-10z",
  "M5 4v16l14-8z",
  "M3 12h18m-8-8 8 8-8 8",
];
const icon = (i) =>
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  paths[i] +
  '"/></svg>';
const pages = [
  "Overview",
  "Pipeline",
  "Workflows",
  "Tasks",
  "History",
  "Reports",
];
const link = (route, label, c = "") =>
  '<a class="' + c + '" href="#' + route + '">' + label + "</a>";
const btn = (op, label, c = "") =>
  '<button type="button" class="' +
  c +
  '" data-op="' +
  op +
  '">' +
  label +
  "</button>";
const lead = (id) => db.leads.find((l) => l.id === id);
const time = (t) =>
  new Date(t).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const avatar = (s) =>
  "<i>" +
  esc(
    s
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
  ) +
  "</i>";
const title = (name, actions = "", sub = "Operations") =>
  '<div class="title"><div><small>' +
  sub +
  "</small><h1>" +
  esc(name) +
  '</h1></div><div class="row">' +
  actions +
  "</div></div>";
const tag = (s, c = "") => '<span class="tag ' + c + '">' + esc(s) + "</span>";
const empty = "<p>Nothing here yet. Try another filter or add a record.</p>";
const opt = (items, v) =>
  items
    .map((a) => {
      const [id, label] = Array.isArray(a) ? a : [a, a];
      return (
        '<option value="' +
        esc(id) +
        '" ' +
        (id === v ? "selected" : "") +
        ">" +
        esc(label) +
        "</option>"
      );
    })
    .join("");
const select = (label, k, list, v) =>
  "<label>" +
  label +
  '<select name="' +
  k +
  '">' +
  opt(list, v) +
  "</select></label>";
const field = (label, k, v = "", type = "text", attr = "required") =>
  "<label>" +
  label +
  '<input name="' +
  k +
  '" type="' +
  type +
  '" value="' +
  esc(v) +
  '" maxlength="120" ' +
  attr +
  "></label>";
const notes = (label, v) =>
  "<label>" +
  label +
  '<textarea maxlength="600" name="notes">' +
  esc(v) +
  "</textarea></label>";
let timer;
function toast(t) {
  $("#toast").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3800);
}
function error(e) {
  if (dialog.open) $("[role=alert]").textContent = e.message;
  else toast(e.message);
}
function modal(name, html, submit, callback) {
  $("#heading").textContent = name;
  $("#fields").innerHTML = html;
  $("[role=alert]").textContent = "";
  $("button[type=submit]").textContent = submit;
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(
        [...new FormData(form)].map(([k, v]) => [k, v.trim()]),
      );
      for (const el of form.querySelectorAll("[required]"))
        if (!el.value.trim()) throw Error("Complete all required fields.");
      callback(data);
      dialog.close();
    } catch (err) {
      error(err);
    }
  };
  dialog.showModal();
}
$("#cancel").onclick = () => dialog.close();
$("#nav").innerHTML = pages
  .map((p, i) => link(p.toLowerCase(), icon(i) + p))
  .join("");
$("#menu").onclick = () =>
  $("#menu").setAttribute("aria-expanded", $("#nav").classList.toggle("open"));
$("#nav").onclick = () => {
  $("#nav").classList.remove("open");
  $("#menu").setAttribute("aria-expanded", "false");
};
$("#settings").onclick = () => {
  if (running) return;
  modal(
    "Demo workspace",
    select("Default owner", "operator", team, db.operator) +
      "<p>Data stays in this browser. Use sample details only. All emails and delays are simulated.</p>" +
      btn("reset", "Reset demonstration", "danger"),
    "Save",
    (v) => {
      change((d) => (d.operator = v.operator));
      toast("Preferences saved");
    },
  );
};
const colors = [
  "#077568",
  "#fd865b",
  "#8870cd",
  "#dbb746",
  "#79bbed",
  "#9daeba",
];
const counts = (items, list, k) =>
  list.map((s) => [s, items.filter((i) => i[k] === s).length]);
function summary() {
  const leads = db.leads,
    r = db.runs;
  return [
    ["Total enquiries", db.requests.length],
    ["New leads", leads.filter((l) => l.stage === "New").length],
    ["Qualified", leads.filter((l) => l.stage === "Qualified").length],
    ["Converted", leads.filter((l) => l.stage === "Won").length],
    ["Pending tasks", db.tasks.filter((t) => !t.done).length],
    ["Completed runs", r.filter((x) => !x.error).length],
    ["Failed runs", r.filter((x) => x.error).length],
  ];
}
function activity(id) {
  return (
    db.activity
      .filter((a) => !id || a.lead === id)
      .slice(0, id ? Infinity : 5)
      .map(
        (a) =>
          '<div class="entry">' +
          avatar(lead(a.lead).name) +
          "<div><b>" +
          esc(lead(a.lead).name) +
          "</b><div>" +
          esc(a.text) +
          "</div></div><time>" +
          time(a.time) +
          "</time></div>",
      )
      .join("") || empty
  );
}
function charts() {
  let total = 0;
  const dist = counts(db.leads, sources, "source"),
    segments = dist.map(
      ([, n], i) =>
        colors[i] +
        " " +
        total +
        "% " +
        (total += (100 * n) / db.leads.length) +
        "%",
    );
  return (
    '<div class="grid"><section><div class="between"><h2>Sales pipeline</h2>' +
    link("pipeline", "View leads →") +
    '</div><div class="bars">' +
    counts(db.leads, stages, "stage")
      .map(
        ([s, n], i) =>
          "<div><span>" +
          n +
          '</span><div style="height:' +
          Math.max(
            2,
            (n * 140) /
              Math.max(...counts(db.leads, stages, "stage").map((r) => r[1])),
          ) +
          "px;background:" +
          colors[i] +
          '"></div>' +
          s +
          "</div>",
      )
      .join("") +
    '</div></section><section><h2>Lead sources</h2><div class="sources"><div class="ring" style="background:conic-gradient(' +
    segments +
    ')"><div><strong>' +
    db.leads.length +
    "</strong>Leads</div></div><div>" +
    dist
      .map(
        ([s, n], i) =>
          '<div class="row"><em style="background:' +
          colors[i] +
          '"></em>' +
          s +
          "<b>" +
          n +
          "</b></div>",
      )
      .join("") +
    "</div></div></section></div>"
  );
}
const enquiryButton = btn("enquiry", icon(6) + " Sample enquiry", "primary");
function dashboard(report) {
  const stats = summary(),
    done = db.tasks.filter((t) => t.done).length;
  main.innerHTML =
    title(
      report ? "Reports" : "Operations overview",
      report
        ? btn("csv", "↓ Export CSV", "primary")
        : btn("lead", "＋ Add lead") + enquiryButton,
      report ? "Workspace insights" : "Workspace / Overview",
    ) +
    '<div class="metrics">' +
    stats
      .slice(0, 5)
      .map(
        ([s, n], i) =>
          "<div>" +
          icon([1, 6, 7, 3, 4][i]) +
          s +
          "<strong>" +
          n +
          "</strong></div>",
      )
      .join("") +
    "</div>" +
    (report
      ? ""
      : '<div class="banner"><div><small>Automation studio</small><h2>From enquiry to follow-up</h2>' +
        link("workflows", "Open workflow builder " + icon(9)) +
        '</div><div class="route">' +
        [6, 7, 1, 3].map((i) => "<span>" + icon(i) + "</span>").join("<hr>") +
        "</div></div>") +
    charts() +
    '<div class="grid"><section><h2>' +
    (report ? "Conversion & delivery" : "Recent activity") +
    "</h2>" +
    (report
      ? ["Lead conversion", "Task completion", "Successful runs"]
          .map((s, i) => {
            const n = [stats[3][1], done, stats[5][1]][i],
              m = [db.leads.length, db.tasks.length, db.runs.length][i];
            return (
              "<p>" +
              s +
              " · " +
              n +
              " of " +
              m +
              " · " +
              (m ? Math.round((100 * n) / m) + "%" : "—") +
              '</p><progress value="' +
              n +
              '" max="' +
              (m || 1) +
              '"></progress>'
            );
          })
          .join("")
      : activity()) +
    '</section><section><div class="between"><h2>Automation runs</h2>' +
    link("history", "History →") +
    "</div>" +
    stats
      .slice(5)
      .map(
        ([s, n]) =>
          '<div class="between entry">' +
          s +
          "<strong>" +
          n +
          "</strong></div>",
      )
      .join("") +
    (db.runs.length
      ? historyRows(db.runs.slice(0, 2))
      : "<p>Submit a sample enquiry to see your first run.</p>" +
        enquiryButton) +
    "</section></div>";
}
function csv() {
  const rows = [
    ["Metric", "Count", "Total where applicable"],
    ...summary(),
    ["Won leads", summary()[3][1], db.leads.length],
    ["Tasks completed", db.tasks.filter((t) => t.done).length, db.tasks.length],
    ["All runs", db.runs.length],
    ...counts(db.leads, sources, "source"),
    ...counts(db.leads, stages, "stage"),
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([rows.map((r) => r.join(",")).join("\r\n")], { type: "text/csv" }),
  );
  a.download = "relaydesk.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function leadForm(id, intake = false) {
  const l =
    lead(id) ||
    (intake
      ? {
          name: "Alex Moore",
          company: "Oak & Reed",
          email: "alex" + db.requests.length + "@example.com",
          notes: "Urgent request for a quote.",
        }
      : {});
  modal(
    intake ? "Sample enquiry" : id ? "Edit lead" : "Add lead",
    "<p>Use sample details only. No messages leave this browser.</p>" +
      field("Customer", "name", l.name) +
      field("Company", "company", l.company) +
      field("Email", "email", l.email, "email") +
      select("Source", "source", sources, l.source) +
      select("Priority", "priority", priorities, l.priority) +
      notes(intake ? "Enquiry" : "Notes", l.notes) +
      (intake
        ? select(
            "Intake workflow",
            "flow",
            db.flows
              .filter((f) => f.nodes[0].type === triggers[0])
              .map((f) => [f.id, f.name + (f.enabled ? "" : " (disabled)")]),
          ) +
          select("Scenario", "scenario", ["Normal", "Simulate write failure"])
        : select("Owner", "owner", team, l.owner || db.operator) +
          select("Stage", "stage", stages, l.stage)),
    intake ? "Run automation" : "Save lead",
    (v) => {
      v.email = v.email.toLowerCase();
      if (intake) {
        const fail = v.scenario !== "Normal";
        delete v.scenario;
        const f = db.flows.find((f) => f.id === v.flow);
        delete v.flow;
        const req = JSON.stringify(v);
        if (db.requests.includes(req))
          throw Error(
            "Already processed. Change the enquiry to submit a new request.",
          );
        if (!f.enabled)
          throw Error("Enable the intake workflow in Workflows first.");
        execute(f, v, fail, "", req).catch(error);
        return;
      }
      if (db.leads.some((a) => a.email === v.email && a.id !== id))
        throw Error("This email is already in the pipeline.");
      change((d) => {
        const x = id ? d.leads.find((a) => a.id === id) : { id: uid() };
        Object.assign(x, v);
        if (!id) {
          d.leads.unshift(x);
          d.requests.push(x.email);
        }
        log(
          d,
          x,
          (id ? "Lead updated" : "Lead added") +
            " · " +
            x.stage +
            " · " +
            x.owner,
        );
      });
      render();
      toast("Lead saved");
    },
  );
}
function taskForm() {
  modal(
    "New task",
    field("Task", "title") +
      select(
        "Customer",
        "lead",
        db.leads.map((l) => [l.id, l.name]),
      ) +
      select("Owner", "owner", team, db.operator) +
      field("Due date", "due", day(1), "date") +
      select("Priority", "priority", priorities),
    "Create task",
    (v) => {
      change((d) => {
        d.tasks.unshift({ ...v, id: uid(), done: false });
        log(d, lead(v.lead), "Task assigned to " + v.owner + " · " + v.title);
      });
      render();
      toast("Task created");
    },
  );
}
function move(id, s) {
  if (lead(id).stage === s) return;
  change((d) => {
    const l = d.leads.find((l) => l.id === id);
    l.stage = s;
    log(d, l, "Moved to " + s);
  });
  boardRows();
  toast("Moved to " + s);
}
function board(tasks) {
  main.innerHTML =
    title(
      tasks ? "Tasks" : "Sales pipeline",
      tasks
        ? btn("task", "＋ New task", "primary")
        : btn("lead", "＋ Add lead") + enquiryButton,
    ) +
    '<div class="filters"><input id="q" aria-label="Search" placeholder="Search ' +
    (tasks ? "tasks" : "leads") +
    '…">' +
    [tasks ? ["Pending", "Completed", "Overdue"] : sources, team, priorities]
      .map(
        (a, i) =>
          '<select aria-label="' +
          [tasks ? "Status" : "Source", "Owner", "Priority"][i] +
          '">' +
          opt([
            "All " +
              [tasks ? "statuses" : "sources", "owners", "priorities"][i],
            ...a,
          ]) +
          "</select>",
      )
      .join("") +
    '</div><div id="records"></div>';
  $(".filters").oninput = () => boardRows(tasks);
  boardRows(tasks);
}
function boardRows(tasks = false) {
  const [a, b, c] = Array.from(
    document.querySelectorAll(".filters select"),
    (s) => (s.selectedIndex ? s.value : ""),
  );
  const rows = (tasks ? db.tasks : db.leads).filter(
    (x) =>
      (!a ||
        (tasks
          ? a === "Overdue"
            ? !x.done && x.due < day()
            : x.done === (a === "Completed")
          : x.source === a)) &&
      (!b || b === x.owner) &&
      (!c || c === x.priority) &&
      JSON.stringify([x, tasks && lead(x.lead)])
        .toLowerCase()
        .includes($("#q").value.toLowerCase()),
  );
  const pos = $(".board")?.scrollLeft || 0;
  const root = $("#records");
  if (tasks) {
    root.innerHTML =
      "<section>" +
      (rows
        .map(
          (t) =>
            '<div class="entry task">' +
            avatar(t.owner) +
            "<div><b>" +
            esc(t.title) +
            "</b><div>" +
            esc(lead(t.lead).name) +
            " · " +
            t.owner +
            "</div></div>" +
            tag(t.priority) +
            "<span>" +
            t.due +
            "</span>" +
            tag(
              t.done ? "Completed" : t.due < day() ? "Overdue" : "Pending",
              !t.done && t.due < day() ? "hot" : "",
            ) +
            btn("done/" + t.id, t.done ? "Reopen" : "Complete") +
            "</div>",
        )
        .join("") || empty) +
      "</section>";
    return;
  }
  root.innerHTML =
    '<p>Drag a lead or use its stage selector to move it.</p><div class="board" tabindex="0" aria-label="Sales stages">' +
    stages
      .map((s, i) => {
        const list = rows.filter((l) => l.stage === s);
        return (
          '<div class="lane" data-stage="' +
          s +
          '"><div class="row"><em style="background:' +
          colors[i] +
          '"></em><b>' +
          s +
          "</b>" +
          list.length +
          "</div>" +
          list
            .map(
              (l) =>
                '<article draggable="true" id="' +
                l.id +
                '"><div class="between">' +
                avatar(l.name) +
                '<span class="grip" aria-hidden="true" title="Drag to move">⠿</span>' +
                tag(l.priority, l.priority === "High" ? "hot" : "") +
                "</div>" +
                btn("profile/" + l.id, esc(l.name), "text") +
                "<div>" +
                esc(l.company) +
                "</div><p>" +
                l.source +
                " · " +
                l.owner +
                '</p><select aria-label="Stage for ' +
                esc(l.name) +
                '">' +
                opt(stages, s) +
                "</select></article>",
            )
            .join("") +
          (list.length ? "" : "<p>No matching leads</p>") +
          "</div>"
        );
      })
      .join("") +
    "</div>";
  $(".board").scrollLeft = pos;
  root.querySelectorAll("article").forEach((el) => {
    el.ondragstart = (e) => e.dataTransfer.setData("text/plain", el.id);
    el.querySelector("select").onchange = (e) => {
      move(el.id, e.target.value);
      document.getElementById(el.id)?.querySelector("select").focus();
    };
  });
  root.querySelectorAll(".lane").forEach((el) => {
    el.ondragover = (e) => {
      e.preventDefault();
      el.classList.add("over");
    };
    el.ondragleave = () => el.classList.remove("over");
    el.ondrop = (e) => {
      e.preventDefault();
      el.classList.remove("over");
      const id = e.dataTransfer.getData("text/plain");
      if (lead(id)) move(id, el.dataset.stage);
    };
  });
}
let draft, trace;
matchMedia("(max-width:600px)").addEventListener("change", () => {
  if ($("#editor")) draw();
  else if ($(".run") && trace && !running) showRun(trace, false);
});
function studio(id) {
  draft = structuredClone(db.flows.find((f) => f.id === id) || db.flows[0]);
  main.innerHTML =
    title(
      "Workflow studio",
      btn("newFlow", "＋ New workflow") + enquiryButton,
      "Automation / Builder",
    ) +
    '<div class="studio"><section class="library"><small>Workflows</small>' +
    db.flows
      .map((f) =>
        link(
          "workflows/" + f.id,
          icon(2) +
            "<span>" +
            esc(f.name) +
            "<small>" +
            (f.enabled ? "Enabled" : "Disabled") +
            " · " +
            f.nodes.length +
            " steps</small></span>",
          draft.id === f.id ? "picked" : "",
        ),
      )
      .join("") +
    '<p>Choose an intake workflow on the sample form. Run other triggers on demand with Test.</p></section><div id="editor"></div></div>';
  draw();
}
const nodeIcon = (t) =>
  triggers.includes(t)
    ? 6
    : checks.includes(t)
      ? 7
      : t === "Delay"
        ? 4
        : t === "Assign owner"
          ? 1
          : 3;
function graph(f, visited = [], readonly = false, live = false) {
  let levels = {},
    valid = true;
  try {
    levels = validate(f);
  } catch {
    valid = false;
    f.nodes.forEach((n, i) => (levels[n.id] = i));
  }
  const groups = [];
  for (const n of f.nodes) (groups[levels[n.id]] ??= []).push(n);
  const compact = innerWidth <= 600,
    pitch = compact ? 132 : 236,
    max = Math.max(...groups.map((g) => g.length)),
    w = Math.max(226, max * pitch + (compact ? 8 : 30)),
    h = groups.length * 116 + 22,
    coords = {};
  groups.forEach((g, i) =>
    g.forEach(
      (n, j) =>
        (coords[n.id] = [
          w / 2 + (j - (g.length - 1) / 2) * pitch,
          20 + i * 116,
        ]),
    ),
  );
  let paths = "",
    nodes = "";
  for (const n of f.nodes) {
    const [x, y] = coords[n.id],
      branch = checks.includes(n.type),
      i = nodeIcon(n.type);
    for (const [k, target] of [n.next, n.no].entries()) {
      if (!target || !coords[target]) continue;
      const [a, b] = coords[target],
        m = y + 90;
      paths +=
        '<path d="M' +
        x +
        " " +
        (y + 66) +
        " V" +
        m +
        " H" +
        a +
        " V" +
        b +
        '" class="' +
        (visited.includes(n.id) && visited.includes(target) ? "used" : "") +
        '"/>' +
        (branch
          ? '<text x="' +
            (a + 6) +
            '" y="' +
            (b - 7) +
            '">' +
            (k ? "No" : "Yes") +
            "</text>"
          : "");
    }
    const narrow = compact && groups[levels[n.id]].length > 1;
    const step = readonly && f.steps.find((s) => s.id === n.id);
    const neutral =
      readonly && (!step || stepState(step, f, live) !== "completed");
    nodes +=
      "<button " +
      (readonly ? "disabled" : 'data-op="node/' + n.id + '"') +
      ' style="left:' +
      (x - (narrow ? 62 : 104)) +
      "px;top:" +
      y +
      'px" class="node ' +
      (narrow ? "narrow " : "") +
      "tone" +
      i +
      (visited.includes(n.id) ? (neutral ? " neutral" : " used") : "") +
      '"><i>' +
      (neutral ? "–" : icon(i)) +
      "</i><span><small>" +
      n.id +
      " · " +
      (branch
        ? "Decision"
        : triggers.includes(n.type)
          ? "Trigger"
          : n.type === "Delay"
            ? "Delay"
            : "Action") +
      "</small>" +
      esc(n.type === "Assign owner" ? n.value : n.type) +
      "</span></button>";
  }
  return (
    '<div class="canvas" tabindex="0" aria-label="Workflow canvas"><div class="map" style="width:' +
    w +
    "px;height:" +
    h +
    'px"><svg width="' +
    w +
    '" height="' +
    h +
    '" aria-hidden="true">' +
    paths +
    "</svg>" +
    nodes +
    "</div></div>"
  );
}
function draw() {
  $("#editor").innerHTML =
    '<div class="toolbar"><div class="between"><h2>' +
    esc(draft.name) +
    "</h2>" +
    btn("rename", "Edit name") +
    '</div><div class="row">' +
    btn("toggle", draft.enabled ? "● Enabled" : "Disabled") +
    btn("insert", "＋ Step") +
    btn("save", "Save") +
    btn("test", icon(8) + " Test", "primary") +
    "</div></div>" +
    graph(draft) +
    "<p>Select a step to edit its settings and connections. Save before leaving. Test saves and runs the workflow on sample data.</p>";
  const el = $(".canvas");
  el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
}
function saveFlow() {
  validate(draft);
  change((d) => {
    const i = d.flows.findIndex((f) => f.id === draft.id);
    if (i < 0) d.flows.push(structuredClone(draft));
    else d.flows[i] = structuredClone(draft);
  });
  history.replaceState(null, "", "#workflows/" + draft.id);
  studio(draft.id);
  toast("Workflow saved");
}
function editNode(id) {
  const old = draft.nodes.find((n) => n.id === id),
    start = id === "1",
    others = draft.nodes
      .filter((n) => n.id !== id && n.id !== "1")
      .map((n) => [n.id, n.id + " · " + n.type]);
  if (!old && draft.nodes.length >= 18)
    throw Error("Maximum 18 steps per workflow.");
  const choices = start
    ? draft.id === "capture"
      ? [triggers[0]]
      : triggers
    : [...actions, ...checks];
  modal(
    old ? "Configure step" : "Insert step",
    select("Step type", "type", choices, old?.type) +
      (!old
        ? select(
            "Insert after",
            "after",
            draft.nodes.map((n) => [n.id, n.id + " · " + n.type]),
            draft.nodes.at(-1).id,
          )
        : "") +
      '<div id="params"></div>' +
      (old && !start ? btn("remove/" + id, "Remove step", "danger") : ""),
    "Apply",
    (v) => {
      if (old)
        Object.assign(old, {
          type: v.type,
          value: v.value || "",
          next: v.next,
          no: v.no || "",
        });
      else {
        const parent = draft.nodes.find((n) => n.id === v.after),
          next = String(Math.max(...draft.nodes.map((n) => +n.id)) + 1);
        const port = v.port || "next";
        draft.nodes.push(
          node(next, v.type, parent[port], v.value || "", v.no || ""),
        );
        parent[port] = next;
      }
      draw();
    },
  );
  function params() {
    const t = form.elements.type.value,
      val = t === old?.type ? old.value : defaults[t],
      branch = checks.includes(t);
    const dest = [["", "End"], ...others];
    $("#params").innerHTML =
      (t === "Assign owner"
        ? select("Owner", "value", ["By priority", ...team], val)
        : t === "Set stage"
          ? select("Stage", "value", stages, val)
          : t === "Delay"
            ? field(
                "Simulated hours",
                "value",
                val,
                "number",
                'required min="1" max="720"',
              )
            : defaults[t]
              ? field(
                  t === "Create task" ? "Task name" : "Message preview",
                  "value",
                  val,
                )
              : "") +
      (old
        ? select(branch ? "Yes →" : "Next →", "next", dest, old.next) +
          (branch ? select("No →", "no", dest, old.no) : "")
        : checks.includes(
              draft.nodes.find((n) => n.id === form.elements.after.value).type,
            )
          ? select("Branch", "port", [
              ["next", "Yes"],
              ["no", "No"],
            ])
          : "") +
      (branch
        ? "<p>Connect two different destinations before saving. Use + Step to insert on either branch.</p>"
        : "");
  }
  form.elements.type.onchange = params;
  if (!old) form.elements.after.onchange = params;
  params();
}
function historyRows(rows) {
  return (
    rows
      .map((r) =>
        btn(
          "run/" + r.id,
          "<span><b>" +
            esc(r.name) +
            "</b><small>" +
            esc(r.trigger) +
            " · " +
            time(r.start) +
            " · " +
            (r.duration / 1000).toFixed(1) +
            "s</small></span>" +
            tag(r.error ? "Failed" : "Success", r.error ? "hot" : ""),
          "history",
        ),
      )
      .join("") || empty
  );
}
// Earlier local histories stored only the human-readable result.
function stepState(s, run, live) {
  if (s.status === "failed" || s.title === "Write failed") return "failed";
  if (
    s.status === "skipped" ||
    (s.title === "Create task" &&
      s.detail === "Open task already exists · skipped")
  )
    return "skipped";
  const writes = [
    "Lead created",
    "Lead updated",
    "Assign owner",
    "Classify enquiry",
    "Set stage",
    "Create task",
    "Execution recorded",
  ];
  if (writes.includes(s.title)) {
    if (run.error) return "discarded";
    if (live) return "pending";
  }
  return "completed";
}
function stepRow(s, run, live) {
  const state = stepState(s, run, live);
  const labels = {
    failed: "Failed",
    skipped: "Skipped",
    discarded: "Not saved",
    pending: "Pending save",
    completed: "",
  };
  const name =
    s.title === "Execution recorded" && live ? "Saving execution" : s.title;
  return (
    '<li class="' +
    state +
    '"><b>' +
    esc(name) +
    "</b>" +
    (labels[state] ? " <small>" + labels[state] + "</small>" : "") +
    "<div>" +
    esc(s.detail.replace(/ · skipped$/, "")) +
    "</div></li>"
  );
}
function showRun(r, live) {
  trace = r;
  main.innerHTML =
    title(
      r.name,
      link("history", "All runs", "button") +
        (!live && r.error && !db.runs.some((x) => x.retry === r.id)
          ? btn("retry", "Retry", "primary")
          : ""),
      "Execution / " + time(r.start),
    ) +
    '<div class="grid run"><section><div class="between"><h2>' +
    esc(r.trigger) +
    "</h2>" +
    tag(
      live ? "Running…" : r.error ? "Failed" : "Completed",
      r.error ? "hot" : "",
    ) +
    "</div>" +
    (r.error
      ? '<p class="rollback">Temporary changes were discarded. No lead or task changes were saved.</p>'
      : "") +
    "<ol>" +
    r.steps.map((s) => stepRow(s, r, live)).join("") +
    "</ol></section><section><small>Run details</small><h2>" +
    esc(r.input.name || lead(r.input.id)?.name) +
    "</h2><p>" +
    (r.request ? "Sample enquiry" : "Manual test") +
    " · " +
    (live ? "Processing" : (r.duration / 1000).toFixed(1) + " seconds") +
    "</p><p>" +
    (r.error
      ? "Simulated CRM timeout. Only this execution log was retained."
      : live
        ? "Changes are temporary until the run completes."
        : "Run saved locally. Messages and delays are simulated.") +
    "</p>" +
    link("workflows/" + r.flow, "View workflow →") +
    "</section></div>";
  if (r.nodes) {
    $(".run section:last-child").insertAdjacentHTML(
      "beforeend",
      graph(
        r,
        r.steps.map((s) => s.id),
        true,
        live,
      ),
    );
    const el = $(".canvas");
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }
  if (live) {
    clearTimeout(timer);
    $("#toast").textContent = "Running · " + r.steps.at(-1).title;
  }
  if (!live) history.replaceState(null, "", "#execution/" + r.id);
  if (!live) $("#toast").textContent = "";
}
function render() {
  if (running) return;
  $("#toast").textContent = "";
  const [page, id] = location.hash.slice(1).split("/");
  dialog.close();
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.classList.toggle("active", a.hash === "#" + (page || "overview")),
    );
  const saved = page === "execution" && db.runs.find((r) => r.id === id);
  if (saved) showRun(saved, false);
  else if (page === "workflows") studio(id);
  else if (page === "pipeline" || page === "tasks") board(page === "tasks");
  else if (page === "history")
    main.innerHTML =
      title("Execution history", enquiryButton) +
      "<section>" +
      historyRows(db.runs) +
      "</section>";
  else dashboard(page === "reports");
  window.scrollTo(0, 0);
}
async function action(op, id) {
  if (running) return toast("Wait for the current run to finish.");
  if (op === "reset") {
    dialog.close();
    modal(
      "Reset demonstration?",
      "All local records, settings and workflows will be replaced.",
      "Reset",
      () => {
        commit(seed());
        location.hash = "overview";
        render();
        toast("Sample data restored");
      },
    );
  }
  if (op === "lead" || op === "enquiry") leadForm(id, op === "enquiry");
  if (op === "profile") {
    const l = lead(id);
    modal(
      l.name,
      "<p>" +
        esc(l.company) +
        " · " +
        esc(l.email) +
        "</p><p>" +
        esc(
          [l.stage, l.priority, l.owner, l.source, l.category]
            .filter(Boolean)
            .join(" · "),
        ) +
        "</p><p>" +
        esc(l.notes) +
        "</p><h3>Activity</h3>" +
        activity(id),
      "Edit lead",
      () => setTimeout(() => leadForm(id), 0),
    );
  }
  if (op === "task") taskForm();
  if (op === "done") {
    change((d) => {
      const t = d.tasks.find((a) => a.id === id);
      t.done = !t.done;
      log(
        d,
        lead(t.lead),
        (t.done ? "Completed" : "Reopened") + " · " + t.title,
      );
    });
    boardRows(true);
    toast("Task updated");
  }
  if (op === "csv") csv();
  if (op === "newFlow" || op === "rename")
    modal(
      "Workflow details",
      field("Name", "name", op === "rename" ? draft.name : "") +
        (op === "newFlow" ? select("Trigger", "trigger", triggers) : ""),
      "Apply",
      (v) => {
        if (op === "newFlow")
          draft = template(uid(), v.name, [[v.trigger, 2], ["Create task"]]);
        else draft.name = v.name;
        draw();
      },
    );
  if (op === "node" || op === "insert") editNode(id);
  if (op === "remove") {
    const n = draft.nodes.find((x) => x.id === id);
    draft.nodes = draft.nodes.filter((x) => x !== n);
    for (const x of draft.nodes)
      for (const k of ["next", "no"]) if (x[k] === id) x[k] = n.next;
    dialog.close();
    draw();
  }
  if (op === "save") saveFlow();
  if (op === "toggle") {
    draft.enabled = !draft.enabled;
    try {
      saveFlow();
    } catch (e) {
      draft.enabled = !draft.enabled;
      throw e;
    }
  }
  if (op === "test") {
    saveFlow();
    if (!draft.enabled) throw Error("Enable this workflow first.");
    modal(
      "Test workflow",
      select(
        "Sample lead",
        "id",
        db.leads.map((l) => [l.id, l.name + " · " + l.stage]),
      ) +
        select("Scenario", "scenario", ["Normal", "Simulate write failure"]) +
        "<p>This test updates the local sample records.</p>",
      "Run test",
      (v) => execute(draft, { id: v.id }, v.scenario !== "Normal").catch(error),
    );
  }
  if (op === "run") location.hash = "execution/" + id;
  if (op === "retry") {
    if (db.runs.some((x) => x.retry === trace.id))
      throw Error("Already retried.");
    await execute(
      db.flows.find((f) => f.id === trace.flow),
      trace.input,
      false,
      trace.id,
      trace.request,
    );
  }
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-op]");
  if (el) action(...el.dataset.op.split("/")).catch(error);
  if (running && e.target.closest("a")) {
    e.preventDefault();
    toast("Finishing workflow…");
  }
});
window.onhashchange = render;
render();
