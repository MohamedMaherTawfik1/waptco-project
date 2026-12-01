import { ValidationError } from 'class-validator';

/**
 * Recursively extracts keyed field error messages from an array of class-validator ValidationError objects.
 * Supports nested objects and preserves constraint messages or error keys for localization.
 */
export function collectValidationErrors(
  errors: ValidationError[],
  prefix = '',
): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const error of errors) {
    const path = prefix
      ? `${prefix}.${error.property}`
      : error.property || 'field';
    const messages = Object.values(error.constraints || {});
    if (messages.length) {
      fields[path] = messages;
    }
    if (error.children?.length) {
      Object.assign(fields, collectValidationErrors(error.children, path));
    }
  }
  return fields;
}
