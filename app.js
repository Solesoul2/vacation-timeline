const MS_PER_DAY = 86400000;
const STORAGE_KEY = "vacationTimelineConfig";
const ITEM_TYPES = ["doctorVacation", "oldPlan", "referenceSaudi", "referenceEgypt", "customReference"];
let config = loadFromLocalStorage();

function parseISODateUTC(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function daysBetween(start, end) {
  return Math.round((parseISODateUTC(end) - parseISODateUTC(start)) / MS_PER_DAY);
}

function daysInclusive(start, end) {
  return daysBetween(start, end) + 1;
}

function iso(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(value, amount) {
  const date = parseISODateUTC(value);
  date.setUTCDate(date.getUTCDate() + amount);
  return iso(date);
}

function getTimelinePosition(item, timelineStart = config.timelineStart, timelineEnd = config.timelineEnd) {
  const totalDays = daysInclusive(timelineStart, timelineEnd);
  const visibleStart = item.start < timelineStart ? timelineStart : item.start;
  const visibleEnd = item.end > timelineEnd ? timelineEnd : item.end;
  if (visibleStart > visibleEnd) return null;
  const startOffset = daysBetween(timelineStart, visibleStart);
  const itemDays = daysInclusive(visibleStart, visibleEnd);
  return { leftPercent: startOffset / totalDays * 100, widthPercent: itemDays / totalDays * 100, clipped: visibleStart !== item.start || visibleEnd !== item.end };
}

function generateMonthSegments(timelineStart = config.timelineStart, timelineEnd = config.timelineEnd) {
  const segments = [];
  let cursor = parseISODateUTC(timelineStart);
  while (iso(cursor) <= timelineEnd) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const monthEnd = new Date(Date.UTC(year, month + 1, 0));
    const end = iso(monthEnd) > timelineEnd ? timelineEnd : iso(monthEnd);
    const start = iso(cursor);
    segments.push({ start, end, label: cursor.toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" }), ...getTimelinePosition({ start, end }, timelineStart, timelineEnd) });
    cursor = parseISODateUTC(addDays(end, 1));
  }
  return segments;
}

function formatDate(value) {
  return parseISODateUTC(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function typeStyle(type) {
  return config.styles[type] || config.styles.customReference;
}

function rangeLabel(item) {
  const base = item.label || `${formatDate(item.start)} - ${formatDate(item.end)}`;
  const hijri = config.options.showHijri && hijri2026[item.start] && hijri2026[item.end] ? ` | ${hijri2026[item.start]} - ${hijri2026[item.end]}` : "";
  return `${base} | ${daysInclusive(item.start, item.end)} days${hijri}`;
}

function tooltip(name, item) {
  const style = typeStyle(item.type);
  const lines = [`Name: ${name}`, `Type: ${style.label}`, `Gregorian: ${formatDate(item.start)} - ${formatDate(item.end)}`];
  if (config.options.showHijri && hijri2026[item.start] && hijri2026[item.end]) lines.push(`Hijri: ${hijri2026[item.start]} - ${hijri2026[item.end]}`);
  lines.push(`Duration: ${daysInclusive(item.start, item.end)} days`);
  if (item.notes) lines.push(`Notes: ${item.notes}`);
  return lines.join("\n");
}

function makeGrid() {
  const grid = document.createElement("div");
  grid.className = "grid-lines";
  generateMonthSegments().forEach((month, index) => {
    if (!index) return;
    const line = document.createElement("i");
    line.className = "month-line";
    line.style.left = `${month.leftPercent}%`;
    grid.append(line);
  });
  if (config.options.showWeeklyGrid) {
    for (let offset = 7; offset < daysInclusive(config.timelineStart, config.timelineEnd); offset += 7) {
      const line = document.createElement("i");
      line.className = "week-line";
      line.style.left = `${offset / daysInclusive(config.timelineStart, config.timelineEnd) * 100}%`;
      grid.append(line);
    }
  }
  return grid;
}

function makeBar(name, item) {
  const position = getTimelinePosition(item);
  if (!position) return null;
  const bar = document.createElement("div");
  const style = typeStyle(item.type);
  bar.className = `bar ${style.style} ${item.type}${position.clipped ? " clipped" : ""}`;
  bar.style.left = `${position.leftPercent}%`;
  bar.style.width = `${position.widthPercent}%`;
  bar.style.setProperty("--bar-color", style.color);
  bar.title = tooltip(name, item);
  const text = document.createElement("span");
  text.textContent = rangeLabel(item);
  bar.append(text);
  return bar;
}

function makeRow(name, subtitle, items, reference = false) {
  const row = document.createElement("div");
  const hasOldPlan = items.some((item) => item.type === "oldPlan") && config.options.showOldPlans;
  row.className = `timeline-row${reference ? " reference-row" : ""}${hasOldPlan ? " has-old-plan" : ""}`;
  const label = document.createElement("div");
  label.className = "row-label";
  label.innerHTML = `<strong>${escapeHTML(name)}</strong>${subtitle ? `<small>${escapeHTML(subtitle)}</small>` : ""}`;
  const lane = document.createElement("div");
  lane.className = "lane";
  lane.append(makeGrid());
  items.forEach((item) => {
    if (item.type === "oldPlan" && !config.options.showOldPlans) return;
    const bar = makeBar(name, item);
    if (bar) lane.append(bar);
  });
  row.append(label, lane);
  return row;
}

function renderRows(container) {
  config.people.forEach((person) => container.append(makeRow(person.name, person.subtitle, person.ranges)));
  if (config.options.showReferences && config.references.length) {
    const heading = document.createElement("div");
    heading.className = "section-heading";
    heading.textContent = "Reference Timelines";
    container.append(heading);
    config.references.forEach((reference) => container.append(makeRow(reference.name, reference.subtitle, [reference], true)));
  }
}

function renderTimeline() {
  document.getElementById("page-title").textContent = config.title;
  document.getElementById("page-subtitle").textContent = config.subtitle;
  document.body.classList.toggle("compact", config.options.compactMode);
  const root = document.getElementById("timeline");
  root.innerHTML = "";
  const chart = document.createElement("div");
  chart.className = "timeline";
  const months = document.createElement("div");
  months.className = "months-row";
  const corner = document.createElement("div");
  corner.className = "axis-corner";
  corner.textContent = "Team member";
  const axis = document.createElement("div");
  axis.className = "months-axis";
  generateMonthSegments().forEach((month) => {
    const label = document.createElement("div");
    label.className = "month";
    label.style.left = `${month.leftPercent}%`;
    label.style.width = `${month.widthPercent}%`;
    label.textContent = month.label;
    axis.append(label);
  });
  months.append(corner, axis);
  chart.append(months);
  renderRows(chart);
  root.append(chart);
}

function renderLegend() {
  const legend = document.getElementById("legend");
  legend.innerHTML = "";
  ITEM_TYPES.forEach((type) => {
    const style = typeStyle(type);
    const item = document.createElement("span");
    item.className = "legend-item";
    item.innerHTML = `<i class="legend-swatch ${escapeHTML(style.style)}" style="--bar-color:${escapeHTML(style.color)}"></i>${escapeHTML(style.label)}`;
    legend.append(item);
  });
}

function validateConfig(candidate) {
  const errors = [], warnings = [];
  const error = (message) => errors.push(message);
  if (!candidate || typeof candidate !== "object") return { errors: ["Configuration must be a JSON object."], warnings };
  if (typeof candidate.title !== "string") error("title must be a string.");
  if (typeof candidate.subtitle !== "string") error("subtitle must be a string.");
  if (!parseISODateUTC(candidate.timelineStart)) error("timelineStart must use a valid YYYY-MM-DD date.");
  if (!parseISODateUTC(candidate.timelineEnd)) error("timelineEnd must use a valid YYYY-MM-DD date.");
  if (!errors.length && candidate.timelineEnd < candidate.timelineStart) error("timelineEnd cannot be before timelineStart.");
  if (!Array.isArray(candidate.people)) error("people must be an array.");
  if (!Array.isArray(candidate.references)) error("references must be an array.");
  if (!candidate.styles || typeof candidate.styles !== "object") error("styles must be an object.");
  else ITEM_TYPES.forEach((type) => {
    const style = candidate.styles[type];
    if (!style || typeof style !== "object") error(`styles.${type} must be an object.`);
    else if (!style.label || !style.color || !["solid", "outline", "striped"].includes(style.style)) error(`styles.${type} needs label, color, and a supported style.`);
  });
  if (!candidate.options || typeof candidate.options !== "object") error("options must be an object.");
  else ["showReferences", "showOldPlans", "showHijri", "showWeeklyGrid", "compactMode"].forEach((option) => {
    if (typeof candidate.options[option] !== "boolean") error(`options.${option} must be true or false.`);
  });
  const check = (item, path) => {
    if (!item || typeof item !== "object") {
      error(`${path} must be an object.`);
      return;
    }
    if (!ITEM_TYPES.includes(item.type)) error(`${path}.type must be one of: ${ITEM_TYPES.join(", ")}.`);
    if (!parseISODateUTC(item.start)) error(`${path}.start must use a valid YYYY-MM-DD date.`);
    if (!parseISODateUTC(item.end)) error(`${path}.end must use a valid YYYY-MM-DD date.`);
    if (parseISODateUTC(item.start) && parseISODateUTC(item.end) && item.end < item.start) error(`${path}.end cannot be before start.`);
    if (parseISODateUTC(item.start) && parseISODateUTC(candidate.timelineStart) && item.start < candidate.timelineStart) warnings.push(`${path} begins before the visible timeline and will be clipped.`);
    if (parseISODateUTC(item.end) && parseISODateUTC(candidate.timelineEnd) && item.end > candidate.timelineEnd) warnings.push(`${path} ends after the visible timeline and will be clipped.`);
  };
  if (Array.isArray(candidate.people)) candidate.people.forEach((person, index) => {
    if (!person || typeof person !== "object") {
      error(`people[${index}] must be an object.`);
      return;
    }
    if (!person.name) error(`people[${index}].name is required.`);
    if (!Array.isArray(person.ranges)) error(`people[${index}].ranges must be an array.`);
    else person.ranges.forEach((range, rangeIndex) => check(range, `people[${index}].ranges[${rangeIndex}]`));
  });
  if (Array.isArray(candidate.references)) candidate.references.forEach((item, index) => check(item, `references[${index}]`));
  return { errors, warnings };
}

function renderValidation(result = validateConfig(config)) {
  const box = document.getElementById("validation");
  box.innerHTML = "";
  if (!result.errors.length && !result.warnings.length) return;
  result.errors.forEach((message) => box.insertAdjacentHTML("beforeend", `<p class="error">${escapeHTML(message)}</p>`));
  result.warnings.forEach((message) => box.insertAdjacentHTML("beforeend", `<p class="warning">${escapeHTML(message)}</p>`));
}

function saveToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

function loadFromLocalStorage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Upgrade the original bundled schedule without overriding customized timelines.
      if (!parsed.schemaVersion && parsed.timelineStart === "2026-03-01") {
        parsed.schemaVersion = 2;
        parsed.timelineStart = "2026-06-01";
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
      if (!validateConfig(parsed).errors.length) return parsed;
    }
  } catch (error) {
    console.warn("Stored configuration could not be loaded.", error);
  }
  return structuredClone(defaultConfig);
}

function exportConfig() {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "vacation-timeline-config.json";
  link.click();
  URL.revokeObjectURL(link.href);
}

function importConfig(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => applyConfigText(reader.result);
  reader.readAsText(file);
  event.target.value = "";
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character]));
}

