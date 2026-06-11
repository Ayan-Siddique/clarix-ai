class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;     // validation error array if needed
    this.isOperational = true; // flag to distinguish from unexpected crashes
    Error.captureStackTrace(this, this.constructor);
  }
}

export default ApiError;