/*
=================================================
CHAINSAW CLAY
MAIN CLOUDFLARE WORKER
=================================================
*/

import * as calendar from "./modules/calendar.js";
import * as notifications from "./modules/notifications.js";
import * as employees from "./modules/employees.js";
import * as sales from "./modules/sales.js";
import * as payroll from "./modules/payroll.js";
import * as progress from "./modules/progress.js";
import * as certificates from "./modules/certificates.js";
import * as equipment from "./modules/equipment.js";
import * as forms from "./modules/forms-worker.js";

import { handleStaffApi } from "./modules/staff-worker.js";
import { handleTeamApi } from "./modules/team.js";
import { handleVideoApi } from "./modules/video-library.js";
import { handleAssistantApi } from "./modules/assistant.js";

import { handleAcademyApi, isAdmin } from "./modules/academy.js";
import { ensureSchema } from "./modules/academy-db.js";

/* Business data that must never be readable without signing in. */
const PRIVATE_ROUTES = new Set([
  "/api/estimates", "/api/academy", "/api/commissions", "/api/events",
  "/api/notifications", "/api/jobs", "/api/clock-in", "/api/clock-out",
  "/api/leads", "/api/payroll", "/api/progress", "/api/certificates",
  "/api/equipment", "/api/dashboard"
]);

export default {

  async fetch(request, env) {

    const url = new URL(request.url);

    const json = (
      data,
      status = 200
    ) => new Response(
      JSON.stringify(data),
      {
        status,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store"
        }
      }
    );

    try {

      for (const handler of [handleAcademyApi, handleTeamApi, handleVideoApi, handleAssistantApi]) {
        const response = await handler(request, env);
        if (response) return response;
      }

      /* Company-wide records: staff and sales use their own scoped APIs instead. */
      if (PRIVATE_ROUTES.has(url.pathname) && !(await isAdmin(request, env))) {
        return json({ success: false, error: "Sign in required" }, 401);
      }

      /*
      =========================================
      STAFF AND ADMIN API
      =========================================
      */

      if (
        url.pathname.startsWith("/api/staff/") ||
        url.pathname.startsWith("/api/admin/")
      ) {
        return await handleStaffApi(
          request,
          env
        );
      }

      /*
      =========================================
      FORMS
      =========================================
      */

      if (
        url.pathname === "/api/forms" &&
        request.method === "POST"
      ) {

        const payload =
          await request.json();

        await ensureSchema(env.DB_chainsaw);

        return json(
          await forms.processForm(
            payload,
            env
          )
        );

      }

      /*
      =========================================
      ESTIMATES
      =========================================
      */

      if (
        url.pathname === "/api/estimates" &&
        request.method === "GET"
      ) {

        return json(
          await forms.getEstimates(env)
        );

      }

      /*
      =========================================
      ACADEMY APPLICATIONS
      =========================================
      */

      if (
        url.pathname === "/api/academy" &&
        request.method === "GET"
      ) {

        return json(
          await forms.getAcademyApplications(env)
        );

      }

      /*
      =========================================
      WOODWORK COMMISSIONS
      =========================================
      */

      if (
        url.pathname === "/api/commissions" &&
        request.method === "GET"
      ) {

        return json(
          await forms.getWoodworkCommissions(env)
        );

      }

      /*
      =========================================
      EVENTS
      =========================================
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
      =========================================
      NOTIFICATIONS
      =========================================
      */

      if (
        url.pathname === "/api/notifications" &&
        request.method === "GET"
      ) {

        return json(
          await notifications.getNotifications(
            env,
            url.searchParams.get("userId")
          )
        );

      }

      /*
      =========================================
      JOBS
      =========================================
      */

      if (
        url.pathname === "/api/jobs" &&
        request.method === "GET"
      ) {

        return json(
          await employees.getAssignedJobs(
            env,
            url.searchParams.get("userId")
          )
        );

      }

      /*
      =========================================
      CLOCK IN
      =========================================
      */

      if (
        url.pathname === "/api/clock-in" &&
        request.method === "POST"
      ) {

        return json(
          await employees.clockIn(
            env,
            await request.json()
          )
        );

      }

      /*
      =========================================
      CLOCK OUT
      =========================================
      */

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
      =========================================
      SALES LEADS
      =========================================
      */

      if (
        url.pathname === "/api/leads" &&
        request.method === "GET"
      ) {

        return json(
          await sales.getLeads(env)
        );

      }

      if (
        url.pathname === "/api/leads" &&
        request.method === "POST"
      ) {

        return json(
          await sales.createLead(
            env,
            await request.json()
          )
        );

      }

      /*
      =========================================
      PAYROLL
      =========================================
      */

      if (
        url.pathname === "/api/payroll" &&
        request.method === "GET"
      ) {

        return json(
          await payroll.getPayroll(env)
        );

      }

      /*
      =========================================
      PROGRESS
      =========================================
      */

      if (
        url.pathname === "/api/progress" &&
        request.method === "GET"
      ) {

        return json(
          await progress.getProgress(
            env,
            url.searchParams.get("userId")
          )
        );

      }

      /*
      =========================================
      CERTIFICATES
      =========================================
      */

      if (
        url.pathname === "/api/certificates" &&
        request.method === "GET"
      ) {

        return json(
          await certificates.getUserCertificates(
            env,
            url.searchParams.get("userId")
          )
        );

      }

      /*
      =========================================
      EQUIPMENT
      =========================================
      */

      if (
        url.pathname === "/api/equipment" &&
        request.method === "GET"
      ) {

        return json(
          await equipment.getEquipment(env)
        );

      }

      /*
      =========================================
      REVIEWS GET
      =========================================
      */

      if (
        url.pathname === "/api/reviews" &&
        request.method === "GET"
      ) {

        await ensureSchema(env.DB_chainsaw);

        const { results } =
          await env.DB_chainsaw
            .prepare(`
              SELECT id, name, stars, text
              FROM reviews
              ORDER BY id DESC
            `)
            .all();

        return json(results);

      }

      /*
      =========================================
      REVIEWS POST
      =========================================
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

        await ensureSchema(env.DB_chainsaw);

        await env.DB_chainsaw
          .prepare(`
            INSERT INTO reviews (
              name,
              email,
              stars,
              text
            )
            VALUES (?, ?, ?, ?)
          `)
          .bind(
            name,
            email,
            stars,
            text
          )
          .run();

        return json({
          success: true
        });

      }

      /*
      =========================================
      DASHBOARD
      =========================================
      */

      if (
        url.pathname === "/api/dashboard" &&
        request.method === "GET"
      ) {

        const estimates =
          await env.DB_chainsaw
            .prepare(`
              SELECT COUNT(*) total
              FROM estimate_requests
            `)
            .first();

        const academy =
          await env.DB_chainsaw
            .prepare(`
              SELECT COUNT(*) total
              FROM academy_applications
            `)
            .first();

        const commissions =
          await env.DB_chainsaw
            .prepare(`
              SELECT COUNT(*) total
              FROM woodwork_commissions
            `)
            .first();

        const reviews =
          await env.DB_chainsaw
            .prepare(`
              SELECT COUNT(*) total
              FROM reviews
            `)
            .first();

        return json({

          estimates:
            estimates?.total || 0,

          academy:
            academy?.total || 0,

          commissions:
            commissions?.total || 0,

          reviews:
            reviews?.total || 0

        });

      }

      /*
      =========================================
      NOT FOUND
      =========================================
      */

      return json(
        {
          error: "Not Found"
        },
        404
      );

    } catch (error) {

      console.error(
        "Chainsaw Clay Worker Error:",
        error
      );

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
