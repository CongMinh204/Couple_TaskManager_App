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
  constructor() {
    super(401, "UNAUTHORIZED", "sign-in required");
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
