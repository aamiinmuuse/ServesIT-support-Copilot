import { HttpError } from "./errors";

export const PRIORITIES = ["low", "medium", "high", "critical"] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface ChatInput {
  message: string;
  customerId: string;
}

export interface TicketInput {
  subject: string;
  description: string;
  priority: Priority;
  customerId: string;
}

export type Validator<T> = (body: unknown) => T;

const CUSTOMER_ID_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_SUBJECT_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 5000;

function asObject(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Request body must be a JSON object");
  }
  return body as Record<string, unknown>;
}

/** Returns the trimmed text, or records why the field is invalid. */
function readText(
  body: Record<string, unknown>,
  field: string,
  maxLength: number,
  errors: string[],
): string {
  const value = body[field];

  if (typeof value !== "string" || value.trim() === "") {
    errors.push(`${field} is required and must be a non-empty string`);
    return "";
  }

  const text = value.trim();
  if (text.length > maxLength) {
    errors.push(`${field} must be at most ${maxLength} characters`);
  }
  return text;
}

function readCustomerId(
  body: Record<string, unknown>,
  errors: string[],
): string {
  const value = body.customerId;

  if (typeof value !== "string" || !CUSTOMER_ID_PATTERN.test(value)) {
    errors.push(
      "customerId is required and must be 3-64 characters: letters, numbers, '_' or '-'",
    );
    return "";
  }
  return value;
}

function assertValid(errors: string[]): void {
  if (errors.length > 0) {
    throw new HttpError(400, errors.join("; "));
  }
}

export const validateChat: Validator<ChatInput> = (body) => {
  const data = asObject(body);
  const errors: string[] = [];

  const message = readText(data, "message", MAX_MESSAGE_LENGTH, errors);
  const customerId = readCustomerId(data, errors);

  assertValid(errors);
  return { message, customerId };
};

export const validateTicket: Validator<TicketInput> = (body) => {
  const data = asObject(body);
  const errors: string[] = [];

  const subject = readText(data, "subject", MAX_SUBJECT_LENGTH, errors);
  const description = readText(
    data,
    "description",
    MAX_DESCRIPTION_LENGTH,
    errors,
  );
  const priority = PRIORITIES.find((p) => p === data.priority);
  if (!priority) {
    errors.push(`priority must be one of: ${PRIORITIES.join(", ")}`);
  }
  const customerId = readCustomerId(data, errors);

  assertValid(errors);
  return { subject, description, priority: priority as Priority, customerId };
};
