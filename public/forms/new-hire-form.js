import {
  submitForm
}
from "./forms-worker.js";

export function renderNewHireForm(
  container
){

  container.innerHTML = `

  <form
  id="new-hire-form"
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

    <input
    type="text"
    name="address"
    placeholder="Address"
    required>

    <input
    type="text"
    name="emergencyContact"
    placeholder="Emergency Contact">

    <input
    type="tel"
    name="emergencyPhone"
    placeholder="Emergency Contact Phone">

    <input
    type="date"
    name="hireDate">

    <select
    name="paymentMethod">

      <option>
      Zelle
      </option>

      <option>
      Cash App
      </option>

      <option>
      Venmo
      </option>

      <option>
      Check
      </option>

    </select>

    <input
    type="text"
    name="zelleEmail"
    placeholder="Zelle Email">

    <input
    type="text"
    name="cashApp"
    placeholder="Cash App Username">

    <input
    type="text"
    name="venmo"
    placeholder="Venmo Username">

    <input
    type="text"
    name="shirtSize"
    placeholder="Shirt Size">

    <input
    type="text"
    name="bootSize"
    placeholder="Boot Size">

    <input
    type="hidden"
    name="formType"
    value="new_hire_packet">

    <input
    type="text"
    name="website"
    style="display:none">

    <button
    type="submit">

      Submit Hiring Packet

    </button>

  </form>

  `;

  const form =

  container.querySelector(
    "#new-hire-form"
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
        "Information Submitted"

      });

    }
  );

}
