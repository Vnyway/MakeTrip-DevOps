export function uploadToCloudinary({ upload, file, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', upload.upload_url, true);

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error('Cloudinary returned an invalid response.'));
        }
        return;
      }

      let message = `Upload failed with status ${xhr.status}.`;
      try {
        message = JSON.parse(xhr.responseText)?.error?.message || message;
      } catch {}
      reject(new Error(message));
    };

    xhr.onerror = () => reject(new Error('Network error while uploading file.'));

    const data = new FormData();
    data.append('file', file);
    data.append('api_key', upload.api_key);
    data.append('timestamp', String(upload.timestamp));
    data.append('signature', upload.signature);
    data.append('public_id', upload.public_id);
    data.append('overwrite', String(upload.overwrite));
    xhr.send(data);
  });
}
