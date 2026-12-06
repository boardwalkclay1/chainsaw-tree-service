import {
  submitForm
}
from "./forms-worker.js";

export function renderAcademyForm(
  container
) {

  container.innerHTML = `

    <form
    id="academy-form"
    class="cc-form">

      <input
      type="text"
      name="fullName"
      placeholder="Full Name"
      required>

      <input
      type="email"
      name="email"
      placeholder="Email"
      required>

      <input
      type="tel"
      name="phone"
      placeholder="Phone"
      required>

      <input
      type="text"
      name="city"
      placeholder="City">

      <input
      type="text"
      name="state"
      placeholder="State">

      <select
      name="experienceLevel"
      required>

        <option value="">
        Experience Level
        </option>

        <option>
        No Experience
        </option>

        <option>
        Beginner
        </option>

        <option>
        Intermediate
        </option>

        <option>
        Working Arborist
        </option>

        <option>
        Crew Leader
        </option>

      </select>

      <select
      name="trainingInterest"
      required>

        <option value="">
        Training Interest
        </option>

        <option>
        Beginner Climbing
        </option>

        <option>
        Production Climbing
        </option>

        <option>
        Rigging
        </option>

        <option>
        Private Training
        </option>

      </select>

      <textarea
      name="goals"
      rows="8"
      placeholder="Training Goals"
      required>

      </textarea>

      <input
      type="hidden"
      name="formType"
      value="academy">

      <input
      type="text"
      name="website"
      style="display:none">

      <button
      type="submit">

        Request Information

      </button>

    </form>

  `;

  const form =
  container.querySelector(
    "#academy-form"
  );

  form.addEventListener(
    "submit",
    event => {

      event.preventDefault();

      submitForm({

        form,

        endpoint:
        "/api/academy",

        successMessage:
        "Request Submitted"

      });

    }
  );

}
