// /climbing-class/public/js/student.js

import {
    createEnrollment
} from "./api/enrollment.js";

document.addEventListener("DOMContentLoaded", () => {

    const form = document.querySelector("form");
    const courseSelect = document.getElementById("selectedCourse");

    const params = new URLSearchParams(window.location.search);
    const course = params.get("course");

    if (course && courseSelect) {
        courseSelect.value = course;
    }

    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const submitBtn = form.querySelector("button");

        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";

        const data = {
            name: form.name.value.trim(),
            email: form.email.value.trim(),
            phone: form.phone.value.trim(),
            emergency: form.emergency.value.trim(),
            course: form.course.value
        };

        try {

            const result = await createEnrollment(data);

            if (!result.success) {
                throw new Error(
                    result.message || "Enrollment failed"
                );
            }

            sessionStorage.setItem(
                "climbingStudent",
                JSON.stringify(result)
            );

            window.location.href =
                "/climbing-class/public/pages/waiver.html";

        } catch (error) {

            console.error(error);

            alert(
                error.message ||
                "Unable to submit enrollment."
            );

            submitBtn.disabled = false;
            submitBtn.textContent =
                "Continue To Waiver";
        }

    });

});
