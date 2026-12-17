const crypto = require('crypto');
const { cloudinary } = require('../config/env');

const SIGNATURE_TTL_SECONDS = 60 * 60;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function requireCloudinary() {
  if (!cloudinary) {
    const error = new Error('Cloudinary is not configured on this server.');
    error.status = 503;
    throw error;
  }
  return cloudinary;
}

function signParams(params, apiSecret) {
  const canonical = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${canonical}${apiSecret}`).digest('hex');
}

function createServiceImageUpload({ serviceId, contentType }) {
  const cfg = requireCloudinary();
  const folder = `services/${serviceId}`;
  const publicId = `${folder}/${crypto.randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp, overwrite: false };

  return {
    cloud_name: cfg.cloudName,
    api_key: cfg.apiKey,
    upload_url: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`,
    signature: signParams(params, cfg.apiSecret),
    timestamp,
    public_id: publicId,
    overwrite: false,
    expires_in_seconds: SIGNATURE_TTL_SECONDS,
    max_bytes: MAX_UPLOAD_BYTES,
  };
}

async function verifyUploadedImage({ serviceId, publicId, secureUrl }) {
  const cfg = requireCloudinary();
  const expectedPrefix = `services/${serviceId}/`;
  if (typeof publicId !== 'string' || !publicId.startsWith(expectedPrefix)) {
    const error = new Error('Uploaded image does not belong to this service.');
    error.status = 400;
    throw error;
  }

  const apiUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/resources/image/upload/${publicId
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
  const authorization = Buffer.from(`${cfg.apiKey}:${cfg.apiSecret}`).toString('base64');
  const response = await fetch(apiUrl, {
    headers: { Authorization: `Basic ${authorization}` },
    signal: AbortSignal.timeout(10000),
  });

  if (response.status === 404) {
    const error = new Error('Uploaded image was not found in Cloudinary.');
    error.status = 400;
    throw error;
  }
  if (!response.ok) {
    const error = new Error('Could not verify the uploaded image with Cloudinary.');
    error.status = 502;
    throw error;
  }

  const resource = await response.json();
  if (
    resource.public_id !== publicId ||
    resource.resource_type !== 'image' ||
    resource.bytes > MAX_UPLOAD_BYTES ||
    !['jpg', 'jpeg', 'png', 'webp'].includes(resource.format) ||
    resource.secure_url !== secureUrl ||
    !secureUrl.startsWith(`https://res.cloudinary.com/${cfg.cloudName}/image/upload/`)
  ) {
    const error = new Error('Cloudinary upload details did not match the requested image.');
    error.status = 400;
    throw error;
  }

  return resource.secure_url;
}

module.exports = {
  createServiceImageUpload,
  verifyUploadedImage,
  MAX_UPLOAD_BYTES,
};
