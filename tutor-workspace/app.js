(function () {
  "use strict";

  // ---------- Storage (everything keyed by client ID) ----------
  var NS = "aiTutorDemo.v1";
  var KEY = {
    customIds: NS + ".customClientIds",                       // ids of clients added in Tutor view
    content: function (id) { return NS + ".client." + id + ".content"; },
    progress: function (id) { return NS + ".client." + id + ".progress"; },
    ui: NS + ".ui"                                            // selected client + tab
  };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  }
  function remove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* storage unavailable */ }
  }

  // In-page yes/no dialog (the browser's built-in one is blocked in some sandboxes).
  function ask(message, okLabel) {
    return new Promise(function (resolve) {
      var dlg = document.getElementById("ask");
      var ok = document.getElementById("ask-ok"), cancel = document.getElementById("ask-cancel");
      document.getElementById("ask-msg").textContent = message;
      ok.textContent = okLabel || "OK";
      dlg.hidden = false; ok.focus();
      function done(v) {
        dlg.hidden = true;
        ok.removeEventListener("click", yes); cancel.removeEventListener("click", no);
        resolve(v);
      }
      function yes() { done(true); }
      function no() { done(false); }
      ok.addEventListener("click", yes); cancel.addEventListener("click", no);
    });
  }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  var SAMPLES = window.SAMPLE_CLIENTS || [];
  function sampleById(id) {
    for (var i = 0; i < SAMPLES.length; i++) if (SAMPLES[i].id === id) return SAMPLES[i];
    return null;
  }

  function clientIds() {
    return SAMPLES.map(function (c) { return c.id; }).concat(read(KEY.customIds, []));
  }
  function getClient(id) {
    var saved = read(KEY.content(id), null);
    if (saved) return saved;
    var s = sampleById(id);
    return s ? clone(s) : null;
  }
  function saveClient(client) { write(KEY.content(client.id), client); }
  function getProgress(id) { return read(KEY.progress(id), { tasks: {} }); }
  function saveProgress(id, p) { write(KEY.progress(id), p); }

  function blankClient(id, name, business) {
    return {
      id: id, name: name, business: business,
      lesson: { title: "New lesson", goal: "", steps: [] },
      example: { before: "", after: "" },
      prompt: "",
      tasks: [
        { id: "t1", title: "Practice task 1", instructions: "", input: "", checklist: [] },
        { id: "t2", title: "Practice task 2", instructions: "", input: "", checklist: [] }
      ]
    };
  }
  function slugify(s) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "client";
  }
  function uniqueId(name) {
    var base = slugify(name), id = base, n = 2, ids = clientIds();
    while (ids.indexOf(id) !== -1) id = base + "-" + n++;
    return id;
  }

  // ---------- DOM helpers ----------
  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "class") node.className = attrs[k];
      else if (k.indexOf("on") === 0) node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] === true) node.setAttribute(k, "");
      else if (attrs[k] !== false && attrs[k] != null) node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }
  function lines(text) {
    return text.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
  }

  // ---------- UI state ----------
  var ui = read(KEY.ui, { clientId: null, view: "workspace" });
  if (clientIds().indexOf(ui.clientId) === -1) ui.clientId = clientIds()[0];
  var dirty = false;

  function saveUi() { write(KEY.ui, ui); }

  function renderClientSelect() {
    var sel = $("client-select");
    sel.innerHTML = "";
    clientIds().forEach(function (id) {
      var c = getClient(id);
      if (c) sel.appendChild(el("option", { value: id, text: c.name }));
    });
    sel.value = ui.clientId;

    var tpl = $("add-template");
    tpl.innerHTML = "";
    tpl.appendChild(el("option", { value: "", text: "Blank lesson" }));
    clientIds().forEach(function (id) {
      var c = getClient(id);
      if (c) tpl.appendChild(el("option", { value: id, text: "Copy of " + c.name + "'s lesson" }));
    });
  }

  function showView(view) {
    ui.view = view; saveUi();
    ["workspace", "tutor"].forEach(function (v) {
      $("view-" + v).hidden = v !== view;
      $("tab-" + v).setAttribute("aria-selected", String(v === view));
    });
    render();
  }

  // ---------- Client workspace ----------
  function renderWorkspace() {
    var c = getClient(ui.clientId);
    var p = getProgress(c.id);

    $("ws-name").textContent = c.name;
    $("ws-business").textContent = c.business || "";
    $("ws-lesson-title").textContent = c.lesson.title;
    $("ws-lesson-goal").textContent = c.lesson.goal;
    var steps = $("ws-lesson-steps");
    steps.innerHTML = "";
    c.lesson.steps.forEach(function (s) { steps.appendChild(el("li", { text: s })); });
    $("ws-before").textContent = c.example.before;
    $("ws-after").textContent = c.example.after;
    $("ws-prompt").textContent = c.prompt;
    $("copy-status").textContent = "";

    var done = c.tasks.filter(function (t) { return p.tasks[t.id] && p.tasks[t.id].done; }).length;
    $("ws-progress-fill").style.width = (c.tasks.length ? (done / c.tasks.length) * 100 : 0) + "%";
    $("ws-progress-text").textContent = done + " of " + c.tasks.length + " practice tasks complete";

    var wrap = $("ws-tasks");
    wrap.innerHTML = "";
    c.tasks.forEach(function (t, i) { wrap.appendChild(renderTask(c, p, t, i)); });
  }

  function renderTask(c, p, t, i) {
    var state = p.tasks[t.id] || { checks: [], done: false };
    var allChecked = t.checklist.length > 0 && t.checklist.every(function (_, j) { return state.checks[j]; });

    function update(mutator) {
      var prog = getProgress(c.id);
      var s = prog.tasks[t.id] || { checks: [], done: false };
      mutator(s);
      prog.tasks[t.id] = s;
      saveProgress(c.id, prog);
      renderWorkspace();
    }

    var list = el("ul", { class: "checklist" });
    t.checklist.forEach(function (item, j) {
      var id = "chk-" + t.id + "-" + j;
      list.appendChild(el("li", null, [
        el("input", {
          type: "checkbox", id: id, checked: !!state.checks[j], disabled: state.done,
          onchange: function (e) {
            var on = e.target.checked;
            update(function (s) { s.checks[j] = on; });
          }
        }),
        el("label", { for: id, text: item })
      ]));
    });

    var doneBtn = state.done
      ? el("button", { class: "btn", type: "button", text: "Reopen task",
          onclick: function () { update(function (s) { s.done = false; }); } })
      : el("button", { class: "btn primary", type: "button", text: "Mark task complete",
          disabled: !allChecked,
          onclick: function () { update(function (s) { s.done = true; }); } });

    return el("article", { class: "card task" + (state.done ? " is-done" : ""), "data-task": t.id }, [
      el("div", { class: "row-between" }, [
        el("p", { class: "eyebrow", text: "Practice task " + (i + 1) }),
        state.done ? el("span", { class: "tag done", text: "Complete" }) : null
      ]),
      el("h2", { text: t.title }),
      t.instructions ? el("p", { text: t.instructions }) : null,
      t.input ? el("h3", { text: "Your input" }) : null,
      t.input ? el("pre", { class: "textblock", text: t.input }) : null,
      el("h3", { text: "Review the AI's output" }),
      list,
      el("div", { class: "actions" }, [
        doneBtn,
        !state.done && !allChecked ? el("span", { class: "small muted", text: "Check every item to finish." }) : null
      ])
    ]);
  }

  function copyPrompt() {
    var text = getClient(ui.clientId).prompt;
    var status = $("copy-status");
    function ok() { status.textContent = "Copied. Paste it into your AI tool."; $("copy-btn").textContent = "Copied!";
      setTimeout(function () { $("copy-btn").textContent = "Copy prompt"; }, 1500); }
    function fallback() {
      var ta = el("textarea", { readonly: true });
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var success = false;
      try { success = document.execCommand("copy"); } catch (e) { success = false; }
      document.body.removeChild(ta);
      if (success) ok(); else status.textContent = "Copy failed. Select the prompt text and copy it manually.";
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(ok, fallback);
    } else {
      fallback();
    }
  }

  // ---------- Tutor view ----------
  function renderTutor() {
    var c = getClient(ui.clientId);
    var isSample = !!sampleById(c.id);
    $("ed-client-name").textContent = c.name;
    $("ed-name").value = c.name;
    $("ed-business").value = c.business || "";
    $("ed-lesson-title").value = c.lesson.title;
    $("ed-lesson-goal").value = c.lesson.goal;
    $("ed-lesson-steps").value = c.lesson.steps.join("\n");
    $("ed-before").value = c.example.before;
    $("ed-after").value = c.example.after;
    $("ed-prompt").value = c.prompt;

    var wrap = $("ed-tasks");
    wrap.innerHTML = "";
    c.tasks.forEach(function (t, i) {
      var n = i + 1;
      wrap.appendChild(el("fieldset", { "data-task": t.id }, [
        el("legend", { text: "Practice task " + n }),
        el("label", null, [document.createTextNode("Title "),
          el("input", { name: "title", value: t.title, required: true })]),
        el("label", null, [document.createTextNode("Instructions "),
          textarea("instructions", t.instructions, 3)]),
        el("label", null, [document.createTextNode("Input for the client "),
          textarea("input", t.input, 5, "mono")]),
        el("label", null, [document.createTextNode("Review checklist "),
          el("span", { class: "hint", text: "one per line" }),
          textarea("checklist", t.checklist.join("\n"), 5)])
      ]));
    });

    $("reset-content-btn").hidden = !isSample;
    $("delete-client-btn").hidden = isSample;
    $("save-status").textContent = read(KEY.content(c.id), null) ? "Has saved edits" : "Using sample content";
    dirty = false;
  }
  function textarea(name, value, rows, cls) {
    var ta = el("textarea", { name: name, rows: rows, class: cls || null });
    ta.value = value || "";
    return ta;
  }

  function onSave(e) {
    e.preventDefault();
    var old = getClient(ui.clientId);
    var updated = {
      id: old.id,
      name: $("ed-name").value.trim() || old.name,
      business: $("ed-business").value.trim(),
      lesson: {
        title: $("ed-lesson-title").value.trim(),
        goal: $("ed-lesson-goal").value.trim(),
        steps: lines($("ed-lesson-steps").value)
      },
      example: { before: $("ed-before").value, after: $("ed-after").value },
      prompt: $("ed-prompt").value,
      tasks: old.tasks.map(function (t) {
        var fs = document.querySelector('#ed-tasks fieldset[data-task="' + t.id + '"]');
        return {
          id: t.id,
          title: fs.querySelector('[name="title"]').value.trim(),
          instructions: fs.querySelector('[name="instructions"]').value.trim(),
          input: fs.querySelector('[name="input"]').value,
          checklist: lines(fs.querySelector('[name="checklist"]').value)
        };
      })
    };

    // If a checklist changed, its saved checks no longer line up. Reset that task only.
    var prog = getProgress(old.id), touched = false;
    updated.tasks.forEach(function (t, i) {
      if (JSON.stringify(t.checklist) !== JSON.stringify(old.tasks[i].checklist) && prog.tasks[t.id]) {
        delete prog.tasks[t.id]; touched = true;
      }
    });
    if (touched) saveProgress(old.id, prog);

    saveClient(updated);
    renderClientSelect();
    renderTutor();
    $("save-status").textContent = "Saved " + new Date().toLocaleTimeString();
  }

  function onAdd(e) {
    e.preventDefault();
    var name = $("add-name").value.trim();
    if (!name) return;
    var business = $("add-business").value.trim();
    var id = uniqueId(name);
    var tplId = $("add-template").value;
    var client;
    if (tplId) {
      client = clone(getClient(tplId));
      client.id = id; client.name = name; client.business = business;
    } else {
      client = blankClient(id, name, business);
    }
    saveClient(client);
    write(KEY.customIds, read(KEY.customIds, []).concat(id));
    ui.clientId = id; saveUi();
    $("add-form").reset();
    renderClientSelect();
    renderTutor();
    $("save-status").textContent = "Client added. Edit the lesson below, then save.";
  }

  function onResetProgress() {
    var c = getClient(ui.clientId);
    ask("Clear all practice progress for " + c.name + "?", "Clear progress").then(function (yes) {
      if (!yes) return;
      remove(KEY.progress(c.id));
      $("save-status").textContent = "Progress cleared";
    });
  }
  function onResetContent() {
    var c = getClient(ui.clientId);
    ask("Discard your edits to " + c.name + " and restore the sample content? Progress is also cleared.", "Restore sample").then(function (yes) {
      if (!yes) return;
      remove(KEY.content(c.id));
      remove(KEY.progress(c.id));
      renderClientSelect(); renderTutor();
      $("save-status").textContent = "Restored sample content";
    });
  }
  function onDelete() {
    var c = getClient(ui.clientId);
    ask("Delete " + c.name + " and all their progress?", "Delete").then(function (yes) {
      if (!yes) return;
      remove(KEY.content(c.id));
      remove(KEY.progress(c.id));
      write(KEY.customIds, read(KEY.customIds, []).filter(function (x) { return x !== c.id; }));
      ui.clientId = clientIds()[0]; saveUi();
      renderClientSelect(); renderTutor();
    });
  }

  // ---------- Wiring ----------
  function render() {
    if (ui.view === "tutor") renderTutor(); else renderWorkspace();
  }

  document.querySelectorAll(".tab").forEach(function (b) {
    b.addEventListener("click", function () {
      var view = b.getAttribute("data-view");
      if (ui.view === "tutor" && view !== "tutor" && dirty) {
        ask("You have unsaved edits. Leave without saving?", "Leave").then(function (yes) { if (yes) showView(view); });
        return;
      }
      showView(view);
    });
  });
  $("client-select").addEventListener("change", function (e) {
    var next = e.target.value;
    function go() { ui.clientId = next; saveUi(); render(); }
    if (ui.view === "tutor" && dirty) {
      e.target.value = ui.clientId;
      ask("You have unsaved edits. Switch client without saving?", "Switch").then(function (yes) {
        if (yes) { $("client-select").value = next; go(); }
      });
      return;
    }
    go();
  });
  $("copy-btn").addEventListener("click", copyPrompt);
  $("edit-form").addEventListener("submit", onSave);
  $("edit-form").addEventListener("input", function () { dirty = true; $("save-status").textContent = "Unsaved changes"; });
  $("add-form").addEventListener("submit", onAdd);
  $("reset-progress-btn").addEventListener("click", onResetProgress);
  $("reset-content-btn").addEventListener("click", onResetContent);
  $("delete-client-btn").addEventListener("click", onDelete);

  renderClientSelect();
  showView(ui.view === "tutor" ? "tutor" : "workspace");
})();
