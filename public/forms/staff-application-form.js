import {
  submitForm
}
from "./forms-worker.js";

export function renderStaffApplicationForm(
  container
){

  container.innerHTML = `

  <form
  id="staff-application-form"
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
    placeholder="Address"
    required>

    <input
    type="date"
    name="birthDate">

    <input
    type="text"
    name="driversLicense"
    placeholder="Driver License Number">

    <select
    name="cdl">

      <option value="">
      CDL
      </option>

      <option>Yes</option>

      <option>No</option>

    </select>

    <select
    name="yearsExperience">

      <option value="">
      Tree Experience
      </option>

      <option>None</option>

      <option>1-2 Years</option>

      <option>3-5 Years</option>

      <option>5-10 Years</option>

      <option>10+ Years</option>

    </select>

    <select
    name="climbingExperience">

      <option value="">
      Climbing Experience
      </option>

      <option>None</option>

      <option>Basic</option>

      <option>Intermediate</option>

      <option>Advanced</option>

      <option>Production Climber</option>

    </select>

    <select
    name="riggingExperience">

      <option value="">
      Rigging Experience
      </option>

      <option>None</option>

      <option>Basic</option>

      <option>Intermediate</option>

      <option>Advanced</option>

    </select>

    <select
    name="craneExperience">

      <option value="">
      Crane Experience
      </option>

      <option>Yes</option>

      <option>No</option>

    </select>

    <select
    name="chainsawExperience">

      <option value="">
      Chainsaw Experience
      </option>

      <option>None</option>

      <option>Basic</option>

      <option>Intermediate</option>

      <option>Advanced</option>

    </select>

    <input
    type="number"
    name="desiredPay"
    placeholder="Desired Pay">

    <input
    type="date"
    name="availableStartDate">

    <textarea
    name="workHistory"
    rows="6"
    placeholder="Previous Tree Work Experience">

    </textarea>

    <textarea
    name="whyHire"
    rows="6"
    placeholder="Why Should We Hire You?">

    </textarea>

    <input
    type="hidden"
    name="formType"
    value="staff_application">

    <input
    type="text"
    name="website"
    style="display:none">

    <button
    type="submit">

      Apply For Employment

    </button>

  </form>

  `;

  const form =

  container.querySelector(
    "#staff-application-form"
  );

  form.addEventListener(
    "submit",
    async event => {

      event.preventDefault();

      await submitForm({

        form,

        endpoint:
        "/api/forms",

        successMessage:
        "Application Submitted"

      });

    }
  );

}
