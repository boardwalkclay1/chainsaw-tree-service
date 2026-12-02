import * as calendar
from "./modules/calendar.js";

import * as notifications
from "./modules/notifications.js";

import * as employees
from "./modules/employees.js";

import * as sales
from "./modules/sales.js";

import * as payroll
from "./modules/payroll.js";

import * as progress
from "./modules/progress.js";

import * as certificates
from "./modules/certificates.js";

import * as equipment
from "./modules/equipment.js";

export default {

  async fetch(request, env) {

    const url =
      new URL(request.url);

    const json = (
      data,
      status = 200
    ) =>
      new Response(
        JSON.stringify(data),
        {
          status,
          headers: {
            "Content-Type":
              "application/json"
          }
        }
      );

    try {

      /*
      =====================================================
      EVENTS
      =====================================================
      */

      if (
        url.pathname === "/api/events" &&
        request.method === "GET"
      ) {

        return json(
          await calendar.getEvents(env)
        );

      }

      if (
        url.pathname === "/api/events" &&
        request.method === "POST"
      ) {

        const data =
          await request.json();

        return json(
          await calendar.createEvent(
            env,
            data
          )
        );

      }

      /*
      =====================================================
      NOTIFICATIONS
      =====================================================
      */

      if (
        url.pathname === "/api/notifications" &&
        request.method === "GET"
      ) {

        const userId =
          url.searchParams.get(
            "userId"
          );

        return json(
          await notifications.getNotifications(
            env,
            userId
          )
        );

      }

      /*
      =====================================================
      EMPLOYEE JOBS
      =====================================================
      */

      if (
        url.pathname === "/api/jobs" &&
        request.method === "GET"
      ) {

        const userId =
          url.searchParams.get(
            "userId"
          );

        return json(
          await employees.getAssignedJobs(
            env,
            userId
          )
        );

      }

      if (
        url.pathname === "/api/clock-in" &&
        request.method === "POST"
      ) {

        const data =
          await request.json();

        return json(
          await employees.clockIn(
            env,
            data
          )
        );

      }

      if (
        url.pathname === "/api/clock-out" &&
        request.method === "POST"
      ) {

        const data =
          await request.json();

        return json(
          await employees.clockOut(
            env,
            data.entryId
          )
        );

      }

      /*
      =====================================================
      LEADS
      =====================================================
      */

      if (
        url.pathname === "/api/leads" &&
        request.method === "GET"
      ) {

        return json(
          await sales.getLeads(
            env
          )
        );

      }

      if (
        url.pathname === "/api/leads" &&
        request.method === "POST"
      ) {

        const data =
          await request.json();

        return json(
          await sales.createLead(
            env,
            data
          )
        );

      }

      /*
      =====================================================
      PAYROLL
      =====================================================
      */

      if (
        url.pathname === "/api/payroll" &&
        request.method === "GET"
      ) {

        return json(
          await payroll.getPayroll(
            env
          )
        );

      }

      /*
      =====================================================
      PROGRESS
      =====================================================
      */

      if (
        url.pathname === "/api/progress" &&
        request.method === "GET"
      ) {

        const userId =
          url.searchParams.get(
            "userId"
          );

        return json(
          await progress.getProgress(
            env,
            userId
          )
        );

      }

      /*
      =====================================================
      CERTIFICATES
      =====================================================
      */

      if (
        url.pathname === "/api/certificates" &&
        request.method === "GET"
      ) {

        const userId =
          url.searchParams.get(
            "userId"
          );

        return json(
          await certificates.getUserCertificates(
            env,
            userId
          )
        );

      }

      /*
      =====================================================
      EQUIPMENT
      =====================================================
      */

      if (
        url.pathname === "/api/equipment" &&
        request.method === "GET"
      ) {

        return json(
          await equipment.getEquipment(
            env
          )
        );

      }

      /*
      =====================================================
      GET REVIEWS
      =====================================================
      */

      if (
        url.pathname === "/api/reviews" &&
        request.method === "GET"
      ) {

        const { results } =
          await env.DB_chainsaw
            .prepare(
              "SELECT * FROM reviews ORDER BY id DESC"
            )
            .all();

        return json(results);

      }

      /*
      =====================================================
      POST REVIEW
      =====================================================
      */

      if (
        url.pathname === "/api/reviews" &&
        request.method === "POST"
      ) {

        const form =
          await request.formData();

        const name =
          form.get("name");

        const email =
          form.get("email");

        const stars =
          parseInt(
            form.get("stars")
          );

        const text =
          form.get("text");

        const photoFile =
          form.get("photo");

        let photoUrl =
          null;

        if (
          photoFile &&
          typeof photoFile === "object" &&
          photoFile.name
        ) {

          const fileName =
            `review-${Date.now()}-${photoFile.name}`;

          await env.REVIEWS_BUCKET.put(
            fileName,
            photoFile.stream()
          );

          photoUrl =
            `${env.REVIEWS_PUBLIC_URL}/${fileName}`;

        }

        await env.DB_chainsaw
          .prepare(`
            INSERT INTO reviews
            (
              name,
              email,
              stars,
              text,
              photo
            )
            VALUES
            (?, ?, ?, ?, ?)
          `)
          .bind(
            name,
            email,
            stars,
            text,
            photoUrl
          )
          .run();

        return json({
          success: true
        });

      }

      /*
      =====================================================
      ESTIMATE FORM
      =====================================================
      */

      if (
        url.pathname === "/api/estimate" &&
        request.method === "POST"
      ) {

        const form =
          await request.formData();

        const name =
          form.get("name");

        const phone =
          form.get("phone");

        const email =
          form.get("email");

        const address =
          form.get("address");

        const description =
          form.get("description");

        await env.DB_chainsaw
          .prepare(`
            INSERT INTO estimates
            (
              name,
              phone,
              email,
              address,
              description
            )
            VALUES
            (?, ?, ?, ?, ?)
          `)
          .bind(
            name,
            phone,
            email,
            address,
            description
          )
          .run();

        return json({
          success: true
        });

      }

      /*
      =====================================================
      GET ESTIMATES
      =====================================================
      */

      if (
        url.pathname === "/api/estimates" &&
        request.method === "GET"
      ) {

        const { results } =
          await env.DB_chainsaw
            .prepare(`
              SELECT *
              FROM estimates
              ORDER BY id DESC
            `)
            .all();

        return json(results);

      }

      /*
      =====================================================
      ENROLLMENT
      =====================================================
      */

      if (
        url.pathname === "/api/enroll" &&
        request.method === "POST"
      ) {

        const data =
          await request.json();

        await env.DB_chainsaw
          .prepare(`
            INSERT INTO enrollments
            (
              name,
              email,
              phone,
              course,
              date,
              experience,
              notes
            )
            VALUES
            (?, ?, ?, ?, ?, ?, ?)
          `)
          .bind(
            data.name,
            data.email,
            data.phone,
            data.course,
            data.date,
            data.experience,
            data.notes
          )
          .run();

        return json({
          success: true
        });

      }

      /*
      =====================================================
      GET ENROLLMENTS
      =====================================================
      */

      if (
        url.pathname === "/api/enrollments" &&
        request.method === "GET"
      ) {

        const { results } =
          await env.DB_chainsaw
            .prepare(`
              SELECT *
              FROM enrollments
              ORDER BY id DESC
            `)
            .all();

        return json(results);

      }

      /*
      =====================================================
      DASHBOARD
      =====================================================
      */

      if (
        url.pathname === "/api/dashboard"
      ) {

        const estimates =
          await env.DB_chainsaw
            .prepare(
              "SELECT COUNT(*) AS total FROM estimates"
            )
            .first();

        const enrollments =
          await env.DB_chainsaw
            .prepare(
              "SELECT COUNT(*) AS total FROM enrollments"
            )
            .first();

        return json({

          estimates:
            estimates?.total || 0,

          enrollments:
            enrollments?.total || 0

        });

      }

      /*
      =====================================================
      NOT FOUND
      =====================================================
      */

      return json(
        {
          error: "Not Found"
        },
        404
      );

    } catch (error) {

      return json(
        {
          success: false,
          error: error.message
        },
        500
      );

    }

  }

};
