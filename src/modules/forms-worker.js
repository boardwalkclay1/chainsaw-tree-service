/*
=================================================
FORMS WORKER MODULE
src/modules/forms-worker.js
=================================================
Handles:

- Estimate Requests
- Academy Applications
- Woodwork Commissions

Creates:

- Dashboard Records
- Activity Records
- Notifications
- Audit Logs

Tables Expected:

estimate_requests

academy_applications

woodwork_commissions

activities

notifications
=================================================
*/

export async function processForm(
    payload,
    env
) {

    validatePayload(
        payload
    );

    switch (
        payload.formType
    ) {

        case "estimate":

            return handleEstimate(
                payload,
                env
            );

        case "academy":

            return handleAcademy(
                payload,
                env
            );

        case "woodwork":

            return handleWoodwork(
                payload,
                env
            );

        default:

            throw new Error(
                "Invalid Form Type"
            );

    }

}

/*
=================================================
ESTIMATES
=================================================
*/

async function handleEstimate(
    payload,
    env
) {

    const recordId =
    crypto.randomUUID();

    await env.DB.prepare(`

        INSERT INTO estimate_requests (

            id,
            full_name,
            email,
            phone,
            address,
            service,
            description,
            status,
            submitted_at

        )

        VALUES (

            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            'new',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        recordId,

        payload.fullName,

        payload.email,

        payload.phone,

        payload.address,

        payload.service,

        payload.description

    )

    .run();

    await createActivity(

        env,

        "estimate",

        recordId,

        `${payload.fullName} submitted estimate request.`

    );

    await createNotification(

        env,

        "New Estimate Request",

        payload.fullName

    );

    return {

        success:true,
        id:recordId

    };

}

/*
=================================================
ACADEMY
=================================================
*/

async function handleAcademy(
    payload,
    env
) {

    const recordId =
    crypto.randomUUID();

    await env.DB.prepare(`

        INSERT INTO academy_applications (

            id,
            full_name,
            email,
            phone,
            city,
            state,
            experience_level,
            training_interest,
            goals,
            status,
            submitted_at

        )

        VALUES (

            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            'new',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        recordId,

        payload.fullName,

        payload.email,

        payload.phone,

        payload.city,

        payload.state,

        payload.experienceLevel,

        payload.trainingInterest,

        payload.goals

    )

    .run();

    await createActivity(

        env,

        "academy",

        recordId,

        `${payload.fullName} submitted academy application.`

    );

    await createNotification(

        env,

        "New Academy Application",

        payload.fullName

    );

    return {

        success:true,
        id:recordId

    };

}

/*
=================================================
WOODWORK
=================================================
*/

async function handleWoodwork(
    payload,
    env
) {

    const recordId =
    crypto.randomUUID();

    await env.DB.prepare(`

        INSERT INTO woodwork_commissions (

            id,
            full_name,
            email,
            phone,
            project_type,
            budget,
            project_description,
            status,
            submitted_at

        )

        VALUES (

            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            'new',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        recordId,

        payload.fullName,

        payload.email,

        payload.phone,

        payload.projectType,

        payload.budget,

        payload.projectDescription

    )

    .run();

    await createActivity(

        env,

        "woodwork",

        recordId,

        `${payload.fullName} submitted commission request.`

    );

    await createNotification(

        env,

        "New Woodwork Commission",

        payload.fullName

    );

    return {

        success:true,
        id:recordId

    };

}

/*
=================================================
ACTIVITY LOG
=================================================
*/

async function createActivity(

    env,

    type,

    referenceId,

    message

) {

    await env.DB.prepare(`

        INSERT INTO activities (

            type,
            reference_id,
            message,
            created_at

        )

        VALUES (

            ?,
            ?,
            ?,
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        type,

        referenceId,

        message

    )

    .run();

}

/*
=================================================
NOTIFICATIONS
=================================================
*/

async function createNotification(

    env,

    title,

    customerName

) {

    await env.DB.prepare(`

        INSERT INTO notifications (

            title,
            customer_name,
            status,
            created_at

        )

        VALUES (

            ?,
            ?,
            'unread',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        title,

        customerName

    )

    .run();

}

/*
=================================================
VALIDATION
=================================================
*/

function validatePayload(
    payload
) {

    if (
        payload.website
    ) {

        throw new Error(
            "Spam Detected"
        );

    }

    if (
        !payload.fullName
    ) {

        throw new Error(
            "Full Name Required"
        );

    }

    if (
        !payload.email
    ) {

        throw new Error(
            "Email Required"
        );

    }

    if (
        !payload.phone
    ) {

        throw new Error(
            "Phone Required"
        );

    }

}
