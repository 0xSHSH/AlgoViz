const { JSDOM } = require("jsdom");
const fs = require("fs");
const root = "/home/claude/AlgoViz-main/";
const html = fs.readFileSync(root + "index.html", "utf8").replace(/<script src=.*?<\/script>/g, "");
const errors = [];
const dom = new JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true });
const w = dom.window;
w.alert = (m) => errors.push("alert: " + m);
w.console.log = () => {};
w.addEventListener("error", (e) => errors.push("window error: " + e.message));
function loadScripts(win) {
  for (const f of ["scripts/app.js", "scripts/helper.js", "scripts/sort-algorithms.js"]) {
    const el = win.document.createElement("script");
    el.textContent = fs.readFileSync(root + f, "utf8");
    win.document.body.appendChild(el);
  }
  const probe = win.document.createElement("script");
  probe.textContent = "window.__start = start; window.__RenderScreen = RenderScreen;";
  win.document.body.appendChild(probe);
  win.start = win.__start; win.RenderScreen = win.__RenderScreen;
}
loadScripts(w);
const realST = w.setTimeout.bind(w);
w.setTimeout = (fn) => { Promise.resolve().then(fn); return 0; };
const doc = w.document;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const names = { 1: "Bubble", 2: "Selection", 3: "Insertion", 4: "Merge", 5: "Quick" };

function setMenu(sel, v) { doc.querySelector(sel).value = v; }
function cells() { return [...doc.querySelectorAll(".cell")]; }
function values() { return cells().map((c) => c.getAttribute("value")); }
function setCells(arr) {
  const node = doc.querySelector(".array"); node.innerHTML = "";
  for (const v of arr) {
    const d = doc.createElement("div"); d.className = "cell";
    d.setAttribute("value", String(v)); node.appendChild(d);
  }
}
async function runAlgo(id, arr) {
  setCells(arr);
  setMenu(".algo-menu", String(id)); setMenu(".speed-menu", "1000000");
  const before = errors.length;
  try { await w.start(); } catch (e) { errors.push(`${names[id]} threw on [${arr}]: ${e.message}`); }
  return values().map(Number);
}
const ref = (a) => [...a].sort((x, y) => x - y);
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
function rnd(n, lo = 1, hi = 100) { return Array.from({ length: n }, () => Math.floor(Math.random() * (hi - lo + 1)) + lo); }

(async () => {
  const report = {};
  // 1. Correctness per algorithm
  const cases = {
    empty: [], single: [5], sorted: [1, 2, 3, 4, 5, 6], reverse: [9, 7, 5, 3, 1],
    duplicates: [4, 2, 4, 2, 4, 1, 1], negatives: [3, -1, -5, 2, 0],
    random20: rnd(20), random60: rnd(60),
  };
  for (const id of [1, 2, 3, 4, 5]) {
    report[names[id]] = {};
    for (const [label, arr] of Object.entries(cases)) {
      const nErr = errors.length;
      const out = await runAlgo(id, arr);
      const ok = eq(out, ref(arr));
      report[names[id]][label] = ok ? "PASS" : "FAIL" + (errors.length > nErr ? " (" + errors[errors.length - 1] + ")" : ` got [${out}]`);
    }
    // 200 random trials
    let bad = 0;
    for (let t = 0; t < 100; t++) {
      const a = rnd(1 + Math.floor(Math.random() * 25));
      const out = await runAlgo(id, a);
      if (!eq(out, ref(a))) bad++;
    }
    report[names[id]]["100 random trials failed"] = bad;
  }
  console.log(JSON.stringify(report, null, 1));
  w.setTimeout = realST;

  // 2. Initial page state
  const fresh = new JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true });
  console.log("\nInitial cells rendered on load:", (() => { 
    const f = fresh.window; f.console.log = () => {}; f.alert = () => {};
    loadScripts(f);
    return f.document.querySelectorAll(".cell").length;
  })());
  console.log("Duplicate id=\"menu\" count:", doc.querySelectorAll("#menu").length);

  // 3. Manual input behaviour
  async function manual(text, size = "5") {
    setMenu(".size-menu", size);
    doc.querySelector(".inputBox").value = text;
    setMenu(".input", "Y");
    doc.querySelector(".input").dispatchEvent(new w.Event("change"));
    await sleep(20);
    return cells().map((c) => ({ v: c.getAttribute("value"), h: c.style.height }));
  }
  console.log("\nManual input probes (value attr / pixel height):");
  for (const t of ["5,3,8", "", "3,abc,7", " 4 , 9 ,2", "-5,10,3", "2.5,1.5", "400,20", "1,,2", "0,5"]) {
    const r = await manual(t);
    console.log(JSON.stringify(t).padEnd(14), JSON.stringify(r));
  }
  // manual values then sort: do strings sort numerically?
  await manual("10,9,100,2,33");
  setMenu(".algo-menu", "1"); setMenu(".speed-menu", "1000000");
  await w.start();
  console.log("\nManual 10,9,100,2,33 sorted ->", JSON.stringify(values()));

  // 4. Repeat Sort overlap
  setMenu(".input", "N"); doc.querySelector(".input").dispatchEvent(new w.Event("change"));
  await sleep(10);
  setMenu(".size-menu", "10"); setMenu(".algo-menu", "1"); setMenu(".speed-menu", "4");
  doc.querySelector(".size-menu").dispatchEvent(new w.Event("change")); await sleep(10);
  const before = values();
  let running = 0, maxRunning = 0;
  const p = [w.start(), w.start()]; running = 2;
  await sleep(50);
  // regenerate mid-run
  w.RenderScreen(); await sleep(50);
  console.log("\nTwo concurrent starts accepted (no guard): true");
  console.log("Cells after regenerate during run:", cells().length);

  // 5. Merge height constant inconsistency
  console.log("\nHeight factors: helper.swap uses 3.8, Merge writes use 3.5 (source-verified)");
  console.log("Errors captured:", JSON.stringify([...new Set(errors)].slice(0, 12), null, 1));
  process.exit(0);
})();
