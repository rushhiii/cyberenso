const STORAGE_KEY = "cyberenso-history";
const DEFAULT_CONTENT = "A quiet mind makes room.";
const DEFAULT_COLORS = { ink: "#000000", paper: "#e8e3df" };
function getThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    ink: styles.getPropertyValue("--enso-ink").trim() || DEFAULT_COLORS.ink,
    paper: styles.getPropertyValue("--enso-paper").trim() || DEFAULT_COLORS.paper,
  };
}

const BLAKE2B_IV = [
  0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
  0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n,
];
const BLAKE2B_SIGMA = [
  [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],
  [14,10,4,8,9,15,13,6,1,12,0,2,11,7,5,3],
  [11,8,12,0,5,2,15,13,10,14,3,6,7,1,9,4],
  [7,9,3,1,13,12,11,14,2,6,5,10,4,0,15,8],
  [9,0,5,7,2,4,10,15,14,1,11,12,6,8,3,13],
  [2,12,6,10,0,11,8,3,4,13,7,5,15,14,1,9],
  [12,5,1,15,14,13,4,10,0,7,6,3,9,2,8,11],
  [13,11,7,14,12,1,3,9,5,0,15,4,8,6,2,10],
  [6,15,14,9,11,3,0,8,12,2,13,7,1,4,10,5],
  [10,2,8,4,7,6,1,5,15,11,9,14,3,12,13,0],
];
const MASK_64 = 0xffffffffffffffffn;
function rotateRight(value, amount) { return ((value >> BigInt(amount)) | (value << BigInt(64 - amount))) & MASK_64; }
function blake2b(input, outputLength = 32) {
  const state = BLAKE2B_IV.slice();
  state[0] ^= 0x01010000n ^ BigInt(outputLength);
  const blocks = Math.max(1, Math.ceil(input.length / 128));
  let offset = 0;
  for (let block = 0; block < blocks; block++) {
    const length = Math.min(128, input.length - offset);
    const words = Array(16).fill(0n);
    for (let i = 0; i < length; i++) words[i >> 3] |= BigInt(input[offset + i]) << BigInt((i & 7) * 8);
    offset += length;
    const working = state.concat(BLAKE2B_IV);
    working[12] ^= BigInt(offset);
    if (block === blocks - 1) working[14] ^= MASK_64;
    const mix = (a, b, c, d, x, y) => {
      working[a] = (working[a] + working[b] + x) & MASK_64;
      working[d] = rotateRight(working[d] ^ working[a], 32);
      working[c] = (working[c] + working[d]) & MASK_64;
      working[b] = rotateRight(working[b] ^ working[c], 24);
      working[a] = (working[a] + working[b] + y) & MASK_64;
      working[d] = rotateRight(working[d] ^ working[a], 16);
      working[c] = (working[c] + working[d]) & MASK_64;
      working[b] = rotateRight(working[b] ^ working[c], 63);
    };
    for (let round = 0; round < 12; round++) {
      const sigma = BLAKE2B_SIGMA[round % 10];
      mix(0, 4, 8, 12, words[sigma[0]], words[sigma[1]]);
      mix(1, 5, 9, 13, words[sigma[2]], words[sigma[3]]);
      mix(2, 6, 10, 14, words[sigma[4]], words[sigma[5]]);
      mix(3, 7, 11, 15, words[sigma[6]], words[sigma[7]]);
      mix(0, 5, 10, 15, words[sigma[8]], words[sigma[9]]);
      mix(1, 6, 11, 12, words[sigma[10]], words[sigma[11]]);
      mix(2, 7, 8, 13, words[sigma[12]], words[sigma[13]]);
      mix(3, 4, 9, 14, words[sigma[14]], words[sigma[15]]);
    }
    for (let i = 0; i < 8; i++) state[i] = (state[i] ^ working[i] ^ working[i + 8]) & MASK_64;
  }
  const output = new Uint8Array(outputLength);
  for (let i = 0; i < outputLength; i++) output[i] = Number((state[i >> 3] >> BigInt((i & 7) * 8)) & 0xffn);
  return output;
}
function hashText(text, fixedSkipZeros) {
  const digest = blake2b(new TextEncoder().encode(text), 32);
  const digits = Array.from(digest).join("").split("").map(Number);
  const skipZeros = fixedSkipZeros ?? randomInt(0, 6);
  let removed = 0;
  return {
    digits: digits.filter((digit) => digit !== 0 || removed++ < skipZeros),
    hex: Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join(""),
  };
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min)) + min;
}

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]);
}
function attributionText(mode, title, author, content) {
  const name = author.trim() || "Anonymous";
  const firstLineValue = (content.trim().split(/\r?\n/)[0] || "Untitled").trim();
  const firstLine = firstLineValue.length > 34 ? `${firstLineValue.slice(0, 34).trimEnd()}...` : firstLineValue;
  if (mode === "author") return `— ${name}`;
  if (mode === "author-title") return `— ${name} (${title.trim() || "Untitled Ensō"})`;
  if (mode === "author-first") return `— ${name} (${firstLine})`;
  if (mode === "author-full") return `— ${name} (${content.trim() || "Untitled"})`;
  return "";
}
function attributionSvg(text, color, size = 32) {
  if (!text) return "";
  const lines = text.match(new RegExp(`.{1,${size > 32 ? 48 : 58}}(?:\\s+|$)`, "g")) || [text];
  return `<text x="1960" y="${1950 - (lines.length - 1) * size}" text-anchor="end" fill="${escapeXml(color)}" font-family="Manrope, sans-serif" font-size="${size}">${lines.map((line, index) => `<tspan x="1960" dy="${index ? size : 0}">${escapeXml(line.trim())}</tspan>`).join("")}</text>`;
}

