/*************************************************
FORMS WORKER
src/modules/forms-worker.js
*************************************************/

export async function processForm(
    payload,
    env
){

    validatePayload(
        payload
    );

    switch(
        payload.formType
    ){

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

        case "staff_application":
            return handleStaffApplication(
                payload,
                env
            );

        case "sales_application":
            return handleSalesApplication(
                payload,
                env
            );

        case "new_hire_packet":
            return handleNewHirePacket(
                payload,
                env
            );

        default:

            throw new Error(
                "Invalid Form Type"
            );

    }

}

/*************************************************
GETTERS
*************************************************/

export async function getEstimates(
    env
){

    const { results } =

    await env.DB_chainsaw
    .prepare(`
        SELECT *
        FROM estimate_requests
        ORDER BY submitted_at DESC
    `)
    .all();

    return results || [];

}

export async function getAcademyApplications(
    env
){

    const { results } =

    await env.DB_chainsaw
    .prepare(`
        SELECT *
        FROM academy_applications
        ORDER BY submitted_at DESC
    `)
    .all();

    return results || [];

}

export async function getWoodworkCommissions(
    env
){

    const { results } =

    await env.DB_chainsaw
    .prepare(`
        SELECT *
        FROM woodwork_commissions
        ORDER BY submitted_at DESC
    `)
    .all();

    return results || [];

}

export async function getStaffApplications(
    env
){

    const { results } =

    await env.DB_chainsaw
    .prepare(`
        SELECT *
        FROM staff_applications
        ORDER BY submitted_at DESC
    `)
    .all();

    return results || [];

}

export async function getSalesApplications(
    env
){

    const { results } =

    await env.DB_chainsaw
    .prepare(`
        SELECT *
        FROM sales_applications
        ORDER BY submitted_at DESC
    `)
    .all();

    return results || [];

}

export async function getNewHirePackets(
    env
){

    const { results } =

    await env.DB_chainsaw
    .prepare(`
        SELECT *
        FROM new_hire_packets
        ORDER BY submitted_at DESC
    `)
    .all();

    return results || [];

}

/*************************************************
ESTIMATES
*************************************************/

