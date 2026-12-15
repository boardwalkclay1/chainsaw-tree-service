"use strict";

/*
=========================================
CHAINSAW CLAY CLIMBING ACADEMY
SHARED LESSON CONTROLLER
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

  "safety-equipment": {

    title: "Safety & Equipment Fundamentals",

    path: `${ACADEMY}/safety-equipment/lesson-plan`,

    lessons: [
      ["01-safety-fundamentals", "Tree Climbing Safety"],
      ["02-ppe", "Personal Protective Equipment"],
      ["03-harnesses", "Harnesses & Saddles"],
      ["04-ropes", "Climbing Ropes & Lifelines"],
      ["05-carabiners", "Carabiners & Connectors"],
      ["06-climbing-equipment", "Climbing Equipment"],
      ["07-equipment-inspection", "Equipment Inspection"],
      ["08-jobsite-hazards", "Jobsite Hazards"],
      ["09-emergency-response", "Emergency Response"],
      ["10-final-evaluation", "Final Safety Evaluation"]
    ]

  }

};

const $ = id => document.getElementById(id);

const params = new URLSearchParams(window.location.search);

/*
=========================================
COURSE DETECTION
=========================================
*/

function getCourseId() {

  const requested = params.get("course");

  if (requested && COURSES[requested]) {
    return requested;
  }

  const pathname = window.location.pathname;

  if (pathname.includes("/safety-equipment/")) {
    return "safety-equipment";
  }

  return "rappelling";

}

function getCourse() {
  return COURSES[getCourseId()];
}

/*
=========================================
ELEMENT HELPERS
=========================================
*/

function createElement(tag, className = "", text = "") {

  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  element.textContent = text;

  return element;

}

function renderList(parent, items) {

  if (!Array.isArray(items) || !items.length) {
    return;
  }

  const list = createElement("ul");

  items.forEach(item => {

    list.append(
      createElement("li", "", String(item))
    );

  });

  parent.append(list);

}

function renderSection(parent, title, content) {

  if (!content) return;

  const section = createElement(
    "section",
    "lesson-section"
  );

  section.append(
    createElement("h2", "", title)
  );

  if (Array.isArray(content)) {

    renderList(section, content);

  } else {

    section.append(
      createElement("p", "", String(content))
    );

  }

  parent.append(section);

}

/*
=========================================
COURSE INDEX
=========================================
*/

function renderCourseIndex(course) {

  const container = $("lessonList");

  if (!container) return;

  container.replaceChildren();

  const courseId = getCourseId();

  course.lessons.forEach(([id, title], index) => {

    const link = createElement(
      "a",
      "lesson-card"
    );

    link.href =
      `${course.path}/pages/lesson.html` +
      `?course=${encodeURIComponent(courseId)}` +
      `&lesson=${encodeURIComponent(id)}`;

    link.append(

      createElement(
        "span",
        "lesson-number",
        `LESSON ${String(index + 1).padStart(2, "0")}`
      ),

      createElement("h3", "", title),

      createElement(
        "span",
        "lesson-arrow",
        "Open Lesson →"
      )

    );

    container.append(link);

  });

}

/*
=========================================
LOAD LESSON JSON
=========================================
*/

async function loadLesson(course, lessonId) {

  const exists = course.lessons.some(
    ([id]) => id === lessonId
  );

  if (!exists) {
    throw new Error("Lesson not found.");
  }

  const response = await fetch(
    `${course.path}/data/${lessonId}.json`
  );

  if (!response.ok) {

    throw new Error(
      `Unable to load lesson: ${response.status}`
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
=========================================
DISPLAY LESSON
=========================================
*/

function renderLesson(data, course, lessonId) {

  const container = $("lessonContent");

  if (!container) return;

  container.replaceChildren();

  document.title =
    `${data.title} | Chainsaw Clay Climbing Academy`;

  const header = createElement(
    "header",
    "lesson-header"
  );

  header.append(

    createElement(
      "span",
      "lesson-category",
      data.category || ""
    ),

    createElement(
      "h1",
      "",
      data.title || "Lesson"
    ),

    createElement(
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
        item.heading,
        item.content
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

  if (data.safety_note) {

    renderSection(
      container,
      "Safety Notice",
      data.safety_note
    );

  }

  renderNavigation(course, lessonId);

}

/*
=========================================
LESSON NAVIGATION
=========================================
*/

function renderNavigation(course, lessonId) {

  const container = $("lessonNavigation");

  if (!container) return;

  container.replaceChildren();

  const index = course.lessons.findIndex(
    ([id]) => id === lessonId
  );

  const courseId = getCourseId();

  function makeLink(label, id) {

    const link = createElement(
      "a",
      "nav-btn",
      label
    );

    link.href =
      `${course.path}/pages/lesson.html` +
      `?course=${encodeURIComponent(courseId)}` +
      `&lesson=${encodeURIComponent(id)}`;

    return link;

  }

  if (index > 0) {

    container.append(
      makeLink(
        "← Previous Lesson",
        course.lessons[index - 1][0]
      )
    );

  }

  const home = createElement(
    "a",
    "nav-btn",
    "Course Home"
  );

  home.href = `${course.path}/index.html`;

  container.append(home);

  if (
    index >= 0 &&
    index < course.lessons.length - 1
  ) {

    container.append(
      makeLink(
        "Next Lesson →",
        course.lessons[index + 1][0]
      )
    );

  }

}

/*
=========================================
INITIALIZE
=========================================
*/

async function initializeLessons() {

  const course = getCourse();

  const title = $("courseTitle");

  if (title) {
    title.textContent = course.title;
  }

  renderCourseIndex(course);

  const lessonId = params.get("lesson");

  if (!lessonId || !$("lessonContent")) {
    return;
  }

  try {

    const data = await loadLesson(
      course,
      lessonId
    );

    renderLesson(
      data,
      course,
      lessonId
    );

  } catch (error) {

    console.error(error);

    $("lessonContent").textContent =
      error.message;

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
