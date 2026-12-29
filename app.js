// Wording comes from content.json, song numbers from library.json.
// Part colors are SongForm's own, from lib/kinds.ts.
const COLORS = {intro:"#8b93a3",verse:"#7ba2e0",prechorus:"#69b7c7",chorus:"#a9c46c",refrain:"#74c090",bridge:"#a48fd9",solo:"#db8fb4",interlude:"#5fb5a9",outro:"#dd8b7e",rest:"#5f6878",other:"#ab9dc0"};
const IDS = ["mapping","player","library","does","engines","limits"];

// el("p.muted", {title: "x"}, child, "text")
function el(tag, attrs, ...kids) {
  const [name, ...classes] = tag.split(".");
  const node = document.createElement(name);
  if (classes.length) node.className = classes.join(" ");
  for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
  node.append(...kids.flat());
  return node;
}

function section(id, s, ...body) {
  return el("section.card", { id, "aria-labelledby": id + "-h" },
    el("div.sec-head", null,
      el("div", null, el("h2", { id: id + "-h" }, s.title), el("p", null, s.line))),
    ...body);
}

function table(columns, rows) {
  return el("table", null,
    el("thead", null, el("tr", null, columns.map(c => el("th", { scope: "col" }, c)))),
    el("tbody", null, rows.map(cells => el("tr", null, cells.map((c, i) =>
      el("td" + (c.cls ? "." + c.cls : ""), { "data-label": columns[i] }, el("div", null, c.node ?? c))
    )))));
}

// Totals and table for one user.
function libraryOf(c, user) {
  const songs = user.songs;
  const sum = f => songs.reduce((n, s) => n + f(s), 0);
  const totals = [songs.length, sum(s => s.parts.length), sum(s => s.barsWithChords), sum(s => s.takes)];

  const rows = songs.map(s => [
    { node: el("span", null, s.title, el("small", null, s.artist)) },
    s.key ?? "Not Set",
    { node: s.tempo == null ? "Not Set" : s.tempo + " BPM", cls: "nowrap" },
    { node: el("span.parts", null,
        el("span.blocks", null, s.parts.map(p => {
          const b = el("span.blk", { role: "img", "aria-label": p.name, title: p.name });
          b.style.background = COLORS[p.type] || COLORS.other;
          return b;
        })),
        el("span.muted", null, String(s.parts.length))) },
    String(s.barsWithChords),
    String(s.takes),
  ]);

  return [
    el("div.totals", null, totals.map((n, i) => el("div.total", null, el("b", null, String(n)), el("span", null, c.library.totals[i])))),
    table(c.library.columns, rows),
  ];
}

function render(c, lib) {
  const picker = el("select", { id: "user" }, lib.users.map((u, i) => el("option", { value: i }, `${u.name} · ${u.type}`)));
  const shelf = el("div", null, libraryOf(c, lib.users[0]));
  picker.addEventListener("change", () => shelf.replaceChildren(...libraryOf(c, lib.users[picker.value])));

  const e = c.engines;
  const m = c.mapping;
  document.getElementById("page").append(
    el("header", null,
      el("h1", null, c.title),
      el("p.muted", null, c.lead)),
    section("mapping", m,
      el("h3", null, m.methodTitle),
      el("p.explain", null, m.method),
      el("h3", null, m.toolsTitle),
      table(m.columns, m.tools.map(([name, url, offers, how]) => [
        { node: el("a", { href: url, target: "_blank", rel: "noreferrer" }, name) }, offers, how])),
      el("p.after", null, m.checked),
      el("h3.needs-title", null, m.needsTitle),
      el("p.after", null, m.needsNote),
      el("ul.limits", null, m.needs.map(([k, v]) => el("li", null, el("strong", null, k), el("p", null, v)))),
      el("p.ahead", null, el("strong", null, m.aheadLabel + ": "), m.ahead)),
    section("player", c.player,
      el("div.player", null,
        el("div", null, c.player.profile.map(p => el("p", null, p))),
        el("dl", null, c.player.facts.map(([k, v]) => el("div", null, el("dt", null, k), el("dd", null, v)))))),
    section("library", c.library,
      el("div.user-pick", null, el("label", { for: "user" }, c.library.select), picker),
      shelf,
      el("p.after", null, `${c.library.snapshot} ${lib.snapshot}.`)),
    section("does", c.does,
      el("p.rule", null, c.does.rule),
      el("p.explain", null, c.does.explain),
      table(c.does.columns, c.does.rows)),
    section("engines", e,
      el("h3.steps-title", null, e.stepsTitle),
      el("ol.steps", null, e.steps.map(([name, who, what], i) => el("li", null,
        el("span.who" + (who === "SongForm" ? ".app" : ""), null, who),
        el("h4", null, `${i + 1}. ${name}`),
        el("p", null, what)))),
      el("h3", null, e.cardsTitle),
      el("div.engines", null, e.cards.map(([name, text, runs]) => el("div.engine", null,
        el("h3", null, name), el("p", null, text), el("small", null, `${e.runsOn}: ${runs}`))))),
    section("limits", c.limits,
      el("ul.limits", null, c.limits.items.map(([k, v]) => el("li", null, el("strong", null, k), el("p", null, v))))),
    el("footer", null, c.footer.map(f => el("p", null, f))));

  sideNav(c.nav);
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}

// The sidebar links, one per section, with the section on screen highlighted.
const ICONS = {
  mapping: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  player: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  library: '<path d="M4 4v16M9 4v16M14 5l5 15"/>',
  does: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  engines: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><path d="M10 6.5h5a2 2 0 0 1 2 2V14"/>',
  limits: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
};

function sideNav(labels) {
  const main = document.getElementById("main");
  const links = IDS.map((id, i) => {
    const a = el("a", { href: "#" + id });
    a.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id]}</svg>`;
    a.append(labels[i]);
    return a;
  });
  const nav = el("nav", { "aria-label": "Main" }, links);
  document.getElementById("side").append(nav);
  let current = -1;
  const mark = () => {
    const line = main.getBoundingClientRect().top + 160;
    let at = 0;
    IDS.forEach((id, i) => { if (document.getElementById(id).getBoundingClientRect().top <= line) at = i; });
    if (main.scrollTop + main.clientHeight >= main.scrollHeight - 4) at = IDS.length - 1;
    if (at === current) return;
    current = at;
    links.forEach((a, i) => (i === at ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
    // In the narrow top bar the row scrolls sideways; keep the current link in view.
    nav.scrollTo({ left: links[at].offsetLeft - nav.offsetLeft - 16 });
  };
  main.addEventListener("scroll", mark, { passive: true });
  addEventListener("resize", mark);
  mark();
}

const load = f => fetch(f, { cache: "no-store" }).then(r => r.json());
Promise.all([load("content.json"), load("library.json")])
  .then(([c, lib]) => render(c, lib))
  .catch(() => { document.getElementById("page").textContent = "The page could not load its data. Open it through the local server, not as a file."; });
