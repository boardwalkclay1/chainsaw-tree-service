/*
=================================================
CHAINSAW CLAY
STAFF CORE
SHARED API AND DOM HELPERS
=================================================
*/

export async function api(path, options = {}) {

  const response = await fetch(
    `/api${path}`,
    {
      credentials: "same-origin",
      cache: "no-store",
      ...options
    }
  );

  const type =
    response.headers.get("content-type") || "";

  if (!type.includes("application/json")) {
    throw new Error(
      `API returned non-JSON (${response.status})`
    );
  }

  const data = await response.json();

  if (
    !response.ok ||
    data?.success === false
  ) {
    throw new Error(
      data?.error ||
      `Request failed (${response.status})`
    );
  }

  return data;
}

/*
=================================================
DATA HELPERS
=================================================
*/

export function list(data) {

  if (!Array.isArray(data)) {
    throw new Error(
      "Unexpected API response"
    );
  }

  return data;
}

export function post(path, body) {

  return api(path, {
    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify(body)
  });
}

export function patch(path, body) {

  return api(path, {
    method: "PATCH",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify(body)
  });
}

/*
=================================================
ELEMENT HELPERS
=================================================
*/

export function el(id) {
  return document.getElementById(id);
}

export function text(id, value) {

  const node = el(id);

  if (node) {
    node.textContent = String(
      value ?? ""
    );
  }
}

export function status(id, message) {
  text(id, message);
}

/*
=================================================
RENDER CARDS
=================================================
*/

export function render(
  id,
  rows,
  draw,
  empty = "No records found."
) {

  const target = el(id);

  if (!target) return;

  target.replaceChildren();

  if (!rows.length) {
    target.textContent = empty;
    return;
  }

  rows.forEach(row => {

    const card =
      document.createElement("article");

    card.className = [
      "job-card",
      "event-card",
      "payroll-record",
      "equipment-card",
      "notification-card",
      "message-card"
    ].join(" ");

    draw(card, row);

    target.appendChild(card);

  });
}

/*
=================================================
CARD CONTENT
=================================================
*/

export function field(
  card,
  label,
  value
) {

  const p =
    document.createElement("p");

  p.textContent =
    `${label}: ${value ?? "Not available"}`;

  card.appendChild(p);
}

export function heading(card, value) {

  const h =
    document.createElement("h3");

  h.textContent = String(
    value ?? "Untitled"
  );

  card.appendChild(h);
}

/*
=================================================
EVENT HELPERS
=================================================
*/

export function wire(buttonId, handler) {

  el(buttonId)?.addEventListener(
    "click",
    handler
  );
}

/*
=================================================
CURRENCY
=================================================
*/

export function money(value) {

  const n = Number(value);

  return Number.isFinite(n)
    ? n.toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
      })
    : "$0.00";
}

/*
=================================================
ASYNC TASK HANDLER
=================================================
*/

export async function run(
  statusId,
  task
) {

  try {

    await task();

    status(statusId, "Updated.");

  } catch (error) {

    console.error(error);

    status(
      statusId,
      error.message
    );

  }
}
