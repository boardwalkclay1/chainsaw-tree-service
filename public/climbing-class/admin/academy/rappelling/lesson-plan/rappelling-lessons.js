"use strict";

/*
==================================================
CHAINSAW CLAY CLIMBING ACADEMY
RAPPELLING LESSON CONTROLLER
==================================================
*/

const BASE = "/climbing-class/admin/academy/rappelling/lesson-plan";

const LESSONS = [
  ["01-introduction", "Introduction to Rappelling"],
  ["02-throwball", "Throwball & Throwline"],
  ["03-harnesses", "Climbing Harnesses"],
  ["04-lifeline", "Your Lifeline"],
  ["05-carabiners", "Carabiners & Connections"],
  ["06-bowline", "The Bowline Knot"],
  ["07-blakes-hitch", "Blake's Hitch"],
  ["08-friction", "Friction & Knot Dressing"],
  ["09-body-position", "Body Position & Center of Gravity"],
  ["10-descent", "Controlled Descent"],
  ["11-evaluation", "Final Evaluation"]
];

const COURSE_ID = "rappelling";

const $ = id => document.getElementById(id);

function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function renderSection(parent, title, content) {
  if (!content) return;

  const section = element("section", "lesson-section");
  section.append(element("h2", "", title));

  if (Array.isArray(content)) {
    const list = document.createElement("ul");

    content.forEach(item => {
      list.append(element("li", "", String(item)));
    });

    section.append(list);
  } else {
    section.append(element("p", "", String(content)));
  }

  parent.append(section);
}

export function getRappellingCourse() {
  return {
    id: COURSE_ID,
    title: "Rappelling Fundamentals",
    path: BASE,
    lessons: LESSONS
  };
}

export async function loadRappellingLesson(lessonId) {
  if (!LESSONS.some(([id]) => id === lessonId)) {
    throw new Error("Lesson not found.");
  }

  const response = await fetch(
    `${BASE}/data/${lessonId}.json`
  );

  if (!response.ok) {
    throw new Error(
      `Unable to load lesson (${response.status}).`
    );
  }

  const data = await response.json();

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid lesson JSON.");
  }

  return data;
}

export function renderRappellingIndex() {
  const container = $("lessonList");
  if (!container) return;

  container.replaceChildren();

  LESSONS.forEach(([id, title], index) => {
    const link = element("a", "lesson-card");

    link.href =
      `${BASE}/pages/lesson.html` +
      `?course=${COURSE_ID}` +
      `&lesson=${encodeURIComponent(id)}`;

    link.append(
      element(
        "span",
        "lesson-number",
        `LESSON ${String(index + 1).padStart(2, "0")}`
      ),
      element("h3", "", title),
      element("span", "lesson-arrow", "Open Lesson →")
    );

    container.append(link);
  });
}

export function renderRappellingLesson(data) {
  const container = $("lessonContent");
  if (!container) return;

  container.replaceChildren();

  document.title =
    `${data.title} | Chainsaw Clay Climbing Academy`;

  const header = element("header", "lesson-header");

  header.append(
    element("span", "lesson-category", data.category || ""),
    element("h1", "", data.title || "Lesson"),
    element("p", "", data.description || "")
  );

  container.append(header);

  renderSection(container, "Learning Objectives", data.objectives);

  if (Array.isArray(data.sections)) {
    data.sections.forEach(item => {
      renderSection(
        container,
        item.heading || "Lesson Topic",
        item.content || ""
      );
    });
  }

  renderSection(container, "Required Equipment", data.equipment);

  renderSection(
    container,
    "Instructor Demonstration",
    data.instructor_demonstration
  );

  renderSection(
    container,
    "Student Activities",
    data.student_activities
  );

  if (data.evaluation) {
    renderSection(
      container,
      "Evaluation Requirements",
      data.evaluation.passing_requirements
    );
  }

  if (Array.isArray(data.evaluation_categories)) {
    data.evaluation_categories.forEach(category => {
      renderSection(
        container,
        category.category,
        category.criteria
      );
    });
  }

  if (data.grading) {
    renderSection(
      container,
      "Completion Requirements",
      data.grading.completion_requirements
    );

    renderSection(
      container,
      "Reassessment",
      data.grading.reassessment
    );
  }

  if (data.safety_note) {
    renderSection(
      container,
      "Safety Notice",
      data.safety_note
    );
  }
}

export function renderRappellingNavigation(lessonId) {
  const container = $("lessonNavigation");
  if (!container) return;

  container.replaceChildren();

  const index = LESSONS.findIndex(
    ([id]) => id === lessonId
  );

  if (index === -1) return;

  const makeLink = (label, id) => {
    const link = element("a", "nav-btn", label);

    link.href =
      `${BASE}/pages/lesson.html` +
      `?course=${COURSE_ID}` +
      `&lesson=${encodeURIComponent(id)}`;

    return link;
  };

  if (index > 0) {
    container.append(
      makeLink("← Previous Lesson", LESSONS[index - 1][0])
    );
  }

  const home = element("a", "nav-btn", "Course Home");
  home.href = `${BASE}/index.html`;
  container.append(home);

  if (index < LESSONS.length - 1) {
    container.append(
      makeLink("Next Lesson →", LESSONS[index + 1][0])
    );
  }
}

export async function initializeRappelling() {
  const title = $("courseTitle");

  if (title) {
    title.textContent = "Rappelling Fundamentals";
  }

  renderRappellingIndex();

  const params = new URLSearchParams(window.location.search);
  const lessonId = params.get("lesson");

  if (!lessonId || !$("lessonContent")) return;

  try {
    const data = await loadRappellingLesson(lessonId);

    renderRappellingLesson(data);
    renderRappellingNavigation(lessonId);

  } catch (error) {
    console.error("Rappelling:", error);
    $("lessonContent").textContent = error.message;
  }
}
