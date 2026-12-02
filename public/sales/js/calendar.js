/*
=================================================
CHAINSAW CLAY
SALES CALENDAR UI
=================================================
*/

const calendarState = {

    currentDate:
        new Date(),

    events: []

};

document.addEventListener(
    "DOMContentLoaded",
    initializeCalendar
);

function initializeCalendar() {

    buildCalendar();

    bindControls();

}

function bindControls() {

    const prev =
        document.getElementById(
            "calendarPrev"
        );

    const next =
        document.getElementById(
            "calendarNext"
        );

    if (prev) {

        prev.addEventListener(
            "click",
            () => {

                calendarState.currentDate
                    .setMonth(
                        calendarState
                        .currentDate
                        .getMonth() - 1
                    );

                buildCalendar();

            }
        );

    }

    if (next) {

        next.addEventListener(
            "click",
            () => {

                calendarState.currentDate
                    .setMonth(
                        calendarState
                        .currentDate
                        .getMonth() + 1
                    );

                buildCalendar();

            }
        );

    }

}

function buildCalendar() {

    const body =
        document.getElementById(
            "calendarBody"
        );

    const monthLabel =
        document.getElementById(
            "calendarCurrentMonth"
        );

    if (!body) {

        return;

    }

    body.innerHTML = "";

    const year =
        calendarState.currentDate
            .getFullYear();

    const month =
        calendarState.currentDate
            .getMonth();

    if (monthLabel) {

        monthLabel.textContent =

            calendarState
                .currentDate
                .toLocaleDateString(
                    "en-US",
                    {
                        month: "long",
                        year: "numeric"
                    }
                );

    }

    const firstDay =
        new Date(
            year,
            month,
            1
        ).getDay();

    const daysInMonth =
        new Date(
            year,
            month + 1,
            0
        ).getDate();

    let row =
        document.createElement(
            "tr"
        );

    for (
        let i = 0;
        i < firstDay;
        i++
    ) {

        const empty =
            document.createElement(
                "td"
            );

        empty.className =
            "calendar-empty";

        row.appendChild(
            empty
        );

    }

    for (
        let day = 1;
        day <= daysInMonth;
        day++
    ) {

        const cell =
            document.createElement(
                "td"
            );

        cell.className =
            "calendar-day sales-day";

        cell.innerHTML = `

            <div class="day-number">

                ${day}

            </div>

            <div
            class="day-events">

            </div>

        `;

        cell.addEventListener(
            "click",
            () => {

                openSalesDrawer(
                    day
                );

            }
        );

        row.appendChild(
            cell
        );

        if (
            (
                firstDay + day
            ) % 7 === 0
        ) {

            body.appendChild(
                row
            );

            row =
                document.createElement(
                    "tr"
                );

        }

    }

    if (
        row.children.length
    ) {

        body.appendChild(
            row
        );

    }

}

function openSalesDrawer(
    day
) {

    const panel =
        document.getElementById(
            "selectedDayEvents"
        );

    if (!panel) {

        return;

    }

    panel.innerHTML = `

        <div class="admin-card">

            <h3>

                ${day}

            </h3>

            <p>

                Sales activity will appear here.

            </p>

        </div>

    `;

}
