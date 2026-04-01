export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function statusFromError(error: unknown) {
  if (error instanceof ValidationError) {
    return 400;
  }

  if (error instanceof NotFoundError) {
    return 404;
  }

  return 500;
}
