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
