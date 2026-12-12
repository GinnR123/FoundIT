const { v2: cloudinary } = require('cloudinary');

const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
};

const getConfiguredCloudinary = () => {
  if (!isCloudinaryConfigured()) {
    const err = new Error('Image upload service is not configured on the server.');
    err.status = 503;
    throw err;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });

  return cloudinary;
};

const uploadImageBuffer = (buffer, options = {}) => {
  const client = options.cloudinaryClient || getConfiguredCloudinary();
  const folder = options.folder || 'foundit/items';

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder,
        resource_type: 'image'
      },
      (error, result) => {
        if (error) {
          const uploadErr = new Error(error.message || 'Cloudinary upload failed');
          uploadErr.status = error.http_code && error.http_code >= 400 && error.http_code < 500
            ? error.http_code
            : 502;
          return reject(uploadErr);
        }

        if (!result || !result.secure_url || !result.public_id) {
          const invalidErr = new Error('Unexpected response from Cloudinary');
          invalidErr.status = 502;
          return reject(invalidErr);
        }

        resolve({
          image_url: result.secure_url,
          image_public_id: result.public_id
        });
      }
    );

    stream.end(buffer);
  });
};

const deleteImage = async (publicId, options = {}) => {
  if (!publicId) return;
  const client = options.cloudinaryClient || getConfiguredCloudinary();
  const result = await client.uploader.destroy(publicId, { resource_type: 'image' });
  if (result?.result !== 'ok' && result?.result !== 'not found') {
    const err = new Error('Cloudinary could not remove the previous image.');
    err.status = 502;
    throw err;
  }
};

module.exports = {
  uploadImageBuffer,
  deleteImage,
  isCloudinaryConfigured
};