async function createSvg(text, reverse = false, colors = DEFAULT_COLORS, attribution = "", variations = []) {
  const { digits } = await hashText(text || "empty", variations[60] === undefined ? undefined : Math.floor(variations[60] * 6));
  const center = 1024;
  const hasAttribution = Boolean(attribution);
  const radius = hasAttribution ? 700 : 900;
  const radiusStep = radius * 0.005859375;
  const paths = [];
  const vary = (min, max, index) => {
    const seed = variations[index] ?? Math.random();
    return Math.floor(seed * (max - min)) + min;
  };
  const point = (angle, currentRadius, offset = 0) => {
    const radians = ((angle - 90 + offset) * Math.PI) / 180;
    return {
      x: center + currentRadius * Math.cos(radians),
      y: center + currentRadius * Math.sin(radians),
    };
  };
  const arc = (currentRadius, start, end, offset) => {
    const segments = 72;
    const points = Array.from({ length: segments + 1 }, (_, index) => {
      const angle = start + ((end - start) * index) / segments;
      const { x, y } = point(angle, currentRadius, offset);
      return `${x} ${y}`;
    });
    return `M ${points[0]} L ${points.slice(1).join(" L ")}`;
  };
  for (let i = 0; i < 60; i++) {
    const digit = digits[i % digits.length];
    let start;
    let end;
    if (reverse) {
      end = 360 - 0.1 + digit * 0.4;
      start = digit === 0
        ? 310 - vary(10, -20, i)
        : 170 - 35 * digit + vary(20, -30, i);
      if (digit !== 0 && start < 10) start = vary(20, 30, i);
    } else {
      start = 3 - 0.1 + digit * 0.4;
      end = digit === 0
        ? 50 + vary(-10, 20, i)
        : 190 + 17 * digit + vary(-20, 60, i);
      if (digit !== 0 && end > 350) end = vary(330, 340, i);
    }
    paths.push(`<path d="${arc(radius - i * radiusStep, start, end, reverse ? 80 : -130)}" />`);
  }
  return `<svg viewBox="0 0 2048 2048" xmlns="http://www.w3.org/2000/svg" aria-label="Generated Ensō"><rect width="100%" height="100%" fill="${colors.paper}"/><g fill="none" stroke="${colors.ink}" stroke-width="${radiusStep + 1}" stroke-linecap="round" shape-rendering="geometricPrecision">${paths.join("")}</g>${attributionSvg(attribution, colors.ink, hasAttribution ? 38 : 32)}</svg>`;
}

