const { pool } = require('../config/db');
const { verifyUploadedImage } = require('./cloudinary.service');

async function assertServiceExists(serviceId) {
  const result = await pool.query('SELECT id FROM services WHERE id = $1', [serviceId]);
  if (!result.rowCount) {
    const err = new Error('Service not found.');
    err.status = 404;
    throw err;
  }
}

async function listMedia(serviceId) {
  const result = await pool.query(
    `SELECT id, service_id, media_type, s3_url, sort_order
     FROM service_media
     WHERE service_id = $1
     ORDER BY sort_order ASC, id ASC`,
    [serviceId],
  );

  return result.rows;
}

async function getMediaRow(serviceId, mediaId) {
  const result = await pool.query(
    `SELECT id, service_id, media_type, s3_url, sort_order
     FROM service_media
     WHERE id = $1 AND service_id = $2`,
    [mediaId, serviceId],
  );

  return result.rows[0] || null;
}

async function registerMedia({ serviceId, publicId, secureUrl, mediaType, sortOrder }) {
  await assertServiceExists(serviceId);
  const imageUrl = await verifyUploadedImage({ serviceId, publicId, secureUrl });

  const inserted = await pool.query(
    `INSERT INTO service_media (service_id, media_type, s3_url, sort_order)
     VALUES ($1, $2, $3, $4)
     RETURNING id, service_id, media_type, s3_url, sort_order`,
    [serviceId, mediaType, imageUrl, sortOrder ?? 0],
  );

  return inserted.rows[0];
}

module.exports = {
  listMedia,
  getMediaRow,
  registerMedia,
  assertServiceExists,
};
