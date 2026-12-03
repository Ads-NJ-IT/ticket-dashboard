// ==UserScript==
// @name         Ticket Triage (Freshservice)
// @namespace    https://github.com/Ads-NJ-IT/ticket-dashboard
// @version      0.2.0
// @description  Claude's triage suggestions for unassigned tickets, with one-click apply. Open https://adsofnjinc.freshservice.com/a/ticket-triage
// @match        https://adsofnjinc.freshservice.com/a/ticket-triage*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Ads-NJ-IT/ticket-dashboard/main/ticket-triage.user.js
// @downloadURL  https://raw.githubusercontent.com/Ads-NJ-IT/ticket-dashboard/main/ticket-triage.user.js
// ==/UserScript==
(function () {
  "use strict";
  /* Ticket Triage. Claude writes its suggestions into this browser's storage (key adsTriage.v1) from a Claude chat
     using Claude in Chrome. Nothing is stored on the tickets. Applying a pick uses your own logged-in session. */
  var KEY = "adsTriage.v1", PENDING = "adsTriage.pending";
  var TICKET = "https://adsofnjinc.freshservice.com/a/tickets/";
  var HIDE = { 16000017956: 1, 16003613169: 1, 16003021295: 1, 16000018060: 0 };   /* Menachem, Efraim, Ninja Migration Support */
  var NICK = { 16004027945: "Chaim Tzvi", 16000018060: "Chaim B.", 16004109455: "Janelle" };
  var PRI = { Low: [1, 1], Medium: [2, 2], High: [3, 3], Urgent: [4, 3] };

  var SPELLS = [
    ["Imperio", "Full run", "Goes through every unassigned Open ticket and suggests a tech and priority for each, with the reason."],
    ["Impervius", "Quick pass since last run", "Only the tickets that came in since the last run: Urgent, High, VIP, PH and deletes."],
    ["Legilimens", "Learning pass only", "Reviews today's assignments to learn how you route tickets, then asks about anything unclear. Changes nothing."]
  ];
  var LABEL = { Imperio: "Full run", Impervius: "Quick pass", Legilimens: "Learning pass" };
  function label(spell) { var k = String(spell || "").split(" ")[0]; return (LABEL[k] || spell) + (String(spell || "").indexOf("(") > 0 ? " " + spell.slice(spell.indexOf("(")) : ""); }

  var FORMAT = 'When done, do NOT post the list in chat. With Claude in Chrome, open any adsofnjinc.freshservice.com tab and run ' +
    'localStorage.setItem("adsTriage.v1", JSON.stringify(DATA)). DATA = {spell, at: ISO time, summary: "N in queue, N listed", ' +
    'sections: [{name, tickets: [{id, who, created (ISO), age (working hours over 4, or null), summary, kind ("assign"|"merge"|"delete"), ' +
    'tech (agent first name or ""), priority ("Low"|"Medium"|"High"|"Urgent"|""), why (short: previous ticket, lane/strength, or load with counts), ' +
    'mergeInto ({id, summary} for merges), note (prefilled instruction or "")}]}]}. For Legilimens use DATA = {spell, at, text, questions: [..]}. ' +
    'Then reply in chat with one line: "Page filled". Change nothing in Freshservice.';
  function prompt(spell) {
    if (spell === "Legilimens") return "Legilimens\n\nStarted from the ticket triage page. Do the learning pass per the legilimens and ticket-triage skills. " + FORMAT;
    return spell + "\n\nStarted from the ticket triage page. Do the run per the " + spell.toLowerCase() + " and ticket-triage skills. " + FORMAT;
  }

  var CSS = ":root{--bg:#f4f6f8;--card:#fff;--ink:#16212b;--muted:#5f6f7e;--line:#dde3e9;--acc:#1f7a95;--warn:#b83a3a;--amber:#a86a0c;--ok:#2f7d32;--chg:#e8f3f7;--font:'Segoe UI',system-ui,-apple-system,Roboto,Arial,sans-serif}" +
    "@media (prefers-color-scheme:dark){:root{--bg:#12181e;--card:#1a232b;--ink:#e8eef3;--muted:#8fa1b1;--line:#2a3640;--acc:#4fb8d3;--warn:#ee7b7b;--amber:#e0a540;--ok:#7bc47f;--chg:#1d3440;color-scheme:dark}}" +
    "*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.45 var(--font)}main{max-width:1100px;margin:0 auto;padding:14px 16px 60px}" +
    "h1{font-size:20px;margin:0 0 2px}.muted{color:var(--muted);font-size:12px}a{color:var(--acc);text-decoration:none}a:hover{text-decoration:underline}" +
    ".spells{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin:12px 0}.spell{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px}" +
    ".spell b{display:block;font-size:14px}.spell .k{font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}.spell p{margin:4px 0 8px;font-size:12px;color:var(--muted)}" +
    "button{font:inherit;font-size:12px;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:6px;padding:5px 10px;cursor:pointer}button:hover{border-color:var(--acc)}button.pri{background:var(--acc);border-color:var(--acc);color:#fff}" +
    "input,select{font:inherit;font-size:12px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:4px 6px}" +
    ".status{margin:6px 0;font-size:13px}.status.err{color:var(--warn)}.sec{margin-top:18px}.sh{display:flex;gap:8px;align-items:center;border-bottom:1px solid var(--line);padding-bottom:4px}" +
    ".sh b{flex:1;font-size:14px}.tk{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin-top:6px}.tk.chg{background:var(--chg)}" +
    ".top{display:grid;grid-template-columns:minmax(0,1fr) 120px 92px;gap:8px;align-items:center}.top select{width:100%}.ds{margin:3px 0}.why{font-size:12px;color:var(--muted)}" +
    ".old{color:var(--amber);font-size:12px}.mg{border-left:2px solid var(--line);padding-left:8px;margin:3px 0;font-size:13px}.nt{width:100%;margin-top:5px}" +
    ".skipped .tk{opacity:.4}.res{font-size:12px;margin-left:6px}.res.ok{color:var(--ok)}.res.err{color:var(--warn)}.done{opacity:.55}.pre{white-space:pre-wrap;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px;margin-top:10px}" +
    ".bar{position:sticky;bottom:0;display:flex;gap:10px;align-items:center;background:var(--card);border:1px solid var(--acc);border-radius:10px;padding:8px 12px;margin-top:16px}.bar[hidden]{display:none}.bar b{flex:1}button.danger{border-color:var(--warn);color:var(--warn)}.sel{margin-right:6px;vertical-align:-2px}.tk.picked{border-color:var(--acc)}";

  try { window.stop(); } catch (e) {}
  document.documentElement.innerHTML = '<head><meta charset="utf-8"><title>Ticket Triage</title><style>' + CSS + '</style></head>' +
    '<body><main><h1>Ticket Triage</h1><div class="muted">Claude suggests, you decide. Nothing changes until you apply it.</div>' +
    '<div class="spells" id="spells"></div><div class="status" id="status"></div><div id="list"></div>' +
    '<div class="muted" id="cnt" style="margin-top:12px"></div>' +
    '<div class="bar" id="bar" hidden><b id="selcount"></b><span id="confirm"></span><button class="pri" id="applysel">Apply picks</button><button class="danger" id="delsel">Delete tickets</button><button id="clearsel">Clear</button></div></main></body>';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function link(id) { return '<a href="' + TICKET + id + '" target="_blank" rel="noopener">' + id + "</a>"; }
  function when(iso) { try { return new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  function status(t, err) { var s = $("status"); s.textContent = t || ""; s.className = "status" + (err ? " err" : ""); }

  /* Agents, shown by first name. */
  var agents = [], byName = {};
  async function loadAgents() {
    var r = await fetch("/api/_/bootstrap/agents_groups", { headers: { accept: "application/json" }, credentials: "same-origin" });
    if (!r.ok) throw new Error("agents " + r.status);
    var j = await r.json(), list = (j.agents || []).filter(function (a) { return !a.deleted && a.agent_type === 1 && !HIDE[a.id]; });
    var firsts = {}; list.forEach(function (a) { var f = String(a.name || "").trim().split(/\s+/)[0]; firsts[f] = (firsts[f] || 0) + 1; });
    agents = list.map(function (a) {
      var parts = String(a.name || "").trim().split(/\s+/), f = parts[0];
      var label = NICK[a.id] || (firsts[f] > 1 ? f + " " + (parts[parts.length - 1] || "").charAt(0) + "." : f);
      return { id: a.id, label: label, full: a.name };
    }).sort(function (a, b) { return a.label.localeCompare(b.label); });
    byName = {}; agents.forEach(function (a) { byName[a.label.toLowerCase()] = a; byName[String(a.full).toLowerCase()] = a; byName[a.label.split(" ")[0].toLowerCase()] = byName[a.label.split(" ")[0].toLowerCase()] || a; });
  }
  function agentFor(name) { return name ? byName[String(name).toLowerCase()] || null : null; }

  /* CSRF token for writes, read from a normal Freshservice page. */
  var csrf = null;
  async function token() {
    if (csrf) return csrf;
    var t = await (await fetch("/a/dashboard/default", { credentials: "same-origin", headers: { accept: "text/html,application/xhtml+xml" } })).text();
    var m = t.match(/name="csrf-token"\s+content="([^"]+)"/) || t.match(/content="([^"]+)"\s+name="csrf-token"/);
    if (!m) throw new Error("Could not get a session token. Refresh, or log in to Freshservice.");
    return (csrf = m[1]);
  }
  async function call(method, path, body) {
    var h = { "X-CSRF-Token": await token(), "X-Requested-With": "XMLHttpRequest", accept: "application/json" };
    if (body) h["Content-Type"] = "application/json";
    var r = await fetch(path, { method: method, headers: h, credentials: "same-origin", body: body ? JSON.stringify(body) : undefined });
    if (r.status === 429) { await new Promise(function (s) { setTimeout(s, (+r.headers.get("retry-after") || 10) * 1000); }); return call(method, path, body); }
    return r;
  }

  /* Spell buttons. */
  function drawSpells() {
    $("spells").innerHTML = SPELLS.map(function (s, i) {
      return '<div class="spell"><b>' + esc(s[1]) + "</b><p>" + esc(s[2]) + '</p><button class="pri" data-run="' + i + '">Run now</button></div>';
    }).join("");
  }
  function runSpell(i) {
    var s = SPELLS[i][0];
    set(PENDING, { spell: s, at: Date.now() });
    window.open("https://claude.ai/new?q=" + encodeURIComponent(prompt(s)), "_blank", "noopener");
    showPending();
  }
  function showPending() {
    var p = get(PENDING), d = get(KEY);
    if (p && (!d || Date.parse(d.at) < p.at) && Date.now() - p.at < 3600e3) status(label(p.spell) + " opened in a Claude tab at " + new Date(p.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ". Press Enter there to start it. This page fills in when Claude finishes.");
    else if (d) status("Last run: " + label(d.spell) + " at " + when(d.at) + (d.summary ? " · " + d.summary : ""));
    else status("No suggestions yet. Pick a run and click Run now.");
  }
  async function deleteSelected() {
    var ids = selected();
    var out = [];
    for (var k = 0; k < ids.length; k++) {
      var r = await call("DELETE", "/api/_/tickets/" + ids[k]), res = $("r" + ids[k]);
      var ok = r.status === 204 || r.status === 405;
      if (res) { res.textContent = ok ? "Deleted" : "Delete failed (" + r.status + ")"; res.className = "res " + (ok ? "ok" : "err"); if (ok) { var tk = res.closest(".tk"); tk.classList.add("done"); tk.querySelector(".sel").checked = false; } }
      out.push(ids[k] + (ok ? " deleted" : " failed"));
      await new Promise(function (s) { setTimeout(s, 700); });
    }
    status("Delete tickets: " + out.join(", ")); refresh();
  }
  function selected() { return [].map.call(document.querySelectorAll(".tk:not(.done) .sel:checked"), function (c) { return c.closest(".tk").dataset.id; }); }

  /* The form. */
  var data = null, skipped = {};
  function opts(list, v) { return list.map(function (x) { return "<option" + (x === v ? " selected" : "") + ">" + esc(x) + "</option>"; }).join(""); }
  function draw() {
    data = get(KEY);
    showPending();
    var host = $("list");
    if (!data) { host.innerHTML = ""; return; }
    if (data.text || data.questions) {
      host.innerHTML = '<div class="pre">' + esc(data.text || "") + (data.questions && data.questions.length ? "\n\nQuestions:\n" + data.questions.map(function (q, n) { return (n + 1) + ". " + q; }).join("\n") : "") +
        '</div><div class="muted" style="margin-top:6px">Answer in the Claude tab that ran this.</div>';
      return;
    }
    var names = ["Skip"].concat(agents.map(function (a) { return a.label; }));
    var pris = ["—", "Low", "Medium", "High", "Urgent"];
    host.innerHTML = (data.sections || []).map(function (sec, i) {
      var rows = (sec.tickets || []).map(function (t) {
        var meta = '<input type="checkbox" class="sel" aria-label="Select ' + t.id + '">' + link(t.id) + ' <span class="muted">· ' + esc(t.who) + " · " + when(t.created) + "</span>" + (t.age ? ' <span class="old">' + esc(t.age) + "h open</span>" : "") + '<span class="res" id="r' + t.id + '"></span>';
        var ag = agentFor(t.tech), tech = ag ? ag.label : "Skip", pri = t.priority || "—", ctrl, body;
        if (t.kind === "merge" || t.kind === "delete") {
          var a = t.kind === "merge" ? "merge into " + (t.mergeInto && t.mergeInto.id) : "delete";
          ctrl = '<select data-k="act" data-d="' + esc(a) + '">' + opts([a, "Skip"], a) + "</select><span></span>";
        } else ctrl = '<select data-k="t" data-d="' + esc(tech) + '">' + opts(names, tech) + '</select><select data-k="p" data-d="' + esc(pri) + '">' + opts(pris, pri) + "</select>";
        body = t.kind === "merge"
          ? '<div class="mg"><span class="muted">Merging away:</span> ' + esc(t.summary) + '</div><div class="mg"><span class="muted">Into</span> ' + link(t.mergeInto && t.mergeInto.id) + ": " + esc(t.mergeInto && t.mergeInto.summary) + "</div>"
          : '<div class="ds">' + esc(t.summary) + "</div>";
        return '<div class="tk" data-id="' + t.id + '"><div class="top"><span>' + meta + "</span>" + ctrl + "</div>" + body +
          (t.why ? '<div class="why">Why: ' + esc(t.why) + "</div>" : "") +
          '<input class="nt" data-k="n" data-d="' + esc(t.note || "") + '" value="' + esc(t.note || "") + '" placeholder="Note to Claude, like: add a private note saying…"></div>';
      }).join("");
      return '<div class="sec' + (skipped[i] ? " skipped" : "") + '" data-sec="' + i + '"><div class="sh"><b><input type="checkbox" class="selsec" data-selsec="' + i + '" aria-label="Select section">' + esc(sec.name) + ' <span class="muted">(' + (sec.tickets || []).length + ")</span></b>" +
        '<span class="res" id="s' + i + '"></span><button data-skip="' + i + '">' + (skipped[i] ? "Unskip" : "Skip section") + '</button><button class="pri" data-send="' + i + '">Apply section</button></div>' + rows + "</div>";
    }).join("");
    refresh();
  }
  function picks(i, onlySel) {
    if (skipped[i]) return [];
    var out = [];
    document.querySelectorAll('[data-sec="' + i + '"] .tk:not(.done)').forEach(function (r) {
      if (onlySel && !r.querySelector(".sel").checked) return;
      var g = function (k) { var e = r.querySelector('[data-k="' + k + '"]'); return e ? e.value.trim() : ""; };
      var p = { id: r.dataset.id, act: g("act"), tech: g("t"), pri: g("p"), note: g("n") };
      if ((p.act && p.act !== "Skip") || (p.tech && p.tech !== "Skip") || (p.pri && p.pri !== "—") || p.note) out.push(p);
    });
    return out;
  }
  function refresh() {
    document.querySelectorAll(".tk").forEach(function (r) {
      r.classList.toggle("chg", [].some.call(r.querySelectorAll("[data-k]"), function (e) { return e.value.trim() !== e.dataset.d; }));
    });
    var n = 0; (data && data.sections || []).forEach(function (_, i) { n += picks(i).length; });
    $("cnt").textContent = n + " tickets with a pick";
    var sel = selected();
    document.querySelectorAll(".tk").forEach(function (r) { r.classList.toggle("picked", r.querySelector(".sel").checked); });
    $("bar").hidden = !sel.length; $("selcount").textContent = sel.length + " selected"; $("confirm").innerHTML = "";
  }
  async function apply(list, label) {
    if (!list.length) { status("Nothing set in " + label + ".", true); return; }
    var forClaude = [];
    for (var k = 0; k < list.length; k++) {
      var p = list[k], res = $("r" + p.id), done = [];
      try {
        if (p.act === "delete") {
          var d = await call("DELETE", "/api/_/tickets/" + p.id);
          if (d.status !== 204 && d.status !== 405) throw new Error("delete " + d.status);
          done.push("deleted");
        } else if (p.act && p.act.indexOf("merge") === 0) {
          forClaude.push(p.id + " " + p.act + (p.note ? " | note: " + p.note : ""));
        } else {
          var body = {}, ag = agentFor(p.tech);
          if (p.tech && p.tech !== "Skip") { if (!ag) throw new Error("unknown tech " + p.tech); body.responder_id = ag.id; }
          if (PRI[p.pri]) { body.priority = PRI[p.pri][0]; body.urgency = PRI[p.pri][1]; }
          if (Object.keys(body).length) {
            var u = await call("PUT", "/api/_/tickets/" + p.id, body);
            if (!u.ok) throw new Error("update " + u.status + " " + (await u.text()).slice(0, 120));
            var chk = await (await call("GET", "/api/v2/tickets/" + p.id)).json();
            if (body.responder_id && chk.ticket && chk.ticket.responder_id !== body.responder_id) throw new Error("agent did not stick");
            done.push([p.tech !== "Skip" ? p.tech : "", PRI[p.pri] ? p.pri : ""].filter(Boolean).join(", "));
          }
          if (p.note) forClaude.push(p.id + " | note: " + p.note + (done.length ? " (already assigned)" : ""));
        }
        if (done.length) { res.textContent = "Done: " + done.join(", "); res.className = "res ok"; res.closest(".tk").classList.add("done"); }
        else if (forClaude.length && forClaude[forClaude.length - 1].indexOf(p.id) === 0) { res.textContent = "Sent to Claude"; res.className = "res"; }
      } catch (e) { res.textContent = String(e.message || e); res.className = "res err"; }
      await new Promise(function (s) { setTimeout(s, 700); });
    }
    if (forClaude.length) window.open("https://claude.ai/new?q=" + encodeURIComponent("Piertotum Locomotor\n" + forClaude.join("\n") + "\n\n(Started from the ticket triage page. Assign/priority/delete were already applied there; do only these lines.)"), "_blank", "noopener");
    status(label + ": applied. " + (forClaude.length ? forClaude.length + " line(s) opened in a Claude tab. Press Enter there to send." : ""));
    refresh();
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.run != null) runSpell(+b.dataset.run);
    else if (b.id === "applysel") { var all = []; (data && data.sections || []).forEach(function (_, i) { all = all.concat(picks(i, true)); }); apply(all, "Selected tickets"); }
    else if (b.id === "delsel") { var n = selected().length; $("confirm").innerHTML = 'Delete ' + n + ' ticket' + (n > 1 ? "s" : "") + '? <button class="danger" id="delyes">Yes, delete</button> <button id="delno">No</button>'; }
    else if (b.id === "delyes") { $("confirm").innerHTML = ""; deleteSelected(); }
    else if (b.id === "delno") { $("confirm").innerHTML = ""; }
    else if (b.id === "clearsel") { document.querySelectorAll(".sel,.selsec").forEach(function (c) { c.checked = false; }); refresh(); }
    else if (b.dataset.skip != null) { var i = +b.dataset.skip; skipped[i] = !skipped[i]; b.textContent = skipped[i] ? "Unskip" : "Skip section"; b.closest(".sec").classList.toggle("skipped", !!skipped[i]); refresh(); }
    else if (b.dataset.send != null) { var j = +b.dataset.send; if (skipped[j]) { status("That section is skipped. Unskip it first.", true); return; } apply(picks(j), data.sections[j].name).then(function () { $("s" + j).textContent = "Applied"; }); }
  });
  document.addEventListener("input", refresh);
  document.addEventListener("change", function (e) {
    if (e.target.dataset && e.target.dataset.selsec != null) document.querySelectorAll('[data-sec="' + e.target.dataset.selsec + '"] .tk:not(.done) .sel').forEach(function (c) { c.checked = e.target.checked; });
    refresh();
  });
  window.addEventListener("storage", function (e) { if (e.key === KEY) { skipped = {}; draw(); } });
  window.addEventListener("focus", function () { var d = get(KEY); if (d && (!data || d.at !== data.at)) { skipped = {}; draw(); } });

  function start() {
    drawSpells();
    loadAgents().then(draw).catch(function (e) { status("Could not load agents (" + e.message + "). Log in to Freshservice, then refresh.", true); draw(); });
  }
  start();
})();
