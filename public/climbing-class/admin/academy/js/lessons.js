"use strict";

/*
==================================================
CHAINSAW CLAY CLIMBING ACADEMY
MAIN LESSON CONTROLLER

Controls:
- Rappelling Fundamentals
- Gear & Safety
- Future Academy Courses

Each course can have its own JS controller.
All courses share the academy CSS.
==================================================
*/

import {
  initializeGearAndSafety
} from "../gear-and-safety/gear-and-safety-lessons.js";

// ==================================================
// CONFIGURATION
// ==================================================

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
    controller: initializeGearAndSafety
  }

};

// ==================================================
// HELPERS
// ==================================================

const $ = id => document.getElementById(id);

const params = new URLSearchParams(
  window.location.search
);

function createElement(
  tag,
  className = "",
  text = ""
) {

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

  if (
    content === undefined ||
    content === null ||
    content === "" ||
    (Array.isArray(content) && !content.length)
  ) {
    return;
  }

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

// ==================================================
// COURSE DETECTION
// ==================================================

function getCourseId() {

  const requested = params.get("course");

  if (requested && COURSES[requested]) {
    return requested;
  }

  const pathname = window.location.pathname;

  if (pathname.includes("/gear-and-safety/")) {
    return "gear-and-safety";
  }

  if (pathname.includes("/rappelling/")) {
    return "rappelling";
  }

  return null;
}

function getCourse() {

  const id = getCourseId();

  return id ? COURSES[id] : null;
}

// ==================================================
// COURSE INDEX
// ==================================================

function renderCourseIndex(course) {

  const container = $("lessonList");

  if (!container || !course.lessons) {
    return;
  }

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

      createElement(
        "h3",
        "",
        title
      ),

      createElement(
        "span",
        "lesson-arrow",
        "Open Lesson →"
      )

    );

    container.append(link);

  });
}

// ==================================================
// LOAD LESSON JSON
// ==================================================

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

// ==================================================
// LESSON CONTENT
// ==================================================

function renderLesson(data, course, lessonId) {

  const container = $("lessonContent");

  if (!container) {
    return;
  }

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

  // LEARNING OBJECTIVES

  renderSection(
    container,
    "Learning Objectives",
    data.objectives
  );

  // LESSON INFORMATION

  if (Array.isArray(data.sections)) {

    data.sections.forEach(item => {

      renderSection(
        container,
        item.heading || "Lesson Topic",
        item.content || ""
      );

    });

  }

  // EQUIPMENT

  renderSection(
    container,
    "Required Equipment",
    data.equipment
  );

  // INSTRUCTOR MATERIAL

  renderSection(
    container,
    "Instructor Demonstration",
    data.instructor_demonstration
  );

  // STUDENT ACTIVITIES

  renderSection(
    container,
    "Student Activities",
    data.student_activities
  );

  // EVALUATION

  if (data.evaluation) {

    renderSection(
      container,
      "Evaluation Requirements",
      data.evaluation.passing_requirements
    );

  }

  // EVALUATION CATEGORIES

  if (Array.isArray(data.evaluation_categories)) {

    data.evaluation_categories.forEach(category => {

      renderSection(
        container,
        category.category || "Evaluation",
        category.criteria
      );

    });

  }

  // GRADING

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

  // CONTINUING EDUCATION

  if (data.continuing_education) {

    renderSection(
      container,
      "Continuing Education",
      data.continuing_education.recommended_topics
    );

  }

  // RELATED COURSE

  if (
    data.related_course &&
    data.related_course.url
  ) {

    const section = createElement(
      "section",
      "lesson-section"
    );

    section.append(
      createElement("h2", "", "Related Course")
    );

    const link = createElement(
      "a",
      "resource-btn",
      data.related_course.title || "View Course"
    );

    link.href = data.related_course.url;

    section.append(link);

    container.append(section);

  }

  // SAFETY NOTICE

  renderSection(
    container,
    "Safety Notice",
    data.safety_note
  );

  // NAVIGATION

  renderNavigation(course, lessonId);
}

// ==================================================
// PREVIOUS / NEXT NAVIGATION
// ==================================================

function renderNavigation(course, lessonId) {

  const container = $("lessonNavigation");

  if (!container) {
    return;
  }

  container.replaceChildren();

  const index = course.lessons.findIndex(
    ([id]) => id === lessonId
  );

  if (index === -1) {
    return;
  }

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

  // PREVIOUS

  if (index > 0) {

    container.append(
      makeLink(
        "← Previous Lesson",
        course.lessons[index - 1][0]
      )
    );

  }

  // COURSE HOME

  const home = createElement(
    "a",
    "nav-btn",
    "Course Home"
  );

  home.href = `${course.path}/index.html`;

  container.append(home);

  // NEXT

  if (index < course.lessons.length - 1) {

    container.append(
      makeLink(
        "Next Lesson →",
        course.lessons[index + 1][0]
      )
    );

  }
}

// ==================================================
// Rappelling CONTROLLER
// ==================================================

async function initializeRappelling(course) {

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

    console.error(
      "Rappelling Lesson Error:",
      error
    );

    $("lessonContent").textContent =
      error.message;

  }
}

// ==================================================
// MAIN ACADEMY CONTROLLER
// ==================================================

async function initializeLessons() {

  const courseId = getCourseId();

  const course = getCourse();

  if (!course) {

    const container =
      $("lessonContent") ||
      $("lessonList");

    if (container) {
      container.textContent =
        "Select an academy course.";
    }

    return;
  }

  switch (courseId) {

    case "rappelling":

      await initializeRappelling(course);

      break;

    case "gear-and-safety":

      await initializeGearAndSafety();

      break;

    default:

      console.warn(
        "Unknown academy course:",
        courseId
      );

  }
}

// ==================================================
// START
// ==================================================

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initializeLessons,
    { once: true }
  );

} else {

  initializeLessons();

}
