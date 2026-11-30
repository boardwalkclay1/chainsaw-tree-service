/* ============================================================
   RAPPELLING VIDEO LIBRARY
============================================================ */

const VIDEO_LIBRARY = [

  {
    title: "RAPPELLING",

    color: "#ff4747",

    icon: "🧗",

    description:
    "Controlled descents, rope systems, emergency procedures and aerial movement.",

    subcategories: {

      FUNDAMENTALS: {

        title: "Rappelling Fundamentals",

        videos: [

          {
            title: "Equipment & Safety Systems",

            src: "https://github.com/boardwalkclay1/chainsaw-tree-service/releases/download/Rappelling/ScreenRecording_11-28-2026.20-27-04_1.mp4",

            tags:
            "rappelling safety equipment ropes anchors"
          },

          {
            title: "Controlled Descents",

            src: "https://github.com/boardwalkclay1/chainsaw-tree-service/releases/download/Rappelling/ScreenRecording_11-28-2026.20-28-13_1.mp4",

            tags:
            "rappelling descent figure eight friction control"
          },

          {
            title: "Advanced Rope Movement",

            src: "https://github.com/boardwalkclay1/chainsaw-tree-service/releases/download/Rappelling/ScreenRecording_11-28-2026.20-34-01_1.mp4",

            tags:
            "advanced movement canopy rope work rappel"
          }

        ]

      }

    }

  }

];

/* ============================================================
   BUILD VIDEO LIBRARY
============================================================ */

function buildVideoLibrary(){

  const container =
  document.getElementById(
    "videoContainer"
  );

  if(!container) return;

  VIDEO_LIBRARY.forEach(
    category=>{

      const catDiv =
      document.createElement(
        "div"
      );

      catDiv.className =
      "category";

      const catHeader =
      document.createElement(
        "div"
      );

      catHeader.className =
      "category-header";

      catHeader.innerHTML = `

        <h2 style="color:${category.color}">

          ${category.icon}
          ${category.title}

        </h2>

        <p class="category-description">

          ${category.description}

        </p>

      `;

      catHeader.addEventListener(
        "click",
        ()=>{

          catDiv.classList.toggle(
            "open"
          );

        }
      );

      catDiv.appendChild(
        catHeader
      );

      Object.values(
        category.subcategories
      ).forEach(
        sub=>{

          const subDiv =
          document.createElement(
            "div"
          );

          subDiv.className =
          "subcategory";

          const subHeader =
          document.createElement(
            "div"
          );

          subHeader.className =
          "subcategory-header";

          subHeader.innerHTML =

          `<h3>${sub.title}</h3>`;

          subHeader.addEventListener(
            "click",
            ()=>{

              subDiv.classList.toggle(
                "open"
              );

            }
          );

          subDiv.appendChild(
            subHeader
          );

          const grid =
          document.createElement(
            "div"
          );

          grid.className =
          "video-grid";

          sub.videos.forEach(
            video=>{

              const card =
              document.createElement(
                "div"
              );

              card.className =
              "video-card";

              card.dataset.title =
              video.title.toLowerCase();

              card.dataset.tags =
              video.tags;

              card.innerHTML = `

                <h4>

                  ${video.title}

                </h4>

                <video
                  controls
                  preload="metadata"
                  playsinline
                  muted>

                  <source
                    src="${video.src}"
                    type="video/mp4">

                </video>

              `;

              grid.appendChild(
                card
              );

            }
          );

          subDiv.appendChild(
            grid
          );

          catDiv.appendChild(
            subDiv
          );

        }
      );

      container.appendChild(
        catDiv
      );

    }
  );

}

/* ============================================================
   SEARCH
============================================================ */

function initSearch(){

  const searchInput =
  document.getElementById(
    "videoSearch"
  );

  if(!searchInput) return;

  searchInput.addEventListener(
    "input",
    ()=>{

      const term =
      searchInput.value.toLowerCase();

      document
      .querySelectorAll(
        ".video-card"
      )
      .forEach(
        card=>{

          const title =
          card.dataset.title || "";

          const tags =
          card.dataset.tags || "";

          const match =

          title.includes(term) ||

          tags.toLowerCase().includes(
            term
          );

          card.style.display =
          match ? "" : "none";

        }
      );

    }
  );

}

/* ============================================================
   AUTO PLAY ON SCROLL
============================================================ */

function initVideoObserver(){

  const observer =
  new IntersectionObserver(

    (entries)=>{

      entries.forEach(
        entry=>{

          const video =
          entry.target;

          if(entry.isIntersecting){

            video.play()
            .catch(
              error=>{

                console.log(
                  "Video autoplay blocked:",
                  error
                );

              }
            );

          }else{

            video.pause();

          }

        }
      );

    },

    {
      threshold:0.4
    }

  );

  document
  .querySelectorAll(
    ".video-card video"
  )
  .forEach(
    video=>{

      observer.observe(
        video
      );

    }
  );

}

/* ============================================================
   INIT
============================================================ */

document.addEventListener(

  "DOMContentLoaded",

  ()=>{

    buildVideoLibrary();

    initSearch();

    setTimeout(

      ()=>{

        initVideoObserver();

      },

      500

    );

  }

);
