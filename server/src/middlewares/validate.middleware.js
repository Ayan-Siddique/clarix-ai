// server/src/middlewares/validate.middleware.js

import { validationResult } from "express-validator";
import  ApiError  from "../utils/ApiError.js";

/**
 * Reads the result of express-validator checks that ran before this middleware.
 * If any validation failed, throws a 422 with all error messages joined.
 * If clean, calls next() and the request continues to the controller.
 */
export const validate = (req, _res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg).join(". ");
    return next(new ApiError(422, messages));
  }

  next();
};