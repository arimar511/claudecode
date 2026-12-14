{
  "use strict";

  // ---------- Storage: one key per client ID ----------
  const NS = "clickwork.v1";
  const K = {
    client: id => `${NS}.client.${id}`,  // { profile, enabled, meetings, runs }
    custom: `${NS}.customIds`,           // clients added in Operator view
    ui: `${NS}.ui`
  };
  const read = (k, fb) => { try { const v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };
  const drop = k => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } };

  const RECIPES = window.RECIPES || [];
  const SAMPLES = window.CLIENTS || [];
  const recipe = id => RECIPES.find(r => r.id === id);
  const sample = id => SAMPLES.find(c => c.id === id);
  const DAY = 864e5;

  function localDate(ms) {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // Build a client's starting state from data.js (relative dates become real ones)
  function fromSample(s) {
    const now = Date.now();
    return {
      profile: { name: s.name, business: s.business, neighborhood: s.neighborhood, color: s.color },
      enabled: s.enabled.slice(),
      meetings: s.meetings.map(m => ({ date: localDate(now - m.daysAgo * DAY), struggle: m.struggle, hoursPerWeek: m.hoursPerWeek, recipeId: m.recipeId })),
      runs: s.seedRuns.map((r, i) => ({ recipeId: r.recipeId, at: now - r.daysAgo * DAY - (i + 1) * 3600e3, minutes: recipe(r.recipeId).minutes }))
    };
  }
  const ids = () => SAMPLES.map(c => c.id).concat(read(K.custom, []));
  function getState(id) {
    const saved = read(K.client(id), null);
    if (saved) return saved;
    const s = sample(id);
    return s ? fromSample(s) : null;
  }
  const saveState = (id, st) => write(K.client(id), st);

  // Sample text for a recipe, client specific if data.js has an override
  function demo(clientId, r) {
    const o = sample(clientId) && sample(clientId).overrides && sample(clientId).overrides[r.id];
    return { input: (o && o.demoInput) || r.demoInput, output: (o && o.demoOutput) || r.demoOutput };
  }

  // ---------- Metrics ----------
  const recent = st => st.runs.filter(r => Date.now() - r.at < 30 * DAY);
  const hoursSaved = st => recent(st).reduce((a, r) => a + r.minutes, 0) / 60;
  const weeklyBack = st => st.meetings.filter(m => m.recipeId && st.enabled.includes(m.recipeId)).reduce((a, m) => a + Number(m.hoursPerWeek || 0), 0);
  const fmt = n => (Math.round(n * 10) / 10).toString();

  // ---------- Helpers ----------
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ICONS = {
    megaphone: "M3 10v4h3l6 4V6L6 10H3zM16 9a3 3 0 0 1 0 6M19 6a7 7 0 0 1 0 12",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
    tag: "M3 12V4h8l10 10-8 8zM7.5 7.5h.01",
    receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
    check: "M4 12l5 5L20 6",
    bell: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
    box: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
    spark: "M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ICONS.spark}"/></svg>`;
  function ago(ms) {
    const d = Math.floor((Date.now() - ms) / DAY);
    return d <= 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`;
  }

  function ask(msg, okLabel) {
    return new Promise(resolve => {
      const box = $("ask"), ok = $("ask-ok"), no = $("ask-cancel");
      $("ask-msg").textContent = msg;
      ok.textContent = okLabel || "OK";
      box.hidden = false; ok.focus();
      const done = v => { box.hidden = true; ok.onclick = no.onclick = null; resolve(v); };
      ok.onclick = () => done(true);
      no.onclick = () => done(false);
    });
  }

  // ---------- UI state ----------
  const ui = read(K.ui, { view: "client", clientId: null });
  if (!ids().includes(ui.clientId)) ui.clientId = ids()[0];
  const saveUi = () => write(K.ui, ui);

  function showView(v) {
    ui.view = v; saveUi();
    for (const name of ["client", "operator"]) {
      $("view-" + name).hidden = name !== v;
      $("tab-" + name).setAttribute("aria-selected", String(name === v));
    }
    render();
  }
  function render() { renderSelect(); ui.view === "operator" ? renderOperator() : renderClient(); }

  function renderSelect() {
    $("client-select").innerHTML = ids().map(id => {
      const st = getState(id);
      return st ? `<option value="${esc(id)}">${esc(st.profile.name)}</option>` : "";
    }).join("");
    $("client-select").value = ui.clientId;
  }

  // ---------- Client dashboard ----------
  function renderClient() {
    const id = ui.clientId, st = getState(id), p = st.profile;
    document.documentElement.style.setProperty("--client", p.color);
    $("c-name").textContent = p.name;
    $("c-where").textContent = [p.business, p.neighborhood].filter(Boolean).join(" · ");
    $("c-hours").textContent = fmt(hoursSaved(st));
    $("c-runs").textContent = recent(st).length;
    $("c-active").textContent = st.enabled.length;
    $("c-week").textContent = fmt(weeklyBack(st));

    const on = RECIPES.filter(r => st.enabled.includes(r.id));
    $("actions").innerHTML = on.length ? on.map(r => `
      <button class="action" type="button" data-run="${r.id}" style="--c:${r.color}">
        <span class="icon">${icon(r.icon)}</span>
        <span class="name">${esc(r.name)}</span>
        <span class="blurb">${esc(r.blurb)}</span>
        <span class="go">Run <b>saves ~${r.minutes} min</b></span>
      </button>`).join("")
      : `<p class="empty">No automations yet. Your operator switches them on after your weekly meeting.</p>`;

    const runs = st.runs.slice().sort((a, b) => b.at - a.at).slice(0, 8);
    $("activity").innerHTML = runs.length ? runs.map(r => {
      const rc = recipe(r.recipeId) || { name: r.recipeId, color: "#888", icon: "spark" };
      return `<li style="--c:${rc.color}"><span class="icon sm">${icon(rc.icon)}</span>
        <span class="txt"><span class="what">${esc(rc.name)}</span><span class="when">${ago(r.at)} · ${r.minutes} min saved</span></span></li>`;
    }).join("") : `<li class="empty">Nothing run yet.</li>`;
  }

  let lastOutput = "";
  function run(recipeId) {
    const id = ui.clientId, st = getState(id), r = recipe(recipeId), d = demo(id, r);
    st.runs.push({ recipeId, at: Date.now(), minutes: r.minutes });
    saveState(id, st);
    renderClient();

    lastOutput = d.output;
    $("sheet").style.setProperty("--c", r.color);
    $("s-icon").innerHTML = icon(r.icon);
    $("s-title").textContent = r.name;
    $("s-saved").textContent = `Done. About ${r.minutes} minutes saved.`;
    $("s-output").textContent = d.output;
    $("s-input").value = d.input;
    $("s-status").textContent = "";
    $("sheet").hidden = false;
    $("sheet").querySelector(".sheet").scrollTop = 0;
    $("s-copy").focus({ preventScroll: true });
  }
  function closeSheet() { $("sheet").hidden = true; }
  function copyResult() {
    const ok = () => { $("s-status").textContent = "Copied"; };
    const fail = () => {
      const ta = document.createElement("textarea");
      ta.value = lastOutput; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let good = false; try { good = document.execCommand("copy"); } catch (e) { good = false; }
      ta.remove();
      $("s-status").textContent = good ? "Copied" : "Copy blocked. Select the text and copy it.";
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(lastOutput).then(ok, fail);
    else fail();
  }

  // ---------- Operator ----------
  function renderOperator() {
    const all = ids().map(id => ({ id, st: getState(id) })).filter(x => x.st);
    $("o-hours").textContent = fmt(all.reduce((a, x) => a + hoursSaved(x.st), 0));
    $("o-auto").textContent = all.reduce((a, x) => a + x.st.enabled.length, 0);
    $("o-open").textContent = all.reduce((a, x) => a + x.st.meetings.filter(m => !m.recipeId).length, 0);

    $("client-cards").innerHTML = all.map(({ id, st }) => {
      const open = st.meetings.filter(m => !m.recipeId).length;
      const last = st.meetings.map(m => m.date).sort().pop();
      return `<button type="button" class="ccard${id === ui.clientId ? " on" : ""}" data-pick="${esc(id)}" style="--c:${st.profile.color}">
        <span class="cname">${esc(st.profile.name)}</span>
        <span class="where">${esc(st.profile.neighborhood || "")}</span>
        <span class="nums"><b>${fmt(hoursSaved(st))}h</b> saved · <b>${st.enabled.length}</b> on${open ? ` · <b class="warn">${open}</b> open` : ""}</span>
        <span class="where">Last meeting: ${last ? esc(last) : "none yet"}</span>
      </button>`;
    }).join("");

    const id = ui.clientId, st = getState(id), p = st.profile;
    document.documentElement.style.setProperty("--client", p.color);
    $("d-name").textContent = p.name;
    $("d-where").textContent = [p.business, p.neighborhood].filter(Boolean).join(" · ");
    $("reset-client").hidden = !sample(id);
    $("delete-client").hidden = !!sample(id);

    if (!$("m-date").value) $("m-date").value = localDate(Date.now());
    $("m-recipe").innerHTML = `<option value="">Needs a custom build</option>` +
      RECIPES.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join("");

    const ms = st.meetings.map((m, i) => ({ m, i })).sort((a, b) => b.m.date.localeCompare(a.m.date));
    $("meetings").innerHTML = ms.length ? ms.map(({ m, i }) => {
      const r = recipe(m.recipeId);
      const status = r
        ? `<span class="pill" style="--c:${r.color}">${st.enabled.includes(r.id) ? "Fixed" : "Fix off"}: ${esc(r.name)}</span>`
        : `<span class="pill open">Needs custom build</span>`;
      return `<li><div class="lhead"><span class="date">${esc(m.date)}</span><span class="hrs">${fmt(m.hoursPerWeek)} h/wk</span>
        <button type="button" class="x sm" data-del-meet="${i}" aria-label="Remove entry">×</button></div>
        <p>${esc(m.struggle)}</p>${status}</li>`;
    }).join("") : `<li class="empty">No meetings logged yet.</li>`;

    $("library").innerHTML = RECIPES.map(r => {
      const on = st.enabled.includes(r.id);
      return `<label class="lib${on ? " on" : ""}" style="--c:${r.color}">
        <span class="icon sm">${icon(r.icon)}</span>
        <span class="lt"><b>${esc(r.name)}</b><small>${esc(r.blurb)} ~${r.minutes} min per run.</small></span>
        <input type="checkbox" class="switch" data-toggle="${r.id}" ${on ? "checked" : ""} aria-label="${esc(r.name)}">
      </label>`;
    }).join("");
  }

  function toggleRecipe(rid, on) {
    const st = getState(ui.clientId);
    st.enabled = on ? Array.from(new Set(st.enabled.concat(rid))) : st.enabled.filter(x => x !== rid);
    saveState(ui.clientId, st);
    renderOperator();
  }

  function logMeeting(e) {
    e.preventDefault();
    const st = getState(ui.clientId);
    const rid = $("m-recipe").value;
    st.meetings.push({
      date: $("m-date").value,
      struggle: $("m-struggle").value.trim(),
      hoursPerWeek: Number($("m-hours").value) || 0,
      recipeId: rid
    });
    if (rid && !st.enabled.includes(rid)) st.enabled.push(rid);  // logging a fix switches it on
    saveState(ui.clientId, st);
    $("m-struggle").value = "";
    renderOperator();
  }

  function addClient(e) {
    e.preventDefault();
    const name = $("add-name").value.trim();
    if (!name) return;
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "client";
    let id = base, n = 2;
    while (ids().includes(id)) id = `${base}-${n++}`;
    const palette = ["#ff6b5b", "#ffc145", "#3ddc97", "#4cc9f0", "#b388ff", "#ff5fa2", "#ff9f43", "#2ee6d6"];
    saveState(id, {
      profile: { name, business: $("add-business").value.trim(), neighborhood: $("add-hood").value.trim(), color: palette[ids().length % palette.length] },
      enabled: [], meetings: [], runs: []
    });
    write(K.custom, read(K.custom, []).concat(id));
    ui.clientId = id; saveUi();
    $("add-form").reset();
    $("add-form").closest("details").open = false;
    render();
  }

  // ---------- Events ----------
  document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
  $("client-select").addEventListener("change", e => { ui.clientId = e.target.value; saveUi(); render(); });
  $("actions").addEventListener("click", e => { const b = e.target.closest("[data-run]"); if (b) run(b.dataset.run); });
  $("s-close").addEventListener("click", closeSheet);
  $("s-done").addEventListener("click", closeSheet);
  $("sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeSheet(); } });
  $("s-copy").addEventListener("click", copyResult);

  $("client-cards").addEventListener("click", e => { const b = e.target.closest("[data-pick]"); if (b) { ui.clientId = b.dataset.pick; saveUi(); render(); } });
  $("library").addEventListener("change", e => { const t = e.target.closest("[data-toggle]"); if (t) toggleRecipe(t.dataset.toggle, t.checked); });
  $("meet-form").addEventListener("submit", logMeeting);
  $("meetings").addEventListener("click", e => {
    const b = e.target.closest("[data-del-meet]");
    if (!b) return;
    ask("Remove this meeting entry?", "Remove").then(yes => {
      if (!yes) return;
      const st = getState(ui.clientId);
      st.meetings.splice(Number(b.dataset.delMeet), 1);
      saveState(ui.clientId, st); renderOperator();
    });
  });
  $("add-form").addEventListener("submit", addClient);
  $("open-dash").addEventListener("click", () => showView("client"));
  $("reset-client").addEventListener("click", () => {
    const name = getState(ui.clientId).profile.name;
    ask(`Reset ${name} to the sample data? Their runs, meetings and switches go back to the defaults.`, "Reset").then(yes => {
      if (yes) { drop(K.client(ui.clientId)); render(); }
    });
  });
  $("delete-client").addEventListener("click", () => {
    const name = getState(ui.clientId).profile.name;
    ask(`Delete ${name} and everything logged for them?`, "Delete").then(yes => {
      if (!yes) return;
      drop(K.client(ui.clientId));
      write(K.custom, read(K.custom, []).filter(x => x !== ui.clientId));
      ui.clientId = ids()[0]; saveUi(); render();
    });
  });

  showView(ui.view === "operator" ? "operator" : "client");
}
