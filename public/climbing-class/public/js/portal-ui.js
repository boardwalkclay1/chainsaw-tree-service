/* Shared helpers for the admin and student portals. Text is always set as text, never HTML. */

export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value == null || value === false) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "class") node.className = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat(Infinity).filter(child => child != null && child !== false));
  return node;
}

export async function api(path, { method = "GET", body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

let manifest;
export function loadCourses() {
  manifest ||= fetch("/climbing-class/public/json/courses.json", { cache: "no-cache" })
    .then(response => response.json())
    .then(data => data.courses);
  return manifest;
}

export const date = value => value ? String(value).replace("T", " ").slice(0, 16) : "";
export const money = cents => `$${((cents || 0) / 100).toFixed(2)}`;

export function toast(message) {
  document.querySelector(".toast")?.remove();
  const node = h("div", { class: "toast", role: "status" }, message);
  document.body.append(node);
  setTimeout(() => node.remove(), 5000);
}

/* Runs an action, reports the outcome, then refreshes the view. */
export async function act(work, done, refresh) {
  try {
    await work();
    if (done) toast(done);
    await refresh?.();
  } catch (error) {
    toast(error.message);
  }
}

export function form(fields, submitLabel, onSubmit, attrs = {}) {
  const node = h("form", { class: "portal-form", ...attrs },
    fields.map(([name, label, type = "text", extra = {}]) => {
      const { options, value, ...rest } = extra;
      let input;
      if (type === "select") {
        input = h("select", { name, ...rest },
          options.map(([key, text]) => h("option", { value: key, selected: key === value }, text)));
      } else if (type === "textarea") {
        input = h("textarea", { name, rows: 3, ...rest }, value ?? "");
      } else {
        input = h("input", { name, type, value: value ?? "", ...rest });
      }
      return h("label", {}, h("span", {}, label), input);
    }),
    h("button", { type: "submit" }, submitLabel));

  node.addEventListener("submit", async event => {
    event.preventDefault();
    const button = node.querySelector("button[type=submit]");
    button.disabled = true;
    try {
      await onSubmit(Object.fromEntries(new FormData(node)), node);
    } catch (error) {
      toast(error.message);
    } finally {
      button.disabled = false;
    }
  });
  return node;
}

export function table(headings, rows, empty = "Nothing here yet.") {
  if (!rows.length) return h("p", { class: "muted" }, empty);
  return h("div", { class: "table-wrap" },
    h("table", { class: "portal-table" },
      h("thead", {}, h("tr", {}, headings.map(heading => h("th", {}, heading)))),
      h("tbody", {}, rows.map(cells => h("tr", {}, cells.map((cell, index) =>
        h("td", { "data-label": headings[index] }, cell ?? "")))))));
}

export const card = (title, ...children) => h("section", { class: "card" }, h("h2", {}, title), ...children);
