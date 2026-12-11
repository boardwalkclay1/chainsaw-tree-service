/* =====================================
   PRINT CONTRACT
===================================== */

const printButton =
document.getElementById(
    "print-contract"
);

if(printButton){

    printButton.addEventListener(

        "click",

        () => {

            window.print();

        }

    );

}

/* =====================================
   SAVE CONTRACT DATA
===================================== */

const saveButton =
document.getElementById(
    "save-contract"
);

if(saveButton){

    saveButton.addEventListener(

        "click",

        () => {

            const data = {

                seller:
                document.getElementById(
                    "seller-signature"
                )?.value || "",

                clay:
                document.getElementById(
                    "clay-signature"
                )?.value || "",

                vincent:
                document.getElementById(
                    "vincent-signature"
                )?.value || "",

                timestamp:
                new Date()
                .toISOString()

            };

            localStorage.setItem(

                "chainsaw-equipment-contract",

                JSON.stringify(
                    data
                )

            );

            alert(
                "Contract information saved."
            );

        }

    );

}

/* =====================================
   EMAIL CONTRACT
===================================== */

const emailButton =
document.getElementById(
    "email-contract"
);

if(emailButton){

    emailButton.addEventListener(

        "click",

        () => {

            const recipient = prompt(

                "Enter recipient email address"

            );

            if(
                !recipient
            ){
                return;
            }

            const subject =

            encodeURIComponent(

                "Equipment Purchase Agreement - Mini Skid Steer"

            );

            const body =

            encodeURIComponent(

`Hello,

Attached is the Equipment Purchase and Ownership Agreement regarding the 24 HP Mini Skid Steer purchase.

Please review, sign, and email the completed agreement back.

Thank you,

Clayvonte Broach
Chainsaw Clay's Tree Service`

            );

            window.location.href =

            `mailto:${recipient}?subject=${subject}&body=${body}`;

        }

    );

}
