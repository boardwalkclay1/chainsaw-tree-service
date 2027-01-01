/*
Helper Squirrel: a self-contained guide that works on every page.
Public answers ship with the site. Anything for students, staff, sales or the
admin comes from /api/assistant, which only returns what this account may see.
*/

(function () {
  if (window.chainsawSquirrel) return;
  window.chainsawSquirrel = true;

  const DATA = "/climbing-class/public/json/squirrel-data.json";
  const IMAGE = "/climbing-class/public/app/img/squirell-img.jpg";
  const EMERGENCY = /\b(emergency|hurt|injur\w*|bleeding|hospital|unconscious|electrocut\w*)\b/;
  const IGNORE = new Set(("a an and are can do does for from get have how i in is it me my of on or our "
    + "the to we what when where who why will with you your").split(" "));

  const SIGNED_IN_LINKS = {
    student: ["My Student Dashboard", "/climbing-class/public/student/index.html"],
    staff: ["My Staff Dashboard", "/staff/index.html"],
    sales: ["My Sales Dashboard", "/sales/index.html"],
    admin: ["Admin Dashboard", "/climbing-class/admin/pages/dashboard.html"]
  };

  const words = value => String(value).toLowerCase().match(/[a-z0-9$]+/g) || [];
  const matches = (word, keyword) => word === keyword || word === `${keyword}s` || `${word}s` === keyword
    || (keyword.length > 4 && word.startsWith(keyword));

  /* The entry sharing the most words with the question wins; earlier entries win ties. */
  function best(question, entries) {
    const asked = words(question).filter(word => !IGNORE.has(word));
    let winner = null;
    let score = 0;
    for (const item of entries) {
      const keys = [...new Set(words(item.keywords))].filter(key => !IGNORE.has(key));
      const hits = keys.filter(key => asked.some(word => matches(word, key))).length;
      if (hits > score) {
        winner = item;
        score = hits;
      }
    }
    return winner;
  }

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, value));
    node.append(...children);
    return node;
  }

  const STYLE = `
    #sq-button{position:fixed;left:16px;bottom:16px;width:58px;height:58px;border-radius:50%;border:2px solid #00c853;
      padding:0;overflow:hidden;background:#000;cursor:pointer;z-index:2147483000;margin:0}
    #sq-button img{width:100%;height:100%;object-fit:cover;display:block}
    #sq-panel{position:fixed;left:16px;bottom:84px;width:min(340px,calc(100vw - 32px));max-height:min(70vh,500px);
      display:flex;flex-direction:column;background:#0d110d;color:#f2f5f0;border:1px solid #00c853;border-radius:14px;
      z-index:2147483000;font:14px/1.45 system-ui,sans-serif;text-align:left;box-shadow:0 10px 30px rgba(0,0,0,.6)}
    #sq-panel[hidden]{display:none}
    #sq-head{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;color:#00c853;font-weight:700}
    #sq-log{overflow-y:auto;padding:0 12px;flex:1;min-height:80px;white-space:pre-line}
    #sq-log p{margin:0 0 10px}
    #sq-log .sq-me{text-align:right;color:#7dffb0}
    #sq-panel a{color:#7dffb0;text-decoration:underline}
    #sq-links{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px}
    #sq-links a{border:1px solid #2f6b47;border-radius:999px;padding:3px 10px;text-decoration:none;font-size:12px}
    #sq-panel form{display:flex;gap:6px;padding:10px 12px;margin:0}
    #sq-panel input{flex:1;min-width:0;width:auto;margin:0;padding:8px;border-radius:8px;border:1px solid #2f6b47;
      background:#000;color:#fff;font:inherit}
    #sq-panel button{width:auto;margin:0;padding:6px 12px;border:0;border-radius:8px;background:#00c853;color:#000;
      font:700 14px system-ui,sans-serif;cursor:pointer}`;

  let knowledge;
  function load() {
    knowledge ||= Promise.all([
      fetch(DATA).then(response => response.json()),
      fetch("/api/assistant", { credentials: "same-origin", cache: "no-store" })
        .then(response => response.ok ? response.json() : null)
        .catch(() => null)
    ]).then(([site, account]) => ({
      fallback: site.fallback,
      emergency: site.emergency,
      links: [...site.links, ...(account?.roles || []).filter(role => SIGNED_IN_LINKS[role])
        .map(role => SIGNED_IN_LINKS[role])],
      entries: [...(account?.entries || []), ...site.entries]
    })).catch(error => {
      knowledge = null;
      throw error;
    });
    return knowledge;
  }

  function start() {
    /* older pages carried their own chat markup */
    document.querySelectorAll("#squirrelChat, #squirrelChatBtn, #squirrelChatBox, #squirrelBubble")
      .forEach(node => node.remove());

    const button = el("button", { id: "sq-button", type: "button", "aria-label": "Ask the Helper Squirrel", "aria-expanded": "false" },
      el("img", { src: IMAGE, alt: "" }));
    const close = el("button", { type: "button", "aria-label": "Close" }, "✕");
    const log = el("div", { id: "sq-log", "aria-live": "polite" });
    const links = el("div", { id: "sq-links" });
    const input = el("input", { type: "text", placeholder: "Ask me anything…", "aria-label": "Your question", maxlength: "300" });
    const form = el("form", {}, input, el("button", { type: "submit" }, "Ask"));
    const panel = el("div", { id: "sq-panel", role: "dialog", "aria-label": "Helper Squirrel" },
      el("div", { id: "sq-head" }, "🐿️ Helper Squirrel", close), log, links, form);
    panel.hidden = true;

    function say(text, link, mine) {
      const line = el("p", mine ? { class: "sq-me" } : {}, text);
      if (link) line.append(" ", el("a", { href: link }, "Take me there →"));
      log.append(line);
      log.scrollTop = log.scrollHeight;
    }

    async function toggle(open) {
      panel.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      if (!open) return;
      input.focus();
      /* reload each time so signing in or out changes what the squirrel knows */
      knowledge = null;
      try {
        const known = await load();
        links.replaceChildren(...known.links.map(([text, href]) => el("a", { href }, text)));
        if (!log.childElementCount) say("Hi! Ask me about tree work, classes, your dashboard, or where to find something.");
      } catch {
        say("I could not load my notes. Please call (470) 695-2055.");
      }
    }

    button.addEventListener("click", () => toggle(panel.hidden));
    close.addEventListener("click", () => toggle(false));
    panel.addEventListener("keydown", event => event.key === "Escape" && toggle(false));
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const question = input.value.trim();
      if (!question) return;
      input.value = "";
      say(question, null, true);
      try {
        const known = await load();
        if (EMERGENCY.test(question.toLowerCase())) say(known.emergency);
        const found = best(question, known.entries);
        if (found) say(found.answer, found.link);
        else if (!EMERGENCY.test(question.toLowerCase())) say(known.fallback);
      } catch {
        say("I could not load my notes. Please call (470) 695-2055.");
      }
    });

    document.head.append(el("style", {}, STYLE));
    document.body.append(panel, button);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