function getHistory() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}
function saveHistory(item) {
  const history = [item, ...getHistory().filter((entry) => entry.id !== item.id)].slice(0, 30);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[char]); }

/* ---------- interface ---------- */

const DRAFT_KEY = "cyberenso-draft";
const HANDOFF_KEY = "cyberenso-handoff";
const THEME_KEY = "cyberenso-theme";
const HISTORY_LIMIT = 30;
const GLAZES = [
  { id: "shino", name: "Shino", ink: "#2a1f18", paper: "#ebe4d8" },
  { id: "sumi", name: "Sumi on paper", ink: "#000000", paper: "#e8e3df" },
  { id: "ash", name: "Ash", ink: "#2e2a24", paper: "#b3a993" },
  { id: "celadon", name: "Celadon", ink: "#22382e", paper: "#bfd0bd" },
  { id: "oribe", name: "Oribe", ink: "#f0e9d8", paper: "#3f6a52" },
  { id: "ruri", name: "Ruri", ink: "#eef0f2", paper: "#1f3b63" },
  { id: "tenmoku", name: "Tenmoku", ink: "#e3c49a", paper: "#1f1813" },
];
const SHELF_GLAZES = ["shino", "celadon", "tenmoku", "ash", "oribe", "ruri"];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const calm = () => motionQuery.matches;
const glaze = (id) => GLAZES.find((entry) => entry.id === id);

function readJSON(storage, key) {
  try { return JSON.parse(storage.getItem(key)); } catch { return null; }
}
function writeJSON(storage, key, value) {
  try { storage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked: the page still works without it */ }
}
function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
function freshVariations() {
  return Array.from({ length: 61 }, () => Math.random());
}
/* Seeded from the text, so a shelf piece looks the same on every visit. */
function stableVariations(text) {
  let seed = Array.from(blake2b(new TextEncoder().encode(`shelf:${text}`), 8)).reduce((acc, byte) => (acc * 257 + byte) % 2147483646, 1) + 1;
  return Array.from({ length: 61 }, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
}
function fileName(title, extension) {
  const base = (title || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return `${base || "cyberenso"}.${extension}`;
}
function sameColors(a, b) {
  return a.ink.toLowerCase() === b.ink.toLowerCase() && a.paper.toLowerCase() === b.paper.toLowerCase();
}

/* Put a mark into a tile. Typing crossfades; actions draw the stroke in one breath. */
function showMark(holder, svg, { draw = false } = {}) {
  const layer = document.createElement("div");
  layer.className = "mark-layer";
  layer.innerHTML = svg;
  const previous = $$(".mark-layer", holder);
  if (draw && !calm()) {
    const paths = $$("path", layer);
    paths.forEach((path, index) => {
      path.setAttribute("pathLength", "1");
      path.style.setProperty("--i", index);
    });
    layer.classList.add("is-drawing");
    paths.at(-1)?.addEventListener("animationend", () => layer.classList.remove("is-drawing"), { once: true });
  } else if (previous.length && !calm()) {
    layer.classList.add("is-entering");
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.remove("is-entering")));
  }
  holder.append(layer);
  previous.forEach((old) => {
    old.classList.add("is-leaving");
    setTimeout(() => old.remove(), calm() ? 0 : 260);
  });
}

function syncChips(container, colors) {
  $$(".chip", container).forEach((chip) => {
    const entry = glaze(chip.dataset.glaze);
    chip.setAttribute("aria-pressed", String(Boolean(entry && sameColors(entry, colors))));
  });
}
function buildChips(container) {
  container.innerHTML = GLAZES.map((entry) => `<button class="chip" type="button" data-glaze="${entry.id}" aria-pressed="false" aria-label="${escapeHtml(entry.name)}" title="${escapeHtml(entry.name)}" style="--chip-ink:${entry.ink};--chip-paper:${entry.paper}"></button>`).join("");
}

/* ---------- PNG, download, share ---------- */

