import {
  submitForm
}
from "./forms-worker.js";

export function renderEstimateForm(
  container
) {

  container.innerHTML = `

    <form
    id="estimate-form"
    class="cc-form">

      <input
      type="text"
      name="fullName"
      placeholder="Full Name"
      required>

      <input
      type="email"
      name="email"
      placeholder="Email Address"
      required>

      <input
      type="tel"
      name="phone"
      placeholder="Phone Number"
      required>

      <input
      type="text"
      name="address"
      placeholder="Property Address"
      required>

      <select
      name="service"
      required>

        <option value="">
        Select Service
        </option>

        <option>
        Tree Removal
        </option>

        <option>
        Hazard Tree Removal
        </option>

        <option>
        Tree Pruning
        </option>

        <option>
        Storm Cleanup
        </option>

        <option>
        Grapple Truck Service
        </option>

        <option>
        Dingo Service
        </option>

      </select>

      <textarea
      name="description"
      rows="8"
      placeholder="Describe Your Project"
      required>

      </textarea>

      <input
      type="hidden"
      name="formType"
      value="estimate">

      <input
      type="text"
      name="website"
      style="display:none">

      <button
      type="submit">

        Request Estimate

      </button>

    </form>

  `;

  const form =
  container.querySelector(
    "#estimate-form"
  );

  form.addEventListener(
    "submit",
    event => {

      event.preventDefault();

      submitForm({

        form,

        endpoint:
        "/api/estimate",

        successMessage:
        "Estimate Submitted"

      });

    }
  );

}
