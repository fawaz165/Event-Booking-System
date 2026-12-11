import { BadRequestError } from './errors.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireNonEmptyString(value: unknown, fieldName: string, minLength = 1): string {
  if (typeof value !== 'string') {
    throw new BadRequestError(`${fieldName} must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed.length < minLength) {
    throw new BadRequestError(
      minLength === 1
        ? `${fieldName} is required`
        : `${fieldName} must be at least ${minLength} characters`
    );
  }
  return trimmed;
}

export function validateEmail(value: unknown): string {
  const email = requireNonEmptyString(value, 'Email').toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new BadRequestError('Please provide a valid email address');
  }
  return email;
}

export function parsePositiveIntId(rawId: string, label = 'ID'): number {
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new BadRequestError(`Invalid ${label}`);
  }
  return parsed;
}

export function parseIsoDateTime(value: unknown, fieldName = 'dateTime'): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`${fieldName} is required`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${fieldName} must be a valid date and time`);
  }
  return parsed.toISOString();
}

export function parseNonNegativeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new BadRequestError(`${fieldName} must be a non-negative number`);
  }
  return Math.round(value * 100) / 100;
}

export function parseWholeNumber(
  value: unknown,
  fieldName: string,
  minValue = 0
): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minValue) {
    throw new BadRequestError(
      `${fieldName} must be a whole number of at least ${minValue}`
    );
  }
  return value;
}
