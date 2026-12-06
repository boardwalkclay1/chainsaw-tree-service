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
    placeholder="Email Address"
    required>

    <input
    type="tel"
    name="phone"
    placeholder="Phone Number"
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

      <option>
      Business Owner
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
      Throwline Training
      </option>

      <option>
      Private Training
      </option>

      <option>
      Company Training
      </option>

    </select>

    <input
    type="month"
    name="preferredMonth">

    <textarea
    name="goals"
    rows="6"
    placeholder="Tell Us About Your Goals"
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

}
