import { h, api, form } from "./portal-ui.js";

const main = document.querySelector("main");

const contact = [
  ["fullName", "Full name", "text", { required: true, autocomplete: "name" }],
  ["email", "Email", "email", { required: true, autocomplete: "email" }],
  ["phone", "Phone", "tel", { required: true, autocomplete: "tel" }],
  ["address", "Address", "text", { autocomplete: "street-address" }]
];

const APPLICATIONS = [
  ["staff_application", "Apply: Tree Crew", "Send application", [
    ...contact,
    ["birthDate", "Birth date", "date", { required: true }],
    ["driversLicense", "Driver's license (yes / no)"],
    ["cdl", "CDL (yes / no)"],
    ["yearsExperience", "Years of tree work"],
    ["climbingExperience", "Climbing experience", "textarea"],
    ["riggingExperience", "Rigging experience", "textarea"],
    ["craneExperience", "Crane experience", "textarea"],
    ["chainsawExperience", "Chainsaw experience", "textarea"],
    ["desiredPay", "Desired pay"],
    ["availableStartDate", "Available start date", "date"],
    ["workHistory", "Work history", "textarea"],
    ["whyHire", "Why should we hire you?", "textarea", { required: true }]
  ]],
  ["sales_application", "Apply: Sales Team", "Send application", [
    ...contact,
    ["city", "City"],
    ["state", "State"],
    ["experienceYears", "Years in sales"],
    ["industryExperience", "Tree or home service experience", "textarea"],
    ["salesHistory", "Sales history", "textarea"],
    ["largestSale", "Largest sale"],
    ["desiredPay", "Desired pay"],
    ["availableStartDate", "Available start date", "date"],
    ["whyHire", "Why should we hire you?", "textarea", { required: true }]
  ]],
  ["new_hire_packet", "Already Hired? New Hire Packet", "Send packet", [
    ...contact,
    ["emergencyContact", "Emergency contact", "text", { required: true }],
    ["emergencyPhone", "Emergency phone", "tel", { required: true }],
    ["hireDate", "Start date", "date"],
    ["paymentMethod", "Payment method", "select", { options: [["Zelle", "Zelle"], ["Cash App", "Cash App"], ["Venmo", "Venmo"], ["Check", "Check"]] }],
    ["zelleEmail", "Zelle email or phone"],
    ["cashApp", "Cash App tag"],
    ["venmo", "Venmo name"],
    ["shirtSize", "Shirt size"],
    ["bootSize", "Boot size"]
  ]]
];

main.replaceChildren(...APPLICATIONS.map(([formType, title, submit, fields]) =>
  h("details", { class: "card" },
    h("summary", {}, title),
    form(fields, submit, async (body, node) => {
      const result = await api("/forms", { method: "POST", body: { ...body, formType } });
      if (result.success === false) throw new Error(result.error || "Could not send. Please try again.");
      node.replaceWith(h("p", { class: "warning" }, "Thank you! Clay received it and will be in touch."));
    }))));
