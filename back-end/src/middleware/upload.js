import multer from "multer";
import { BadRequestError } from "../shared/errors/AppError.js";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_PROFILE_IMAGE_BYTES,
} from "../shared/utils/imageUpload.js";

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_PROFILE_IMAGE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIME_TYPES[file.mimetype]) {
      return cb(
        new BadRequestError("Unsupported image format. Allowed formats: JPEG, PNG, WebP."),
      );
    }
    return cb(null, true);
  },
});

export function uploadSingleImage(fieldName = "image") {
  const middleware = upload.single(fieldName);
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(new BadRequestError("Image size must not exceed 5 MB."));
        }
        return next(new BadRequestError(err.message));
      }
      return next(err);
    });
  };
}