function svgToPng(svg, size) {
  return new Promise((resolve, reject) => {
    const sized = svg.replace("<svg ", `<svg width="${size}" height="${size}" `);
    const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      canvas.getContext("2d").drawImage(image, 0, 0, size, size);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("This browser could not draw the PNG."))), "image/png");
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This browser could not read the SVG."));
    };
    image.src = url;
  });
}
function downloadBlob(name, blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}
async function shareMark(svg, title) {
  const blob = await svgToPng(svg, 2048);
  const file = new File([blob], fileName(title, "png"), { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: title || "CyberEnsō" });
    } catch (error) {
      if (error.name !== "AbortError") throw error;
    }
    return;
  }
  if (navigator.clipboard?.write && window.ClipboardItem) {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    toast("Copied the image. Paste it wherever you are sharing it.");
    return;
  }
  downloadBlob(file.name, blob);
  toast("Sharing is not available in this browser, so the PNG was downloaded.");
}

/* ---------- toast ---------- */

let toastTimer;
function toast(message, action) {
  const element = $(".toast");
  if (!element) return;
  element.replaceChildren(document.createTextNode(message));
  if (action) {
    const control = document.createElement(action.href ? "a" : "button");
    control.textContent = action.label;
    if (action.href) control.href = action.href;
    else {
      control.type = "button";
      control.addEventListener("click", () => {
        element.classList.remove("is-shown");
        action.run();
      }, { once: true });
    }
    element.append(control);
  }
  element.classList.add("is-shown");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("is-shown"), action ? 6500 : 4000);
}
function initToast() {
  const element = document.createElement("div");
  element.className = "toast";
  element.setAttribute("role", "status");
  element.setAttribute("aria-live", "polite");
  document.body.append(element);
}

/* ---------- shared chrome ---------- */

function syncHistoryCount() {
  const count = getHistory().length;
  $$("[data-history-count]").forEach((element) => {
    element.textContent = count ? String(count) : "";
    element.setAttribute("aria-label", count ? `${count} saved` : "");
  });
}

function initTheme() {
  const root = document.documentElement;
  const button = $(".theme-toggle");
  const meta = $('meta[name="theme-color"]');
  const sync = () => {
    const dark = root.dataset.theme === "dark";
    button?.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    button?.setAttribute("title", dark ? "Light theme" : "Dark theme");
    meta?.setAttribute("content", getComputedStyle(root).getPropertyValue("--clay").trim());
  };
  sync();
  button?.addEventListener("click", () => {
    const apply = () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch { /* not saved; the switch still applies */ }
      sync();
      document.dispatchEvent(new Event("cyberenso-theme-change"));
      return new Promise((resolve) => requestAnimationFrame(resolve));
    };
    if (!document.startViewTransition || calm()) {
      apply();
      return;
    }
    const rect = button.getBoundingClientRect();
    root.style.setProperty("--vt-x", `${rect.left + rect.width / 2}px`);
    root.style.setProperty("--vt-y", `${rect.top + rect.height / 2}px`);
    document.startViewTransition(apply);
  });
}

/* One arrival for the whole page, once the fonts are ready. */
let readyPromise;
function whenReady() {
  readyPromise ??= new Promise((resolve) => {
    let done = false;
    const reveal = () => {
      if (done) return;
      done = true;
      document.body.classList.add("is-ready");
      resolve();
    };
    setTimeout(reveal, 3000);
    Promise.race([document.fonts.ready, new Promise((wait) => setTimeout(wait, 700))]).then(() => requestAnimationFrame(reveal));
  });
  return readyPromise;
}

let quotesPromise;
function loadQuotes() {
  quotesPromise ??= fetch("assets/quotes.json").then((response) => {
    if (!response.ok) throw new Error(`Could not load the poems (${response.status}).`);
    return response.json();
  });
  return quotesPromise;
}

/* ---------- the shelf ---------- */

