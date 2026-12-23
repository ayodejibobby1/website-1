const stages = ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"],
  sources = ["Website", "Referral", "Email", "Social", "Event"],
  priorities = ["Normal", "High", "Low"],
  team = ["Nora James", "Kai West", "Imani Cole"],
  key = "relaydesk.v1";
const uid = () => crypto.randomUUID(),
  now = () => Date.now();
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
const triggers = [
  "Enquiry received",
  "Lead selected",
  "Follow-up review",
  "Client signed",
  "Deadline review",
];
const checks = [
  "High priority?",
  "From website?",
  "Overdue task?",
  "Won client?",
];
const actions = [
  "Classify enquiry",
  "Assign owner",
  "Create task",
  "Simulate email",
  "Set stage",
  "Delay",
];
const defaults = {
  "Assign owner": "By priority",
  "Create task": "Follow up",
  Delay: "24",
  "Set stage": "Qualified",
  "Simulate email":
    "Thank you for your enquiry. Your request has reached our team.",
};
function node(id, type, next = "", value = defaults[type] || "", no = "") {
  return { id, type, next, value, no };
}
function template(id, name, rows) {
  return {
    id,
    name,
    enabled: true,
    nodes: rows.map(([type, next, value, no], i) =>
      node(String(i + 1), type, String(next || ""), value, String(no || "")),
    ),
  };
}
function seed() {
  const flows = [
    template("capture", "Enquiry routing", [
      [triggers[0], 2],
      [actions[0], 3],
      [checks[0], 4, undefined, 5],
      [actions[1], 6, team[1]],
      [actions[1], 6, team[0]],
      [actions[2], 7],
      [actions[3]],
    ]),
    template("qualify", "Lead qualification", [
      [triggers[1], 2],
      [checks[0], 3, undefined, 4],
      [actions[4]],
      [actions[2], 0, "Review lead fit"],
    ]),
    template("follow", "Follow-up reminder", [
      [triggers[2], 2],
      ["Delay", 3],
      [actions[2], 4, "Call customer"],
      [
        actions[3],
        0,
        "Just checking in. Would you like to discuss the next step?",
      ],
    ]),
    template("welcome", "Client onboarding", [
      [triggers[3], 2],
      [checks[3], 3, undefined, 5],
      [actions[1], 4, team[2]],
      [actions[2], 0, "Arrange kickoff"],
      [actions[2], 0, "Confirm contract"],
    ]),
    template("late", "Overdue escalation", [
      [triggers[4], 2],
      [checks[2], 3, undefined, 5],
      [actions[1], 4, team[2]],
      [actions[2], 0, "Escalate overdue enquiry"],
      [actions[0]],
    ]),
  ];
  const leads = [
    "Maya Hart",
    "Jon Cole",
    "Elena Ross",
    "Tom Silva",
    "Ava Green",
    "Theo Lane",
    "Tara Wynn",
    "Leo Mills",
    "Mia Reid",
    "Caleb Wood",
    "Leah Lake",
    "Ian Lowe",
  ].map((name, i) => ({
    id: uid(),
    name,
    email: "contact" + i + "@example.com",
    company: [
      "Arc Studio",
      "Hill House",
      "Forma",
      "Plane Works",
      "Tide Books",
      "East Lane",
      "Finch",
      "Outline",
      "Red Oak",
      "Vale",
      "Northline",
      "Meadow",
    ][i],
    source: sources[[0, 1, 0, 2, 3, 1, 0, 0, 2, 4, 1, 0][i]],
    stage: stages[[0, 1, 2, 3, 4, 5, 0, 2, 3, 4, 2, 0][i]],
    owner: team[i % 3],
    priority: priorities[i % 3],
    notes: "Requested a project consultation.",
  }));
  const tasks = leads.slice(0, 8).map((l, i) => ({
    id: uid(),
    lead: l.id,
    title: [
      "Send project outline",
      "Book discovery call",
      "Confirm scope",
      "Review proposal",
      "Arrange kickoff",
      "Archive brief",
      "Return call",
      "Prepare estimate",
    ][i],
    owner: l.owner,
    priority: l.priority,
    due: day(i - 1),
    done: i >= 4 && i < 7,
  }));
  const activity = leads.map((l, i) => ({
    lead: l.id,
    time: now() - (i + 1) * 900000,
    text: "Enquiry added from " + l.source,
  }));
  return {
    flows,
    leads,
    tasks,
    activity,
    runs: [],
    requests: leads.map((l) => l.email),
    operator: team[0],
  };
}
function validate(f) {
  const seen = new Set(),
    stack = new Set(),
    levels = {};
  if (!f.name.trim() || !triggers.includes(f.nodes[0].type))
    throw Error("Choose a trigger and workflow name.");
  function visit(id, depth) {
    if (!id) return;
    if (stack.has(id)) throw Error("Loop detected. Connect to a later step.");
    if (levels[id] >= depth) return;
    const n = f.nodes.find((n) => n.id === id);
    if (!n) throw Error("Connection missing.");
    if (checks.includes(n.type) && (!n.next || !n.no || n.next === n.no))
      throw Error("Connect Yes and No to different steps.");
    seen.add(id);
    stack.add(id);
    levels[id] = depth;
    visit(n.next, depth + 1);
    visit(n.no, depth + 1);
    stack.delete(id);
  }
  visit("1", 0);
  if (seen.size !== f.nodes.length)
    throw Error("Unconnected step. Reconnect or remove it before saving.");
  if (!f.nodes.some((n) => actions.includes(n.type) && n.type !== "Delay"))
    throw Error("Add an action before saving.");
  return levels;
}
let db, snapshot;
try {
  snapshot = localStorage.getItem(key);
  db = snapshot ? JSON.parse(snapshot) : seed();
} catch {
  db = seed();
}
function commit(data) {
  if (localStorage.getItem(key) !== snapshot)
    throw Error("Workspace changed. Reload this tab first.");
  const raw = JSON.stringify(data);
  localStorage.setItem(key, raw);
  snapshot = raw;
  db = data;
}
function log(d, l, text) {
  d.activity.unshift({ lead: l.id, time: now(), text });
}
function change(fn) {
  const d = structuredClone(db);
  fn(d);
  commit(d);
}
// Execute in isolation. Only a successful run publishes its staged CRM changes.
let running = false;
async function execute(flow, input, fail = false, retry = "", request = "") {
  if (running) return;
  validate(flow);
  if (!flow.enabled) throw Error("Enable this workflow first.");
  if (request && db.requests.includes(request))
    throw Error("This enquiry was already processed.");
  const d = structuredClone(db),
    start = now(),
    steps = [];
  const run = {
    nodes: structuredClone(flow.nodes),
    id: uid(),
    flow: flow.id,
    name: flow.name,
    trigger: flow.nodes[0].type,
    start,
    input,
    request,
    retry,
    steps,
  };
  let lead = d.leads.find((l) => l.id === input.id),
    hours = 0;
  running = true;
  history.pushState(null, "", "#execution");
  window.scrollTo(0, 0);
  async function step(title, detail, id = "", status = "completed") {
    steps.push({ title, detail, id, status });
    showRun(run, true);
    await new Promise((resolve) => setTimeout(resolve, 480));
  }
  try {
    await step(run.trigger, request ? "Sample form" : "Manual test", "1");
    if (request) {
      lead = d.leads.find((l) => l.email === input.email);
      await step(
        "Duplicate check",
        lead ? "Existing email matched" : "New contact",
      );
      if (!lead) {
        lead = { id: uid(), stage: "New", owner: d.operator };
        d.leads.unshift(lead);
      }
      const existing = !!lead.email;
      Object.assign(lead, input);
      d.requests.push(request);
      await step(existing ? "Lead updated" : "Lead created", lead.name);
    }
    let id = flow.nodes[0].next;
    while (id) {
      const n = flow.nodes.find((n) => n.id === id),
        v = n.value,
        t = n.type;
      let result = v,
        status = "completed";
      id = n.next;
      if (checks.includes(t)) {
        const yes = [
          lead.priority === "High",
          lead.source === "Website",
          d.tasks.some((a) => a.lead === lead.id && !a.done && a.due < day()),
          lead.stage === "Won",
        ][checks.indexOf(t)];
        result = yes ? "Yes" : "No";
        if (!yes) id = n.no;
      } else if (t === "Classify enquiry") {
        lead.category = /urgent|asap/i.test(lead.notes)
          ? "Urgent"
          : lead.source + " enquiry";
        if (lead.category === "Urgent") lead.priority = "High";
        result = lead.category + " · " + lead.priority;
      } else if (t === "Assign owner")
        result = lead.owner =
          v === "By priority" ? team[lead.priority === "High" ? 1 : 0] : v;
      else if (t === "Set stage") lead.stage = v;
      else if (t === "Delay") {
        hours += Number(v);
        result = "Simulated +" + v + " hours";
      } else if (t === "Create task") {
        const due = day(1 + Math.floor(hours / 24));
        if (
          d.tasks.some((a) => a.title === v && a.lead === lead.id && !a.done)
        ) {
          status = "skipped";
          result = "Open task already exists";
        } else {
          d.tasks.unshift({
            id: uid(),
            lead: lead.id,
            title: v,
            owner: lead.owner,
            due,
            priority: lead.priority,
            done: false,
          });
          result = v + " · " + lead.owner + " · " + due;
        }
      } else if (t === "Simulate email")
        result = "Preview only · " + lead.email + " · " + v;
      await step(t, result, n.id, status);
    }
    if (fail) {
      run.error =
        "Simulated CRM timeout. No changes saved to customer records. Retry to complete the run.";
      await step("Write failed", "Simulated CRM timeout", "", "failed");
    } else {
      log(
        d,
        lead,
        flow.name + " completed · " + lead.stage + " · " + lead.owner,
      );
      await step("Execution recorded", lead.name);
    }
    run.duration = now() - start;
    const target = fail ? structuredClone(db) : d;
    target.runs.unshift(run);
    commit(target);
    showRun(run, false);
  } finally {
    running = false;
  }
}
