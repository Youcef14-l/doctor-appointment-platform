/**
 * Sends a standardized JSON success response.
 *
 * @param {import("express").Response} res
 * @param {Object} options
 * @param {number} [options.statusCode=200]
 * @param {string} [options.message="Success"]
 * @param {unknown} [options.data=null]
 * @param {Object} [options.meta]
 */
export function sendSuccess(
  res,
  { statusCode = 200, message = "Success", data = null, meta = undefined } = {},
) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

/**
 * Sends a standardized JSON error response.
 *
 * @param {import("express").Response} res
 * @param {Object} options
 * @param {number} [options.statusCode=500]
 * @param {string} [options.message="Internal server error"]
 * @param {Array<Object>} [options.errors=[]]
 */
export function sendError(
  res,
  { statusCode = 500, message = "Internal server error", errors = [] } = {},
) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}