function shelfColumns(container) {
  return Math.max(1, parseInt(getComputedStyle(container).getPropertyValue("--cols"), 10) || 4);
}
function renderShelves(container, pieces, { blanks = "none" } = {}) {
  const cols = shelfColumns(container);
  const cells = pieces.map((piece) => piece.html);
  if (blanks !== "none") {
    const fill = cells.length % cols === 0 && cells.length ? 0 : cols - (cells.length % cols);
    const extra = blanks === "row" && fill === 0 ? cols : fill;
    for (let i = 0; i < extra; i++) {
      cells.push(i === 0
        ? `<div class="piece"><a class="tile bisque" href="create.html"><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#open"/></svg><span>Make a new mark</span></a></div>`
        : `<div class="piece" aria-hidden="true"><div class="tile bisque"></div></div>`);
    }
  }
  const rows = [];
  for (let i = 0; i < cells.length; i += cols) rows.push(`<div class="shelf"><div class="shelf-row">${cells.slice(i, i + cols).join("")}</div></div>`);
  container.innerHTML = rows.join("");
}
function watchColumns(container, render) {
  let cols = shelfColumns(container);
  new ResizeObserver(() => {
    const next = shelfColumns(container);
    if (next !== cols) {
      cols = next;
      render();
    }
  }).observe(container);
}

/* ---------- home ---------- */

function initHome() {
  const art = $("#home-art");
  if (!art) return;
  const input = $("#home-line");
  const chips = $("#home-glazes");
  const handoff = $("#to-studio");
  const lineEcho = $("#process-line");
  const hexOut = $("#process-hex");
  const digitsOut = $("#process-digits");
  const mini = $("#process-mark");
  const variations = freshVariations();
  let colors = getThemeColors();
  let chosen = false;
  let frame = 0;

  buildChips(chips);

  const text = () => input.value.trim() || DEFAULT_CONTENT;
  const render = async (draw = false) => {
    const content = text();
    art.style.setProperty("--glaze", colors.paper);
    mini.style.setProperty("--glaze", colors.paper);
    const svg = await createSvg(content, false, colors, "", variations);
    showMark(art, svg, { draw });
    showMark(mini, svg);
    syncChips(chips, colors);
    lineEcho.textContent = content;
    const skip = Math.floor(variations[60] * 6);
    const { digits, hex } = hashText(content, skip);
    hexOut.textContent = hex.match(/.{1,8}/g).join(" ");
    digitsOut.innerHTML = Array.from({ length: 60 }, (_, index) => `<span data-arc="${index}">${digits[index % digits.length]}</span>`).join("");
  };
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => render());
  };

  input.addEventListener("input", schedule);
  chips.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    const entry = glaze(chip.dataset.glaze);
    colors = { ink: entry.ink, paper: entry.paper };
    chosen = true;
    render();
  });
  document.addEventListener("cyberenso-theme-change", () => {
    if (chosen) return;
    colors = getThemeColors();
    render();
  });
  handoff.addEventListener("click", () => {
    writeJSON(sessionStorage, HANDOFF_KEY, { content: input.value.trim() || DEFAULT_CONTENT, colors, variations });
  });
  $("#line-form").addEventListener("submit", (event) => {
    event.preventDefault();
    handoff.click();
    location.href = handoff.href;
  });

  /* each digit steers one arc: point at a digit to find its arc */
  let lit = -1;
  const light = (index) => {
    if (index === lit) return;
    lit = index;
    $$(".is-lit", digitsOut).forEach((el) => el.classList.remove("is-lit"));
    $$(".mark-layer path.is-lit", mini).forEach((el) => el.classList.remove("is-lit"));
    if (index < 0) return;
    digitsOut.children[index]?.classList.add("is-lit");
    $$(".mark-layer:not(.is-leaving) path", mini)[index]?.classList.add("is-lit");
  };
  digitsOut.addEventListener("pointerover", (event) => {
    const cell = event.target.closest("[data-arc]");
    if (cell) light(Number(cell.dataset.arc));
  });
  digitsOut.addEventListener("pointerleave", () => light(-1));

  whenReady().then(() => render(true));
  initPoemShelf();
}

async function initPoemShelf() {
  const container = $("#poem-shelf");
  if (!container) return;
  const quotes = await loadQuotes();
  const pieces = await Promise.all(quotes.map(async (quote, index) => {
    const entry = glaze(SHELF_GLAZES[index % SHELF_GLAZES.length]);
    const svg = await createSvg(quote.content, false, entry, "", stableVariations(quote.content));
    return {
      html: `<figure class="piece"><a class="tile" href="create.html?quote=${index}" style="--glaze:${entry.paper}" aria-label="Open “${escapeHtml(quote.title)}” in the studio"><div class="mark-layer">${svg}</div></a><figcaption class="piece-label"><p class="piece-title">${escapeHtml(quote.title)}</p><p class="piece-meta">${escapeHtml(quote.author)}</p></figcaption></figure>`,
    };
  }));
  const render = () => renderShelves(container, pieces);
  render();
  watchColumns(container, render);
}

