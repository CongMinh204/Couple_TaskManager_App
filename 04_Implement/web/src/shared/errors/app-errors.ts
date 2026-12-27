/** Application errors and their HTTP status (SDD 5.5, table 100). */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message?: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message ?? code);
  }
}

export class ValidationError extends AppError {
  constructor(fields: Record<string, string>, code = "MSG02") {
    super(400, code, "validation failed", fields);
  }
}

export class UnauthorizedError extends AppError {
  constructor(cause?: unknown) {
    super(401, "UNAUTHORIZED", "sign-in required");
    this.cause = cause;
  }
}

export class ForbiddenError extends AppError {
  constructor() {
    super(403, "MSG18", "read-only for the partner");
  }
}

export class NotFoundError extends AppError {
  constructor() {
    super(404, "NOT_FOUND", "not found");
  }
}

/** Wrong, used, expired or own invite code (MSG24). */
export class InvalidCodeError extends AppError {
  constructor() {
    super(400, "MSG24", "invalid invite code");
  }
}

/** One of the two users already has a partner (MSG25). */
export class AlreadyPairedError extends AppError {
  constructor() {
    super(409, "MSG25", "already paired");
  }
}

/** The push service did not take the first notification of a device (MSG16). */
export class NotDeliveredError extends AppError {
  constructor() {
    super(502, "MSG16", "the push service refused");
  }
}

/** 5 wrong codes within 15 minutes (MSG26). */
export class LockedError extends AppError {
  constructor() {
    super(429, "MSG26", "too many wrong codes");
  }
}
