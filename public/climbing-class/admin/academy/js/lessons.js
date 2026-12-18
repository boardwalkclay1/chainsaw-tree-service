"use strict";

/*
=========================================
CHAINSAW CLAY CLIMBING ACADEMY
MAIN LESSON CONTROLLER
=========================================
*/

const ACADEMY = "/climbing-class/admin/academy";

const COURSES = {
  rappelling: {
    title: "Rappelling Fundamentals",
    path: `${ACADEMY}/rappelling/lesson-plan`,
    lessons: [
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
    ]
  },

  "gear-and-safety": {
    title: "Tree Work Safety & Equipment",
    path: `${ACADEMY}/gear-and-safety/lesson-plan`,
    lessons: [
      ["01-fall-prevention", "Fall Prevention"],
      ["02-rappelling-equipment", "Rappelling Equipment"],
      ["03-chainsaw-anatomy", "Chainsaw Anatomy"],
      ["04-bars-and-chains", "Chainsaw Bars & Chains"],
      ["05-chainsaw-maintenance", "Chainsaw Maintenance"],
      ["06-chainsaw-safety", "Chainsaw Safety"],
      ["07-chain-sharpening-introduction", "Chain Sharpening"],
      ["08-ropes-and-lifelines", "Ropes & Lifelines"],
      ["09-carabiners-and-connectors", "Carabiners & Connectors"],
      ["10-osha-tree-work-safety", "OSHA Tree Work Safety"],
      ["11-hard-hats-and-ppe", "Hard Hats & PPE"],
      ["12-falling-limbs", "Falling Limbs"],
      ["13-jobsite-distractions", "Jobsite Distractions"],
      ["14-final-evaluation", "Final Evaluation"],
      ["15-safety-review", "Safety Review"]
    ]
  }
};

const $ = id => document.getElementById(id);
const params = new URLSearchParams(window.location.search);

function getCourseId() {
  const requested = params.get("course");

  if (requested && COURSES[requested]) {
    return requested;
  }

  const path = window.location.pathname;

  if (path.includes("/gear-and-safety/")) {
    return "gear-and-safety";
  }

  if (path.includes("/rappelling/")) {
    return "rappelling";
  }

  return null;
}

function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function renderSection(parent, title, content) {
  if (!content || (Array.isArray(content) && !content.length)) {
    return;
  }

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

function lessonUrl(courseId, lessonId) {
  return (
    `${COURSES[courseId].path}/pages/lesson.html` +
    `?course=${encodeURIComponent(courseId)}` +
    `&lesson=${encodeURIComponent(lessonId)}`
  );
}

function renderIndex(courseId) {
  const container = $("lessonList");
  if (!container) return;

  const course = COURSES[courseId];
  container.replaceChildren();

  course.lessons.forEach(([id, title], index) => {
    const link = element("a", "lesson-card");

    link.href = lessonUrl(courseId, id);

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

async function loadLesson(courseId, lessonId) {
  const course = COURSES[courseId];

  if (!course.lessons.some(([id]) => id === lessonId)) {
    throw new Error("Lesson not found.");
  }

  const response = await fetch(
    `${course.path}/data/${lessonId}.json`,
    { cache: "no-cache" }
  );

  if (!response.ok) {
    throw new Error(
      `Lesson JSON unavailable (${response.status}).`
    );
  }

  const data = await response.json();

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid lesson JSON.");
  }

  return data;
}

function renderLesson(data) {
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
        category.category || "Evaluation",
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

  if (data.related_course && data.related_course.url) {
    const section = element("section", "lesson-section");

    section.append(
      element("h2", "", "Related Course")
    );

    const link = element(
      "a",
      "resource-btn",
      data.related_course.title || "View Course"
    );

    link.href = data.related_course.url;
    section.append(link);
    container.append(section);
  }

  renderSection(container, "Safety Notice", data.safety_note);
}

function renderNavigation(courseId, lessonId) {
  const container = $("lessonNavigation");
  if (!container) return;

  const course = COURSES[courseId];

  const index = course.lessons.findIndex(
    ([id]) => id === lessonId
  );

  container.replaceChildren();

  if (index === -1) return;

  function makeLink(label, id) {
    const link = element("a", "nav-btn", label);
    link.href = lessonUrl(courseId, id);
    return link;
  }

  if (index > 0) {
    container.append(
      makeLink("← Previous Lesson", course.lessons[index - 1][0])
    );
  }

  const home = element("a", "nav-btn", "Course Home");
  home.href = `${course.path}/index.html`;
  container.append(home);

  if (index < course.lessons.length - 1) {
    container.append(
      makeLink("Next Lesson →", course.lessons[index + 1][0])
    );
  }
}

async function initializeLessons() {
  const courseId = getCourseId();

  if (!courseId) {
    console.error("No valid academy course selected.");
    return;
  }

  const course = COURSES[courseId];
  const title = $("courseTitle");

  if (title) {
    title.textContent = course.title;
  }

  renderIndex(courseId);

  const lessonId = params.get("lesson");

  if (!lessonId || !$("lessonContent")) {
    return;
  }

  try {
    const data = await loadLesson(courseId, lessonId);

    renderLesson(data);
    renderNavigation(courseId, lessonId);
  } catch (error) {
    console.error("Lesson loading error:", error);

    $("lessonContent").replaceChildren(
      element("p", "", error.message)
    );
  }
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeLessons,
    { once: true }
  );
} else {
  initializeLessons();
}