/* ---------- create: the studio ---------- */

function initCreate() {
  const form = $("#editor-form");
  if (!form) return;
  const title = $("#title");
  const author = $("#author");
  const content = $("#content");
  const attribution = $("#attribution");
  const canvas = $("#enso");
  const status = $("#status");
  const ink = $("#ink-color");
  const paper = $("#paper-color");
  const chips = $("#glazes");
  const saveButton = $("#save");
  const note = $("#draft-note");
  const params = new URLSearchParams(location.search);

  let editingId = params.get("history");
  const savedItem = editingId ? getHistory().find((entry) => entry.id === editingId) : null;
  if (!savedItem) editingId = null;
  const handoff = readJSON(sessionStorage, HANDOFF_KEY);
  const draft = readJSON(localStorage, DRAFT_KEY);
  sessionStorage.removeItem(HANDOFF_KEY);

  let colors = getThemeColors();
  let customColors = false;
  let reverse = false;
  let variations = freshVariations();
  let currentSvg = "";

  const start = savedItem || handoff || (params.has("quote") ? null : draft);
  if (start) {
    title.value = start.title || "";
    author.value = start.author || "";
    content.value = start.content ?? DEFAULT_CONTENT;
    attribution.value = start.attributionMode || "none";
    reverse = Boolean(start.reverse);
    if (Array.isArray(start.variations) && start.variations.length >= 61) variations = start.variations;
    if (start.colors) {
      colors = { ...start.colors };
      customColors = true;
    }
    if (start === draft && !savedItem && !handoff) note.hidden = false;
  }
  if (savedItem) saveButton.querySelector("[data-label]").textContent = "Save changes";

  buildChips(chips);

  const setColorInputs = () => {
    ink.value = colors.ink;
    paper.value = colors.paper;
    syncChips(chips, colors);
  };

  let draftTimer;
  const keepDraft = () => {
    clearTimeout(draftTimer);
    if (editingId) return;
    draftTimer = setTimeout(() => {
      if (editingId) return;
      writeJSON(localStorage, DRAFT_KEY, {
        title: title.value, author: author.value, content: content.value, attributionMode: attribution.value,
        colors: customColors ? colors : null, reverse, variations,
      });
    }, 300);
  };

  const update = async ({ draw = false } = {}) => {
    const attributionValue = attributionText(attribution.value, title.value, author.value, content.value);
    currentSvg = await createSvg(content.value, reverse, colors, attributionValue, variations);
    canvas.style.setProperty("--glaze", colors.paper);
    showMark(canvas, currentSvg, { draw });
    const { hex } = hashText(content.value || "empty");
    status.innerHTML = `${content.value.length} characters · BLAKE2b <code>${hex.slice(0, 12)}…</code> · 60-layer circular geometry`;
  };
  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => update());
    keepDraft();
  };

  form.addEventListener("input", (event) => {
    if (event.target === ink || event.target === paper) return;
    schedule();
  });
  form.addEventListener("submit", (event) => event.preventDefault());
  attribution.addEventListener("change", schedule);
  ink.addEventListener("input", () => { customColors = true; colors = { ...colors, ink: ink.value }; syncChips(chips, colors); schedule(); });
  paper.addEventListener("input", () => { customColors = true; colors = { ...colors, paper: paper.value }; syncChips(chips, colors); schedule(); });
  chips.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    const entry = glaze(chip.dataset.glaze);
    customColors = true;
    colors = { ink: entry.ink, paper: entry.paper };
    setColorInputs();
    schedule();
  });
  document.addEventListener("cyberenso-theme-change", () => {
    if (customColors) return;
    colors = getThemeColors();
    setColorInputs();
    update();
  });

  $("#reverse").addEventListener("click", () => {
    reverse = !reverse;
    keepDraft();
    update({ draw: true });
  });

  $("#reset").addEventListener("click", () => {
    title.value = "";
    author.value = "";
    content.value = DEFAULT_CONTENT;
    attribution.value = "none";
    customColors = false;
    colors = getThemeColors();
    reverse = false;
    variations = freshVariations();
    editingId = null;
    saveButton.querySelector("[data-label]").textContent = "Save to History";
    history.replaceState(null, "", "create.html");
    localStorage.removeItem(DRAFT_KEY);
    note.hidden = true;
    setColorInputs();
    update({ draw: true }).then(() => { status.textContent = "Editor reset to a new blank Ensō."; });
  });

  let lastQuote = -1;
  const useQuote = async (index) => {
    const quotes = await loadQuotes();
    let pick = index;
    if (pick === undefined) {
      do pick = Math.floor(Math.random() * quotes.length); while (quotes.length > 1 && pick === lastQuote);
    }
    const quote = quotes[pick];
    if (!quote) return;
    lastQuote = pick;
    title.value = quote.title;
    author.value = quote.author;
    content.value = quote.content;
    keepDraft();
    await update({ draw: true });
  };
  $("#quote").addEventListener("click", () => useQuote().catch((error) => toast(error.message)));

  const save = async () => {
    const history = getHistory();
    const existing = editingId ? history.find((entry) => entry.id === editingId) : null;
    const attributionMode = attribution.value;
    const now = new Date().toISOString();
    const item = {
      id: existing?.id || newId(),
      title: title.value || "Untitled Ensō",
      author: author.value,
      content: content.value,
      attributionMode,
      variations,
      colors: { ...colors },
      reverse,
      svg: await createSvg(content.value, reverse, colors, attributionText(attributionMode, title.value, author.value, content.value), variations),
      created: existing?.created || now,
      updated: now,
    };
    const dropsOldest = !existing && history.length >= HISTORY_LIMIT;
    saveHistory(item);
    editingId = item.id;
    clearTimeout(draftTimer);
    window.history.replaceState(null, "", `create.html?history=${encodeURIComponent(item.id)}`);
    localStorage.removeItem(DRAFT_KEY);
    note.hidden = true;
    syncHistoryCount();
    fire(canvas, item.svg);
    const label = saveButton.querySelector("[data-label]");
    label.textContent = existing ? "Changes saved" : "Saved to History";
    setTimeout(() => { label.textContent = "Save changes"; }, 2200);
    status.textContent = "Saved to this browser's history.";
    toast(dropsOldest ? "Saved. The oldest mark left the shelf to make room." : existing ? "Changes saved to History." : "Saved to History.", { label: "Open History", href: "history.html" });
  };
  saveButton.addEventListener("click", save);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      save();
    }
  });

  const name = (extension) => fileName(title.value, extension);
  $("#download-svg").addEventListener("click", () => downloadBlob(name("svg"), new Blob([currentSvg], { type: "image/svg+xml" })));
  $("#download-png").addEventListener("click", () => svgToPng(currentSvg, 2048).then((blob) => downloadBlob(name("png"), blob)).catch((error) => toast(error.message)));
  $("#download-print").addEventListener("click", () => svgToPng(currentSvg, 3600).then((blob) => {
    downloadBlob(fileName(`${title.value || "cyberenso"} print`, "png"), blob);
    toast("Print file downloaded: 3600 px, 12 inches square at 300 dpi.");
  }).catch((error) => toast(error.message)));
  $("#share").addEventListener("click", () => shareMark(currentSvg, title.value).catch((error) => toast(error.message)));

  setColorInputs();
  const quoteIndex = params.has("quote") && !savedItem ? Number(params.get("quote")) : undefined;
  whenReady().then(() => (quoteIndex !== undefined ? useQuote(quoteIndex) : update({ draw: true })));
}

