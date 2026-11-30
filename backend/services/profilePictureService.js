const { randomUUID } = require('crypto');
const sharp = require('sharp');

const cloudinary = require('../config/cloudinary');

const uploadProfilePicture = async (file) => {
    const requiredVariables = [
        'CLOUDINARY_CLOUD_NAME',
        'CLOUDINARY_API_KEY',
        'CLOUDINARY_API_SECRET'
    ];

    if (requiredVariables.some((name) => !process.env[name])) {
        throw new Error('Cloudinary configuration is missing');
    }

    let imageBuffer;

    try {
        const image = sharp(file.buffer, {
            limitInputPixels: 20_000_000,
            animated: false
        });

        const metadata = await image.metadata();

        if (!['jpeg', 'png', 'webp'].includes(metadata.format)) {
            throw new Error('Unsupported image format');
        }

        imageBuffer = await image
            .rotate()
            .resize({
                width: 600,
                height: 600,
                fit: 'inside',
                withoutEnlargement: true
            })
            .webp({ quality: 80 })
            .toBuffer();
    } catch {
        const error = new Error(
            'Upload a valid JPEG, PNG, or WebP image'
        );

        error.status = 400;
        throw error;
    }

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: 'image',
                public_id: `comp3123/employees/${randomUUID()}`,
                overwrite: false,
                allowed_formats: ['webp']
            },
            (error, result) => {
                if (error) {
                    return reject(
                        new Error('Profile picture upload failed')
                    );
                }

                resolve({
                    url: result.secure_url,
                    publicId: result.public_id
                });
            }
        );

        stream.end(imageBuffer);
    });
};

const deleteProfilePicture = async (publicId) => {
    if (!publicId) {
        return;
    }

    await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true
    });
};

module.exports = {
    uploadProfilePicture,
    deleteProfilePicture
};