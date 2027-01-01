/* Connects the public signup, waiver, commission and calendar pages to the admin dashboard. */

(() => {
  const send = async (url, payload) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
      throw new Error(data.error || "Could not send. Please try again.");
    }
    return data;
  };

  const onSubmit = (form, handler) => form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button[type=submit], button:not([type])");
    if (button) button.disabled = true;
    try {
      await handler(Object.fromEntries(new FormData(form)));
    } catch (error) {
      alert(error.message);
    } finally {
      if (button) button.disabled = false;
    }
  });

  /* Waivers */
  for (const [id, type] of [["adultWaiverForm", "adult"], ["minorWaiverForm", "minor"]]) {
    const form = document.getElementById(id);
    if (!form) continue;
    const canvas = document.getElementById("signatureCanvas");
    const context = canvas.getContext("2d");
    const date = document.getElementById("signedDate");
    date.value = new Date().toLocaleDateString("en-CA");

    let drawing = false;
    let signed = false;
    /* the canvas is scaled by CSS, so map screen positions back to canvas pixels */
    const point = event => {
      const rect = canvas.getBoundingClientRect();
      return [(event.clientX - rect.left) * canvas.width / rect.width,
        (event.clientY - rect.top) * canvas.height / rect.height];
    };
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", event => {
      drawing = true;
      context.beginPath();
      context.moveTo(...point(event));
    });
    canvas.addEventListener("pointermove", event => {
      if (!drawing) return;
      context.lineWidth = 3;
      context.lineCap = "round";
      context.lineTo(...point(event));
      context.stroke();
      signed = true;
    });
    for (const name of ["pointerup", "pointerleave", "pointercancel"]) {
      canvas.addEventListener(name, () => { drawing = false; });
    }
    const clear = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      signed = false;
    };
    document.getElementById("clearSignature").addEventListener("click", clear);

    onSubmit(form, async fields => {
      if (!signed) throw new Error("Please sign before submitting.");
      await send("/api/waiver", {
        ...fields, type, signedDate: date.value, signature: canvas.toDataURL("image/png")
      });
      alert("Waiver signed and saved. Thank you!");
      form.reset();
      clear();
      date.value = new Date().toLocaleDateString("en-CA");
    });
  }

  /* Enrollment page: save the request, then continue to the waiver */
  const enroll = document.getElementById("enrollStart");
  if (enroll) {
    const select = enroll.querySelector("select[name=course]");
    const requested = new URLSearchParams(location.search).get("course");
    if (requested) {
      if (![...select.options].some(option => option.value === requested)) {
        select.add(new Option(requested.replaceAll("-", " "), requested));
      }
      select.value = requested;
    }
    onSubmit(enroll, async fields => {
      await send("/api/enroll", fields);
      location.href = "/climbing-class/public/pages/waiver.html";
    });
  }

  /* Woodwork commissions */
  const commission = document.getElementById("commissionForm");
  if (commission) {
    onSubmit(commission, async fields => {
      await send("/api/forms", { ...fields, formType: "woodwork" });
      alert("Thank you! Your request was sent.");
      commission.reset();
    });
  }
})();