/* Saving: heat blooms through the glaze, a ring cools out, a copy goes to the shelf. */
function fire(tile, svg) {
  if (calm()) return;
  tile.classList.remove("is-firing");
  void tile.offsetWidth;
  tile.classList.add("is-firing");
  const ring = document.createElement("span");
  ring.className = "cool-ring";
  tile.append(ring);
  setTimeout(() => {
    tile.classList.remove("is-firing");
    ring.remove();
  }, 1300);

  const target = $('.site-nav a[href="history.html"]');
  if (!target) return;
  const from = tile.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const ghost = document.createElement("div");
  ghost.className = "ghost-tile";
  ghost.innerHTML = svg;
  Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = 26 / from.width;
  ghost.animate([
    { transform: "translate(0, 0) scale(1)", opacity: 0 },
    { transform: "translate(0, -8px) scale(0.92)", opacity: 0.95, offset: 0.25 },
    { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.4 },
  ], { duration: 900, delay: 420, easing: "cubic-bezier(.55, 0, .25, 1)", fill: "both" }).finished.then(() => {
    ghost.remove();
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
  });
}

/* ---------- history ---------- */

function initHistory() {
  const container = $("#history-shelves");
  if (!container) return;
  const meta = $("#history-meta");
  const dateFormat = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" });

  const pieceHtml = (item) => `<figure class="piece" data-id="${escapeHtml(item.id)}">
      <a class="tile" href="create.html?history=${encodeURIComponent(item.id)}" style="--glaze:${escapeHtml(item.colors?.paper || "#e8e3df")}" aria-label="Open “${escapeHtml(item.title)}” in the studio"><div class="mark-layer">${item.svg}</div></a>
      <figcaption class="piece-label">
        <p class="piece-title">${escapeHtml(item.title)}</p>
        <p class="piece-meta">${escapeHtml(item.author || "Anonymous")} · <time datetime="${escapeHtml(item.created)}">${dateFormat.format(new Date(item.created))}</time></p>
        <div class="piece-actions">
          <button class="text-button" type="button" data-act="share" title="Share"><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#share"/></svg><span class="act-label">Share</span></button>
          <button class="text-button" type="button" data-act="png" title="Download"><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#download"/></svg><span class="act-label">Download</span></button>
          <button class="text-button" type="button" data-act="remove" title="Remove"><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#remove"/></svg><span class="act-label">Remove</span></button>
        </div>
      </figcaption>
    </figure>`;

  const render = () => {
    const items = getHistory();
    meta.textContent = items.length
      ? `${items.length} of ${HISTORY_LIMIT} places on the shelf are filled. When it is full, the oldest mark makes room for the newest.`
      : "No saved Ensō yet. Create one and press Save to History.";
    renderShelves(container, items.map((item) => ({ html: pieceHtml(item) })), { blanks: items.length >= HISTORY_LIMIT ? "none" : "row" });
    syncHistoryCount();
  };

  container.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const piece = button.closest(".piece");
    const items = getHistory();
    const index = items.findIndex((entry) => entry.id === piece.dataset.id);
    const item = items[index];
    if (!item) return;
    if (button.dataset.act === "share") {
      shareMark(item.svg, item.title).catch((error) => toast(error.message));
      return;
    }
    if (button.dataset.act === "png") {
      svgToPng(item.svg, 2048).then((blob) => downloadBlob(fileName(item.title, "png"), blob)).catch((error) => toast(error.message));
      return;
    }
    const remove = () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(getHistory().filter((entry) => entry.id !== item.id)));
      render();
      toast(`Removed “${item.title}”.`, {
        label: "Undo",
        run: () => {
          const now = getHistory();
          now.splice(Math.min(index, now.length), 0, item);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(now.slice(0, HISTORY_LIMIT)));
          render();
        },
      });
    };
    if (calm()) remove();
    else {
      piece.classList.add("is-leaving");
      piece.addEventListener("animationend", remove, { once: true });
    }
  });

  render();
  watchColumns(container, render);
}

/* ---------- about ---------- */

function initAbout() {
  const art = $("#about-art");
  if (!art) return;
  let colors = getThemeColors();
  const variations = stableVariations("One breath, many paths.");
  const render = (draw) => {
    art.style.setProperty("--glaze", colors.paper);
    return createSvg("One breath, many paths.", false, colors, "", variations).then((svg) => showMark(art, svg, { draw }));
  };
  document.addEventListener("cyberenso-theme-change", () => { colors = getThemeColors(); render(false); });
  whenReady().then(() => render(true));
}

initToast();
initTheme();
syncHistoryCount();
initHome();
initCreate();
initHistory();
initAbout();
whenReady();
