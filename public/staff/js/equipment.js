/*
=================================================
CHAINSAW CLAY
STAFF EQUIPMENT
=================================================
*/

import {
  api,
  post,
  list,
  el,
  render,
  heading,
  field,
  wire,
  run,
  text
} from "./core.js";

/*
=================================================
LOAD EQUIPMENT
=================================================
*/

export async function loadEquipment() {

  const rows = list(
    await api("/staff/equipment")
  );

  render(
    "equipmentList",
    rows,
    (card, row) => {

      heading(
        card,
        row.equipment_name
      );

      field(
        card,
        "Status",
        row.status
      );

      field(
        card,
        "Equipment ID",
        row.id
      );

    }
  );

  const select = el("equipmentSelect");

  if (select) {

    select.replaceChildren(
      new Option("Select Equipment", "")
    );

    rows.forEach(row => {

      select.add(
        new Option(
          row.equipment_name || row.id,
          row.id
        )
      );

    });

  }

  return rows;
}

/*
=================================================
SUBMIT EQUIPMENT REPORT
=================================================
*/

el("equipmentReportForm")?.addEventListener(
  "submit",
  async event => {

    event.preventDefault();

    const button = el(
      "submitEquipmentReport"
    );

    if (button) {
      button.disabled = true;
    }

    try {

      await post(
        "/staff/equipment-reports",
        {
          equipment_id:
            el("equipmentSelect").value,

          issue_type:
            el("issueType").value,

          description:
            el("issueDescription").value.trim()
        }
      );

      event.target.reset();

      text(
        "equipmentStatus",
        "Equipment report submitted."
      );

    } catch (error) {

      console.error(error);

      text(
        "equipmentStatus",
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
REFRESH EQUIPMENT
=================================================
*/

wire(
  "refreshEquipment",
  () => run(
    "equipmentStatus",
    loadEquipment
  )
);

/*
=================================================
INITIAL LOAD
=================================================
*/

run(
  "equipmentStatus",
  loadEquipment
);