function applyConfigText(text) {
  const feedback = document.getElementById("editor-feedback");
  try {
    const candidate = JSON.parse(text);
    const result = validateConfig(candidate);
    renderValidation(result);
    if (result.errors.length) throw new Error("Configuration has validation errors.");
    config = candidate;
    saveToLocalStorage();
    syncControls();
    renderAll();
    feedback.textContent = "Applied and saved locally.";
    feedback.className = "success";
  } catch (error) {
    feedback.textContent = error.message;
    feedback.className = "error-text";
  }
}

function syncControls() {
  document.getElementById("toggle-references").checked = config.options.showReferences;
  document.getElementById("toggle-old-plans").checked = config.options.showOldPlans;
  document.getElementById("toggle-hijri").checked = config.options.showHijri;
  document.getElementById("toggle-weekly").checked = config.options.showWeeklyGrid;
  document.getElementById("toggle-compact").checked = config.options.compactMode;
}

function renderAll() {
  renderTimeline();
  renderLegend();
  renderValidation();
  document.getElementById("config-editor").value = JSON.stringify(config, null, 2);
}

function bindControls() {
  const toggles = { "toggle-references": "showReferences", "toggle-old-plans": "showOldPlans", "toggle-hijri": "showHijri", "toggle-weekly": "showWeeklyGrid", "toggle-compact": "compactMode" };
  Object.entries(toggles).forEach(([id, key]) => document.getElementById(id).addEventListener("change", (event) => {
    config.options[key] = event.target.checked;
    saveToLocalStorage();
    renderAll();
  }));
  document.getElementById("print-button").addEventListener("click", () => window.print());
  document.getElementById("export-button").addEventListener("click", exportConfig);
  document.getElementById("import-input").addEventListener("change", importConfig);
  document.getElementById("apply-button").addEventListener("click", () => applyConfigText(document.getElementById("config-editor").value));
  document.getElementById("reset-button").addEventListener("click", () => {
    if (!confirm("Reset the timeline to the default ICU vacation schedule?")) return;
    config = structuredClone(defaultConfig);
    saveToLocalStorage();
    syncControls();
    renderAll();
  });
}

syncControls();
bindControls();
renderAll();
