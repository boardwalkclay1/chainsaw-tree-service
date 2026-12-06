import {
  submitForm
}
from "./forms-worker.js";

export function renderSalesApplicationForm(
  container
){

  container.innerHTML = `

  <form
  id="sales-application-form"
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
    type="text"
    name="city"
    placeholder="City">

    <input
    type="text"
    name="state"
    placeholder="State">

    <select
    name="experienceYears">

      <option value="">
      Years Of Sales Experience
      </option>

      <option>None</option>
      <option>1-2 Years</option>
      <option>3-5 Years</option>
      <option>5+ Years</option>

    </select>

    <select
    name="industryExperience">

      <option value="">
      Sales Background
      </option>

      <option>Tree Service</option>

      <option>Roofing</option>

      <option>Landscaping</option>

      <option>Construction</option>

      <option>Insurance</option>

      <option>Solar</option>

      <option>Door To Door</option>

      <option>Other</option>

    </select>

    <textarea
    name="salesHistory"
    rows="5"
    placeholder="Describe Your Sales Experience">

    </textarea>

    <textarea
    name="largestSale"
    rows="3"
    placeholder="Largest Sale You Have Closed">

    </textarea>

    <input
    type="number"
    name="desiredPay"
    placeholder="Desired Annual Income">

    <input
    type="date"
    name="availableStartDate">

    <textarea
    name="whyHire"
    rows="6"
    placeholder="Why Should We Hire You?">

    </textarea>

    <input
    type="hidden"
    name="formType"
    value="sales_application">

    <input
    type="text"
    name="website"
    style="display:none">

    <button
    type="submit">

      Apply For Sales

    </button>

  </form>

  `;

  const form =

  container.querySelector(
    "#sales-application-form"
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
