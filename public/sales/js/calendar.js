/*
=================================================
SALES CALENDAR
=================================================
*/

const calendar = {

    date: new Date()

};

document.addEventListener(
    "DOMContentLoaded",
    init
);

function init() {

    buildCalendar();

    setupMenu();

    setupCalendarButtons();

}

function setupMenu() {

    const logo =
        document.getElementById(
            "menuLogo"
        );

    const close =
        document.getElementById(
            "closeMenu"
        );

    const menu =
        document.getElementById(
            "sideMenu"
        );

    if (
        logo &&
        menu
    ) {

        logo.addEventListener(
            "click",
            () =>
                menu.classList.add(
                    "open"
                )
        );

    }

    if (
        close &&
        menu
    ) {

        close.addEventListener(
            "click",
            () =>
                menu.classList.remove(
                    "open"
                )
        );

    }

}

function setupCalendarButtons() {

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

                calendar.date.setMonth(
                    calendar.date.getMonth() - 1
                );

                buildCalendar();

            }
        );

    }

    if (next) {

        next.addEventListener(
            "click",
            () => {

                calendar.date.setMonth(
                    calendar.date.getMonth() + 1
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

    const title =
        document.getElementById(
            "calendarCurrentMonth"
        );

    if (!body) {

        return;

    }

    body.innerHTML = "";

    const year =
        calendar.date.getFullYear();

    const month =
        calendar.date.getMonth();

    if (title) {

        title.textContent =

            calendar.date
            .toLocaleDateString(
                "en-US",
                {
                    month:"long",
                    year:"numeric"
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

        row.innerHTML +=
            "<td></td>";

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

        cell.innerHTML = `

            <div style="
                font-size:1.2rem;
                font-weight:bold;
                margin-bottom:10px;
            ">
                ${day}
            </div>

        `;

        cell.addEventListener(
            "click",
            () => {

                const panel =
                    document.getElementById(
                        "selectedDayEvents"
                    );

                if (
                    panel
                ) {

                    panel.innerHTML = `

                        <div class="admin-card">

                            <h3>

                                ${day} ${calendar.date.toLocaleString(
                                    "en-US",
                                    {
                                        month:"long"
                                    }
                                )}

                            </h3>

                            <p>

                                No sales activity scheduled.

                            </p>

                        </div>

                    `;

                }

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
