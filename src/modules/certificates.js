/*
=================================================
CERTIFICATES MODULE
=================================================
*/

/*
=================================================
GET ALL CERTIFICATES
=================================================
*/

export async function getCertificates(
  env
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM certificates
        ORDER BY issue_date DESC
      `)
      .all();

  return result.results || [];

}

/*
=================================================
GET USER CERTIFICATES
=================================================
*/

export async function getUserCertificates(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM certificates
        WHERE user_id = ?
        ORDER BY issue_date DESC
      `)
      .bind(userId)
      .all();

  return result.results || [];

}

/*
=================================================
GET CERTIFICATE
=================================================
*/

export async function getCertificate(
  env,
  certificateId
) {

  return await env.DB_chainsaw
    .prepare(`
      SELECT *
      FROM certificates
      WHERE id = ?
    `)
    .bind(certificateId)
    .first();

}

/*
=================================================
ISSUE CERTIFICATE
=================================================
*/

export async function issueCertificate(
  env,
  data
) {

  const id =
    crypto.randomUUID();

  const verificationCode =
    crypto.randomUUID();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO certificates (

        id,

        user_id,

        certificate_name,

        certificate_level,

        certificate_number,

        issue_date,

        expiration_date,

        issued_by,

        pdf_url,

        verification_code,

        status,

        created_at

      )
      VALUES (

        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?

      )
    `)
    .bind(

      id,

      data.user_id,

      data.certificate_name,

      data.certificate_level || null,

      data.certificate_number || id,

      data.issue_date ||

        new Date()
        .toISOString(),

      data.expiration_date || null,

      data.issued_by || null,

      data.pdf_url || null,

      verificationCode,

      "active",

      new Date().toISOString()

    )
    .run();

  return {

    success: true,

    certificateId: id,

    verificationCode

  };

}

/*
=================================================
UPDATE CERTIFICATE
=================================================
*/

export async function updateCertificate(
  env,
  certificateId,
  updates
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE certificates
      SET

        certificate_name = ?,

        certificate_level = ?,

        expiration_date = ?,

        pdf_url = ?

      WHERE id = ?
    `)
    .bind(

      updates.certificate_name,

      updates.certificate_level,

      updates.expiration_date,

      updates.pdf_url,

      certificateId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
REVOKE CERTIFICATE
=================================================
*/

export async function revokeCertificate(
  env,
  certificateId
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE certificates
      SET status = 'revoked'
      WHERE id = ?
    `)
    .bind(certificateId)
    .run();

  return {

    success: true

  };

}

/*
=================================================
VERIFY CERTIFICATE
=================================================
*/

export async function verifyCertificate(
  env,
  verificationCode
) {

  return await env.DB_chainsaw
    .prepare(`
      SELECT *
      FROM certificates
      WHERE verification_code = ?
    `)
    .bind(verificationCode)
    .first();

}

/*
=================================================
COUNT USER CERTIFICATES
=================================================
*/

export async function countUserCertificates(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          COUNT(*) as total
        FROM certificates
        WHERE user_id = ?
      `)
      .bind(userId)
      .first();

  return result?.total || 0;

}

/*
=================================================
EXPIRING CERTIFICATES
=================================================
*/

export async function getExpiringCertificates(
  env,
  days = 30
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM certificates
        WHERE

          expiration_date IS NOT NULL

        AND

          expiration_date <=

          date(
            'now',
            '+' || ? || ' day'
          )

        AND

          status = 'active'

      `)
      .bind(days)
      .all();

  return result.results || [];

}

/*
=================================================
CERTIFICATE DASHBOARD
=================================================
*/

export async function getCertificateDashboard(
  env
) {

  const active =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM certificates
        WHERE status = 'active'
      `)
      .first();

  const revoked =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM certificates
        WHERE status = 'revoked'
      `)
      .first();

  return {

    active:
      active?.total || 0,

    revoked:
      revoked?.total || 0

  };

}
