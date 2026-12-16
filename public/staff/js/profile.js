/*
=================================================
CHAINSAW CLAY
STAFF PROFILE
=================================================
*/

import {
  api,
  patch,
  el,
  text,
  wire,
  run
} from "./core.js";

/*
=================================================
LOAD PROFILE
=================================================
*/

export async function loadProfile() {

  const profile = await api(
    "/staff/profile"
  );

  text(
    "profileId",
    profile.id
  );

  text(
    "profileName",
    profile.name
  );

  text(
    "profileRole",
    profile.role
  );

  text(
    "profileEmploymentStatus",
    profile.status
  );

  text(
    "profileEmail",
    profile.email
  );

  text(
    "profilePhone",
    profile.phone
  );

  if (el("editPhone")) {
    el("editPhone").value =
      profile.phone || "";
  }

  if (el("editEmail")) {
    el("editEmail").value =
      profile.email || "";
  }

  if (el("editAddress")) {
    el("editAddress").value =
      profile.address || "";
  }

  return profile;
}

/*
=================================================
SAVE PROFILE
=================================================
*/

el("profileForm")?.addEventListener(
  "submit",
  async event => {

    event.preventDefault();

    const button = el(
      "saveProfileBtn"
    );

    const phone =
      el("editPhone").value.trim();

    const email =
      el("editEmail").value.trim();

    const address =
      el("editAddress").value.trim();

    if (button) {
      button.disabled = true;
    }

    try {

      await patch(
        "/staff/profile",
        {
          phone,
          email,
          address
        }
      );

      await loadProfile();

      text(
        "profileStatus",
        "Profile saved successfully."
      );

    } catch (error) {

      console.error(error);

      text(
        "profileStatus",
        error.message
      );

    } finally {

      if (button) {
        button.disabled = false;
      }

    }

  }
);

/*
=================================================
REFRESH PROFILE
=================================================
*/

wire(
  "refreshProfile",
  () => run(
    "profileStatus",
    loadProfile
  )
);

/*
=================================================
INITIAL LOAD
=================================================
*/

run(
  "profileStatus",
  loadProfile
);
