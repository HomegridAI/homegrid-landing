// Gives every command a Copy button, then reads posts.json every few seconds and shows it. Post text is only ever set as text.
"use strict";
const box = document.getElementById("posts"), now = document.getElementById("now");
let shown = "";
const title = document.title;
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
function copyRow(text) {
  const row = el("div", "", "row"), pre = el("pre", text), b = el("button", "Copy"); pre.tabIndex = 0; b.type = "button";
  b.onclick = async () => {
    try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; }
    catch { getSelection().selectAllChildren(pre); b.textContent = "Press \u2318C"; }
    setTimeout(() => { b.textContent = "Copy"; }, 2000);
  };
  row.append(pre, b); return row;
}
function draw(posts) {
  box.replaceChildren(...posts.map((p, i) => {
    const a = el("article", "", i ? "post old" : "post");
    a.append(el("time", new Date(p.at).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })), el("h2", p.title));
    if (p.say) a.append(el("p", p.say));
    for (const c of p.copy || []) a.append(copyRow(c));
    for (const f of p.files || []) if (/^[\w.-]+$/.test(f.name)) {
      const x = el("a", f.image ? "" : "Download " + f.name, f.image ? "pic" : "get"); x.href = "live/files/" + f.name + "?" + f.v;
      if (f.image) { const i = el("img"); i.src = x.href; i.alt = p.title; i.loading = "lazy"; x.target = "_blank"; x.append(i); } else x.download = f.name;
      a.append(x);
    }
    for (const l of p.links || []) if (/^https:\/\//.test(l)) { const x = el("a", l.slice(8), "get"); x.href = l; x.rel = "noreferrer noopener"; x.target = "_blank"; a.append(x); }
    return a;
  }));
}
async function load() {
  try {
    const r = await fetch("live/posts.json", { cache: "no-store" }); if (!r.ok) throw new Error(r.status);
    const text = await r.text();
    if (text !== shown) { const posts = JSON.parse(text).posts; if (shown && document.hidden) document.title = "New: " + (posts[0] ? posts[0].title : title); draw(posts); shown = text; }
    now.textContent = JSON.parse(text).posts.length ? "Live. Newest first." : "";
  } catch { now.textContent = "No connection right now. Trying again."; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { document.title = title; load(); } });
for (const pre of document.querySelectorAll("#steps pre")) pre.replaceWith(copyRow(pre.textContent));
load(); setInterval(() => { if (!document.hidden || Math.random() < 0.2) load(); }, 4000);
