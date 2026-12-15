"use strict";

/*
==================================================
CHAINSAW CLAY CLIMBING ACADEMY
GEAR & SAFETY LESSON CONTROLLER

Loads all 15 Gear & Safety JSON lessons.

The main academy lessons.js can call this module.
==================================================
*/

const BASE =
  "/climbing-class/admin/academy/gear-and-safety";

const LESSON_PATH = `${BASE}/lesson-plan`;

const LESSONS = [
  ["01-fall-prevention", "Fall Prevention"],
  ["02-rappelling-equipment", "Rappelling Equipment"],
  ["03-chainsaw-anatomy", "Chainsaw Anatomy"],
  ["04-bars-and-chains", "Chainsaw Bars & Chains"],
  ["05-chainsaw-maintenance", "Chainsaw Maintenance"],
  ["06-chainsaw-safety", "Chainsaw Safety"],
  ["07-chain-sharpening-introduction", "Chain Sharpening Introduction"],
  ["08-ropes-and-lifelines", "Ropes & Lifelines"],
  ["09-carabiners-and-connectors", "Carabiners & Connectors"],
  ["10-osha-tree-work-safety", "OSHA Tree Work Safety"],
  ["11-hard-hats-and-ppe", "Hard Hats & PPE"],
  ["12-falling-limbs", "Falling Limbs"],
  ["13-jobsite-distractions", "Jobsite Distractions"],
  ["14-final-evaluation", "Final Evaluation"],
  ["15-safety-review", "Safety Review"]
];

const $ = id => document.getElementById(id);

const params = new URLSearchParams(window.location.search);

const COURSE_ID = "gear-and-safety";

/*
==================================================
ELEMENT HELPERS
==================================================
*/

function element(tag, className = "", text = "") {
  const node = document.createElement(tag);

  if (className) {
    node.className = className;
  }

  node.textContent = text;

  return node;
}

function renderList(parent, items) {
  if (!Array.isArray(items) || !items.length) return;

  const list = document.createElement("ul");

  items.forEach(item => {
    list.append(
      element("li", "", String(item))
    );
  });

  parent.append(list);
}

function renderSection(parent, title, content) {
  if (!content) return;

  const section = element("section", "lesson-section");

  section.append(
    element("h2", "", title)
  );

  if (Array.isArray(content)) {
    renderList(section, content);
  } else {
    section.append(
      element("p", "", String(content))
    );
  }

  parent.append(section);
}

/*
==================================================
COURSE INFORMATION
==================================================
*/

export function getGearAndSafetyCourse() {
  return {
    id: COURSE_ID,
    title: "Tree Work Safety & Equipment",
    path: LESSON_PATH,
    lessons: LESSONS
  };
}

/*
==================================================
LOAD LESSON JSON
==================================================
*/

export async function loadGearAndSafetyLesson(lessonId) {
  const exists = LESSONS.some(
    ([id]) => id === lessonId
  );

  if (!exists) {
    throw new Error("Lesson not found.");
  }

  const response = await fetch(
    `${LESSON_PATH}/data/${lessonId}.json`
  );

  if (!response.ok) {
    throw new Error(
      `Unable to load lesson (${response.status}).`
    );
  }

  const data = await response.json();

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error("Invalid lesson JSON.");
  }

  return data;
}

/*
==================================================
COURSE INDEX
==================================================
*/

export function renderGearAndSafetyIndex() {
  const container = $("lessonList");

  if (!container) return;

  container.replaceChildren();

  LESSONS.forEach(([id, title], index) => {
    const link = element("a", "lesson-card");

    link.href =
      `${LESSON_PATH}/pages/lesson.html` +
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

/*
==================================================
RENDER LESSON CONTENT
==================================================
*/

export function renderGearAndSafetyLesson(data) {
  const container = $("lessonContent");

  if (!container) return;

  container.replaceChildren();

  document.title =
    `${data.title} | Chainsaw Clay Climbing Academy`;

  const header = element("header", "lesson-header");

  header.append(
    element(
      "span",
      "lesson-category",
      data.category || ""
    ),
    element(
      "h1",
      "",
      data.title || "Lesson"
    ),
    element(
      "p",
      "",
      data.description || ""
    )
  );

  container.append(header);

  renderSection(
    container,
    "Learning Objectives",
    data.objectives
  );

  if (Array.isArray(data.sections)) {
    data.sections.forEach(item => {
      renderSection(
        container,
        item.heading || "Lesson Topic",
        item.content || ""
      );
    });
  }

  renderSection(
    container,
    "Required Equipment",
    data.equipment
  );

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

  if (data.continuing_education) {
    renderSection(
      container,
      "Continuing Education",
      data.continuing_education.recommended_topics
    );
  }

  if (data.safety_note) {
    renderSection(
      container,
      "Safety Notice",
      data.safety_note
    );
  }

  if (data.related_course) {
    const section = element(
      "section",
      "lesson-section"
    );

    section.append(
      element("h2", "", "Related Course")
    );

    const link = element(
      "a",
      "resource-btn",
      data.related_course.title
    );

    link.href = data.related_course.url;

    section.append(link);
    container.append(section);
  }
}

/*
==================================================
LESSON NAVIGATION
==================================================
*/

export function renderGearAndSafetyNavigation(lessonId) {
  const container = $("lessonNavigation");

  if (!container) return;

  container.replaceChildren();

  const index = LESSONS.findIndex(
    ([id]) => id === lessonId
  );

  function makeLink(label, id) {
    const link = element("a", "nav-btn", label);

    link.href =
      `${LESSON_PATH}/pages/lesson.html` +
      `?course=${COURSE_ID}` +
      `&lesson=${encodeURIComponent(id)}`;

    return link;
  }

  if (index > 0) {
    container.append(
      makeLink(
        "← Previous Lesson",
        LESSONS[index - 1][0]
      )
    );
  }

  const home = element(
    "a",
    "nav-btn",
    "Course Home"
  );

  home.href = `${LESSON_PATH}/index.html`;

  container.append(home);

  if (index >= 0 && index < LESSONS.length - 1) {
    container.append(
      makeLink(
        "Next Lesson →",
        LESSONS[index + 1][0]
      )
    );
  }
}

/*
==================================================
INITIALIZE GEAR & SAFETY
==================================================
*/

export async function initializeGearAndSafety() {
  const courseTitle = $("courseTitle");

  if (courseTitle) {
    courseTitle.textContent =
      "Tree Work Safety & Equipment";
  }

  renderGearAndSafetyIndex();

  const lessonId = params.get("lesson");

  if (!lessonId || !$("lessonContent")) {
    return;
  }

  try {
    const data = await loadGearAndSafetyLesson(
      lessonId
    );

    renderGearAndSafetyLesson(data);

    renderGearAndSafetyNavigation(lessonId);

  } catch (error) {
    console.error("Gear & Safety:", error);

    $("lessonContent").textContent =
      error.message;
  }
}
