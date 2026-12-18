"use strict";

/*
==================================================
CHAINSAW CLAY CLIMBING ACADEMY
MAIN LESSON CONTROLLER

Loads individual academy course controllers.
==================================================
*/

import {
  initializeRappelling
} from "/climbing-class/admin/academy/rappelling/lesson-plan/js/rappelling-lessons.js";

import {
  initializeGearAndSafety
} from "/climbing-class/admin/academy/gear-and-safety/js/gear-and-safety-lessons.js";

const ACADEMY = "/climbing-class/admin/academy";

const COURSES = {
  rappelling: {
    title: "Rappelling Fundamentals",
    path: `${ACADEMY}/rappelling/lesson-plan`,
    initialize: initializeRappelling
  },

  "gear-and-safety": {
    title: "Tree Work Safety & Equipment",
    path: `${ACADEMY}/gear-and-safety/lesson-plan`,
    initialize: initializeGearAndSafety
  }
};

const params = new URLSearchParams(window.location.search);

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

async function initializeAcademy() {
  const courseId = getCourseId();

  if (!courseId) {
    console.warn("No academy course selected.");
    return;
  }

  const course = COURSES[courseId];

  try {
    await course.initialize();
  } catch (error) {
    console.error(
      `Unable to initialize ${course.title}:`,
      error
    );

    const container =
      document.getElementById("lessonContent") ||
      document.getElementById("lessonList");

    if (container) {
      container.textContent =
        "Unable to load course. Please try again.";
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeAcademy,
    { once: true }
  );
} else {
  initializeAcademy();
}
