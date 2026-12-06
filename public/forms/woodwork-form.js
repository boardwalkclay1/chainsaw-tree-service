import {
  submitForm
}
from "./forms-worker.js";

export function renderWoodworkForm(
  container
) {

  container.innerHTML = `

    <form
    id="woodwork-form"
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
      placeholder="Phone Number"
      required>

      <select
      name="projectType"
      required>

        <option value="">
        Project Type
        </option>

        <option>
        Dining Table
        </option>

        <option>
        Coffee Table
        </option>

        <option>
        Desk
        </option>

        <option>
        Bench
        </option>

        <option>
        Departure Station™
        </option>

        <option>
        Custom Project
        </option>

      </select>

      <select
      name="budget">

        <option>
        Under $1,000
        </option>

        <option>
        $1,000-$2,500
        </option>

        <option>
        $2,500-$5,000
        </option>

        <option>
        $5,000+
        </option>

      </select>

      <textarea
      name="projectDescription"
      rows="8"
      placeholder="Describe Your Project"
      required>

      </textarea>

      <input
      type="hidden"
      name="formType"
      value="woodwork">

      <input
      type="text"
      name="website"
      style="display:none">

      <button
      type="submit">

        Request Commission

      </button>

    </form>

  `;

  const form =
  container.querySelector(
    "#woodwork-form"
  );

  form.addEventListener(
    "submit",
    event => {

      event.preventDefault();

      submitForm({

        form,

        endpoint:
        "/api/woodwork/commission",

        successMessage:
        "Commission Request Submitted"

      });

    }
  );

}
