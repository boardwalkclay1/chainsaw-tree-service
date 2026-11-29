export default {
  async fetch(request, env) {

    const url = new URL(request.url);

    const json = (data, status = 200) =>
      new Response(
        JSON.stringify(data),
        {
          status,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

    // =====================================================
    // REVIEWS
    // =====================================================

    if (
      url.pathname === "/api/reviews" &&
      request.method === "GET"
    ) {

      const { results } =
      await env.DB.prepare(
        "SELECT * FROM reviews ORDER BY id DESC"
      ).all();

      return json(results);

    }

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
      parseInt(form.get("stars"));

      const text =
      form.get("text");

      const photoFile =
      form.get("photo");

      let photoUrl = null;

      if (
        photoFile &&
        typeof photoFile === "object"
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

      await env.DB.prepare(
        `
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
        `
      )
      .bind(
        name,
        email,
        stars,
        text,
        photoUrl
      )
      .run();

      return json({
        success:true
      });

    }

    // =====================================================
    // TREE ESTIMATE
    // =====================================================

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

      const service =
      form.get("service");

      const description =
      form.get("description");

      const photoFile =
      form.get("photo");

      let photoUrl = null;

      if (
        photoFile &&
        typeof photoFile === "object"
      ) {

        const fileName =
        `estimate-${Date.now()}-${photoFile.name}`;

        await env.REVIEWS_BUCKET.put(
          fileName,
          photoFile.stream()
        );

        photoUrl =
        `${env.REVIEWS_PUBLIC_URL}/${fileName}`;

      }

      await env.DB.prepare(`
        INSERT INTO leads
        (
          name,
          phone,
          email,
          address,
          service,
          description,
          photo,
          status,
          created_at
        )
        VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        name,
        phone,
        email,
        address,
        service,
        description,
        photoUrl,
        "new",
        new Date().toISOString()
      )
      .run();

      if (env.EMAIL) {

        await env.EMAIL.send({

          from:
          "noreply@chainsawclay.com",

          to:
          "support@chainsawclay.com",

          subject:
          `New Estimate - ${name}`,

          text:`
Name: ${name}

Phone: ${phone}

Email: ${email}

Address: ${address}

Service: ${service}

Description:
${description}

Photo:
${photoUrl || "None"}
`

        });

      }

      return json({
        success:true
      });

    }

    // =====================================================
    // LEADS
    // =====================================================

    if (
      url.pathname === "/api/lead" &&
      request.method === "GET"
    ) {

      const { results } =
      await env.DB.prepare(
        `
        SELECT *
        FROM leads
        ORDER BY id DESC
        `
      ).all();

      return json(results);

    }

    if (
      url.pathname === "/api/lead" &&
      request.method === "POST"
    ) {

      const data =
      await request.json();

      await env.DB.prepare(`
        INSERT INTO leads
        (
          name,
          phone,
          email,
          address,
          service,
          description,
          status,
          created_at
        )
        VALUES
        (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        data.name,
        data.phone,
        data.email,
        data.address,
        data.service,
        data.description,
        "new",
        new Date().toISOString()
      )
      .run();

      return json({
        success:true
      });

    }

    // =====================================================
    // CLASS ENROLLMENT
    // =====================================================

    if (
      url.pathname === "/api/enroll" &&
      request.method === "POST"
    ) {

      const data =
      await request.json();

      await env.DB.prepare(`
        INSERT INTO enrollments
        (
          name,
          email,
          phone,
          course,
          date,
          experience,
          notes,
          status,
          created_at
        )
        VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        data.name,
        data.email,
        data.phone,
        data.course,
        data.date,
        data.experience,
        data.notes,
        "new",
        new Date().toISOString()
      )
      .run();

      if (env.EMAIL) {

        await env.EMAIL.send({

          from:
          "noreply@chainsawclay.com",

          to:
          "support@chainsawclay.com",

          subject:
          `New Enrollment - ${data.course}`,

          text:`
Student:
${data.name}

Email:
${data.email}

Phone:
${data.phone}

Course:
${data.course}

Date:
${data.date}
`

        });

      }

      return json({
        success:true
      });

    }

    // =====================================================
    // GET ENROLLMENTS
    // =====================================================

    if (
      url.pathname === "/api/enrollments" &&
      request.method === "GET"
    ) {

      const { results } =
      await env.DB.prepare(`
        SELECT *
        FROM enrollments
        ORDER BY id DESC
      `).all();

      return json(results);

    }

    // =====================================================
    // DASHBOARD
    // =====================================================

    if (
      url.pathname === "/api/dashboard"
    ) {

      const leads =
      await env.DB.prepare(
        `
        SELECT COUNT(*) AS total
        FROM leads
        `
      ).first();

      const students =
      await env.DB.prepare(
        `
        SELECT COUNT(*) AS total
        FROM enrollments
        `
      ).first();

      return json({

        leads:
        leads?.total || 0,

        students:
        students?.total || 0

      });

    }

    // =====================================================
    // NOT FOUND
    // =====================================================

    return json(
      {
        error:"Not Found"
      },
      404
    );

  }
};
