const API = "/api";

/* ==================================================
   HERO VIDEO
================================================== */

function initVideo(){

    const video =
    document.getElementById(
        "heroVideo"
    );

    if(
        !video
    ) return;

    video.muted = true;

    const attemptPlay =
    async () => {

        try{

            await video.play();

        }catch(error){

            console.error(
                error
            );

        }

    };

    attemptPlay();

}

/* ==================================================
   MENU
================================================== */

function initMenu(){

    const trigger =

    document.getElementById(
        "menu-trigger"
    );

    const menu =

    document.getElementById(
        "main-menu"
    );

    const close =

    document.getElementById(
        "main-menu-close"
    );

    const bgLock =

    document.getElementById(
        "bg-lock"
    );

    if(
        !trigger ||
        !menu ||
        !close
    ){
        return;
    }

    trigger
    .addEventListener(

        "click",

        () => {

            menu.classList.add(
                "open"
            );

        }

    );

    close
    .addEventListener(

        "click",

        () => {

            menu.classList.remove(
                "open"
            );

        }

    );

    if(
        bgLock
    ){

        bgLock
        .addEventListener(

            "click",

            () => {

                menu.classList.remove(
                    "open"
                );

            }

        );

    }

}

/* ==================================================
   CONTACT POPUP
================================================== */

function initContactPopup(){

    const button =

    document.getElementById(
        "contact-now-btn"
    );

    const popup =

    document.getElementById(
        "contact-popup"
    );

    const close =

    document.getElementById(
        "close-contact"
    );

    if(
        !button ||
        !popup ||
        !close
    ){
        return;
    }

    button
    .addEventListener(

        "click",

        () => {

            popup.classList.add(
                "open"
            );

        }

    );

    close
    .addEventListener(

        "click",

        () => {

            popup.classList.remove(
                "open"
            );

        }

    );

    popup
    .addEventListener(

        "click",

        event => {

            if(
                event.target === popup
            ){

                popup.classList.remove(
                    "open"
                );

            }

        }

    );

}

/* ==================================================
   SMOOTH SCROLLING
================================================== */

function initSmoothScroll(){

    document
    .querySelectorAll(
        '[href^="#"]'
    )
    .forEach(

        link => {

            link
            .addEventListener(

                "click",

                event => {

                    const targetId =

                    link.getAttribute(
                        "href"
                    );

                    if(
                        !targetId ||
                        targetId === "#"
                    ){
                        return;
                    }

                    const target =

                    document.querySelector(
                        targetId
                    );

                    if(
                        !target
                    ){
                        return;
                    }

                    event.preventDefault();

                    target.scrollIntoView({

                        behavior:"smooth",
                        block:"start"

                    });

                }

            );

        }

    );

}

/* ==================================================
   ESTIMATE FORM
================================================== */

function initEstimateForm(){

    const form =

    document.getElementById(
        "estimate-form"
    );

    if(
        !form
    ){
        return;
    }

    form
    .addEventListener(

        "submit",

        async event => {

            event.preventDefault();

            try{

                const data =

                Object.fromEntries(

                    new FormData(
                        form
                    )

                );

                data.formType =
                "estimate";

                const response =

                await fetch(

                    `${API}/forms`,

                    {

                        method:"POST",

                        headers:{

                            "Content-Type":
                            "application/json"

                        },

                        body:

                        JSON.stringify(
                            data
                        )

                    }

                );

                const result =

                await response.json();

                if(
                    !response.ok
                ){

                    throw new Error(

                        result.error ||

                        "Submission failed"

                    );

                }

                alert(
                    "Estimate request submitted."
                );

                form.reset();

            }catch(error){

                console.error(
                    error
                );

                alert(
                    error.message
                );

            }

        }

    );

}

/* ==================================================
   REVIEWS
================================================== */

function escapeHtml(value){
    return String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

async function loadReviews(){

    const container =

    document.getElementById(
        "reviews-list"
    );

    if(
        !container
    ){
        return;
    }

    try{

        const response =

        await fetch(
            `${API}/reviews`
        );

        if(
            !response.ok
        ){
            return;
        }

        const reviews =
        await response.json();

        if(
            !Array.isArray(
                reviews
            )
        ){
            return;
        }

        container.innerHTML =

        reviews.map(

            review => `

                <div class="review-card">

                    <h3>
                        ${escapeHtml(review.name || "Customer")}
                    </h3>

                    <p>
                        ${"★".repeat(Math.min(5, Math.max(1, Number(review.stars) || 5)))}
                    </p>

                    <p>
                        ${escapeHtml(review.text || "")}
                    </p>

                </div>

            `

        ).join("");

    }catch(error){

        console.error(
            error
        );

    }

}

/* ==================================================
   INTERSECTION ANIMATION
================================================== */

function initRevealAnimations(){

    const items =

    document.querySelectorAll(

        "section"

    );

    const observer =

    new IntersectionObserver(

        entries => {

            entries.forEach(

                entry => {

                    if(
                        entry.isIntersecting
                    ){

                        entry.target.classList.add(
                            "visible"
                        );

                    }

                }

            );

        },

        {

            threshold:0.15

        }

    );

    items.forEach(

        item => {

            observer.observe(
                item
            );

        }

    );

}

/* ==================================================
   STARTUP
================================================== */

document.addEventListener(

    "DOMContentLoaded",

    () => {

        initVideo();

        initMenu();

        initContactPopup();

        initSmoothScroll();

        initEstimateForm();

        loadReviews();

        initRevealAnimations();

    }

);
