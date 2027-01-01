/* Guide reader: guide.html?course=<key>&chapter=<chapter id> */

import { h, api, loadCourses, card, toast } from "../../js/portal-ui.js";

const params = new URLSearchParams(location.search);
const main = document.querySelector("main");
const courses = await loadCourses();
const course = courses.find(c => c.key === params.get("course")) || courses[0];
const chapter = course.chapters.find(c => c.id === params.get("chapter"));

const href = id => `?course=${course.key}${id ? `&chapter=${id}` : ""}`;
const fetchText = async path => {
  const response = await fetch(path, { cache: "no-cache" });
  if (!response.ok) throw new Error("This part of the guide is not available yet.");
  return response.text();
};

/* Students see the questions; the answers stay with the instructor. */
const hideAnswers = quiz => quiz
  /* stop where another file was pasted onto the end of this one */
  .split(/\n(?=(?:quiz|checklist)\/\S+\.txt[ \t]*\r?\n)/)[0]
  .replace(/^[ \t]*(instructor[ \t]+)?answer key[\s\S]*?(?=^END OF|(?![\s\S]))/gim, "")
  .replace(/^[ \t]*(correct )?answer[ \t]*:[ \t]*[^\s_].*$/gim, "")
  /* "ANSWER:" on its own line, followed by the answer (blank writing lines start with "_") */
  .replace(/^[ \t]*(correct )?answer[ \t]*:?[ \t]*\r?\n(?!\s*_)[\s\S]*?(?=^[ \t]*(?:-{4}|={4}|question\b|END OF)|(?![\s\S]))/gim, "");

/* Signed-in students can mark chapters as read. */
let student = null;
try {
  student = await api("/student/me");
} catch {
  student = null;
}

document.getElementById("title").textContent = course.title;
document.title = `${chapter?.title || course.title} | Chainsaw Clay Climbing Academy`;

async function chapterView() {
  const index = course.chapters.indexOf(chapter);
  const previous = course.chapters[index - 1];
  const next = course.chapters[index + 1];
  const nodes = [card(chapter.title, h("pre", { class: "guide" }, await fetchText(chapter.text)))];

  if (chapter.checklist) nodes.push(card("Checklist", h("pre", { class: "guide" }, await fetchText(chapter.checklist))));
  if (chapter.quiz) {
    nodes.push(card("Quiz",
      h("p", { class: "muted" }, "Write down your answers. Your instructor reviews them with you and records your score."),
      h("pre", { class: "guide" }, hideAnswers(await fetchText(chapter.quiz)))));
  }

  const enrolled = student?.enrollments.some(e => e.course === course.key && ["active", "completed"].includes(e.status));
  if (enrolled) {
    let read = student.progress.some(p => p.course === course.key && p.kind === "chapter" && p.item === chapter.id);
    const toggle = h("button", { type: "button", class: "btn-sm" });
    const label = () => { toggle.textContent = read ? "✓ Read (undo)" : "Mark chapter as read"; };
    toggle.addEventListener("click", async () => {
      try {
        await api("/student/progress", { method: "POST", body: { course: course.key, item: chapter.id, done: !read } });
        read = !read;
        label();
      } catch (error) {
        toast(error.message);
      }
    });
    label();
    nodes.push(h("p", {}, toggle));
  }

  nodes.push(h("nav", { class: "portal-nav" },
    previous && h("a", { href: href(previous.id) }, "← Previous"),
    h("a", { href: href() }, "Contents"),
    next && h("a", { href: href(next.id) }, "Next →")));
  return nodes;
}

async function contentsView() {
  return [
    course.intro && card("About this course", h("pre", { class: "guide" }, await fetchText(course.intro))),
    card("Chapters", course.chapters.map((c, i) => h("p", {}, h("a", { class: "btn-sm alt", href: href(c.id) }, `${i + 1}. ${c.title}`)))),
    course.completion && card("Course completion", h("pre", { class: "guide" }, await fetchText(course.completion)))
  ];
}

try {
  main.replaceChildren(...(await (chapter ? chapterView() : contentsView())).filter(Boolean));
} catch (error) {
  main.replaceChildren(h("p", { class: "warning" }, error.message));
}