async function handleEstimate(
    payload,
    env
){

    const id =
    crypto.randomUUID();

    await env.DB_chainsaw
    .prepare(`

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

            ?,?,?,?,?,?,?,
            'new',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        id,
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
        id,
        `${payload.fullName} submitted estimate request`

    );

    await createNotification(

        env,

        "New Estimate Request",

        `${payload.fullName} submitted an estimate request.`,

        id,

        "estimate",

        "estimate_request"

    );

    return {
        success:true,
        id
    };

}

/*************************************************
ACADEMY
*************************************************/

async function handleAcademy(
    payload,
    env
){

    const id =
    crypto.randomUUID();

    await env.DB_chainsaw
    .prepare(`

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

            ?,?,?,?,?,?,?,?,?,
            'new',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        id,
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

    await createNotification(

        env,

        "New Academy Application",

        `${payload.fullName} submitted an academy application.`,

        id,

        "academy",

        "academy_application"

    );

    return {
        success:true,
        id
    };

}

/*************************************************
WOODWORK
*************************************************/

async function handleWoodwork(
    payload,
    env
){

    const id =
    crypto.randomUUID();

    await env.DB_chainsaw
    .prepare(`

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

            ?,?,?,?,?,?,?,
            'new',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        id,
        payload.fullName,
        payload.email,
        payload.phone,
        payload.projectType || "",
        payload.budget || "",
        payload.projectDescription || ""

    )

    .run();

    await createNotification(

        env,

        "New Woodwork Commission",

        `${payload.fullName} submitted a woodworking request.`,

        id,

        "woodwork",

        "woodwork_commission"

    );

    return {
        success:true,
        id
    };

}

/*************************************************
STAFF APPLICATIONS
*************************************************/

async function handleStaffApplication(
    payload,
    env
){

    const id =
    crypto.randomUUID();

    await env.DB_chainsaw
    .prepare(`

        INSERT INTO staff_applications (

            id,
            full_name,
            email,
            phone,
            address,
            birth_date,
            drivers_license,
            cdl,
            years_experience,
            climbing_experience,
            rigging_experience,
            crane_experience,
            chainsaw_experience,
            desired_pay,
            available_start_date,
            work_history,
            why_hire,
            status,
            submitted_at

        )

        VALUES (

            ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,
            ?,
            'new',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        id,
        payload.fullName,
        payload.email,
        payload.phone,
        payload.address,
        payload.birthDate,
        payload.driversLicense,
        payload.cdl,
        payload.yearsExperience,
        payload.climbingExperience,
        payload.riggingExperience,
        payload.craneExperience,
        payload.chainsawExperience,
        payload.desiredPay,
        payload.availableStartDate,
        payload.workHistory,
        payload.whyHire

    )

    .run();

    await createNotification(

        env,

        "New Staff Application",

        `${payload.fullName} submitted a staff application.`,

        id,

        "staff",

        "staff_application"

    );

    return {
        success:true,
        id
    };

}

/*************************************************
SALES APPLICATIONS
*************************************************/

async function handleSalesApplication(
    payload,
    env
){

    const id =
    crypto.randomUUID();

    await env.DB_chainsaw
    .prepare(`

        INSERT INTO sales_applications (

            id,
            full_name,
            email,
            phone,
            address,
            city,
            state,
            experience_years,
            industry_experience,
            sales_history,
            largest_sale,
            desired_pay,
            available_start_date,
            why_hire,
            status,
            submitted_at

        )

        VALUES (

            ?,?,?,?,?,?,?,?,?,?,?,?,?,?,
            'new',
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        id,
        payload.fullName,
        payload.email,
        payload.phone,
        payload.address,
        payload.city,
        payload.state,
        payload.experienceYears,
        payload.industryExperience,
        payload.salesHistory,
        payload.largestSale,
        payload.desiredPay,
        payload.availableStartDate,
        payload.whyHire

    )

    .run();

    await createNotification(

        env,

        "New Sales Application",

        `${payload.fullName} submitted a sales application.`,

        id,

        "sales",

        "sales_application"

    );

    return {
        success:true,
        id
    };

}

/*************************************************
NEW HIRE PACKETS
*************************************************/

async function handleNewHirePacket(
    payload,
    env
){

    const id =
    crypto.randomUUID();

    await env.DB_chainsaw
    .prepare(`

        INSERT INTO new_hire_packets (

            id,
            full_name,
            email,
            phone,
            address,
            emergency_contact,
            emergency_phone,
            hire_date,
            payment_method,
            zelle_email,
            cash_app,
            venmo,
            shirt_size,
            boot_size,
            submitted_at

        )

        VALUES (

            ?,?,?,?,?,?,?,?,?,?,?,?,?,?,
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        id,
        payload.fullName,
        payload.email,
        payload.phone,
        payload.address,
        payload.emergencyContact,
        payload.emergencyPhone,
        payload.hireDate,
        payload.paymentMethod,
        payload.zelleEmail,
        payload.cashApp,
        payload.venmo,
        payload.shirtSize,
        payload.bootSize

    )

    .run();

    await createNotification(

        env,

        "New Hire Packet",

        `${payload.fullName} submitted onboarding information.`,

        id,

        "employee",

        "new_hire_packet"

    );

    return {
        success:true,
        id
    };

}

/*************************************************
ACTIVITY
*************************************************/

async function createActivity(
    env,
    type,
    referenceId,
    message
){

    await env.DB_chainsaw
    .prepare(`

        INSERT INTO activities (

            type,
            reference_id,
            message,
            created_at

        )

        VALUES (

            ?,?,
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

/*************************************************
NOTIFICATIONS
*************************************************/

async function createNotification(

    env,

    title,

    message,

    relatedId,

    relatedType,

    notificationType

){

    await env.DB_chainsaw
    .prepare(`

        INSERT INTO notifications (

            id,
            user_id,
            title,
            message,
            notification_type,
            related_id,
            related_type,
            is_read,
            action_url,
            created_at

        )

        VALUES (

            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            0,
            ?,
            CURRENT_TIMESTAMP

        )

    `)

    .bind(

        crypto.randomUUID(),

        "admin",

        title,

        message,

        notificationType,

        relatedId,

        relatedType,

        `/admin/${relatedType}/${relatedId}`

    )

    .run();

}

/*************************************************
VALIDATION
*************************************************/

function validatePayload(
    payload
){

    if(
        payload.website
    ){

        throw new Error(
            "Spam Detected"
        );

    }

    if(
        !payload.fullName
    ){

        throw new Error(
            "Full Name Required"
        );

    }

    if(
        !payload.email
    ){

        throw new Error(
            "Email Required"
        );

    }

    if(
        !payload.phone
    ){

        throw new Error(
            "Phone Required"
        );

    }

}
