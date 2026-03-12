/**
 * Email and Date validators for HeigenKiosk.
 * Used in CustomerFormModal, api/client, and anywhere email/date input is validated.
 */

// RFC 5322 simplified: local@domain.tld (covers most real-world emails)
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

// YYYY-MM-DD
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validate email format.
 * @param {string} email - Raw email string
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateEmail(email) {
  const trimmed = (email || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Email is required' };
  }
  if (trimmed.length > 254) {
    return { valid: false, error: 'Email is too long' };
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return { valid: false, error: 'Invalid email format' };
  }
  return { valid: true };
}

/**
 * Validate date string (YYYY-MM-DD).
 * - Must match YYYY-MM-DD format
 * - Must be a valid calendar date (no Feb 30, etc.)
 * - Optional: allowPast=false rejects past dates (for preferred booking date)
 *
 * @param {string} dateStr - Date string (e.g. "2025-03-15")
 * @param {{ required?: boolean, allowPast?: boolean }} options
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateDate(dateStr, options = {}) {
  const { required = false, allowPast = true } = options;
  const trimmed = (dateStr || '').trim();

  if (!trimmed) {
    if (required) {
      return { valid: false, error: 'Date is required' };
    }
    return { valid: true };
  }

  if (!DATE_REGEX.test(trimmed)) {
    return { valid: false, error: 'Use YYYY-MM-DD format' };
  }

  const [y, m, d] = trimmed.split('-').map(Number);
  const date = new Date(y, m - 1, d);

  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return { valid: false, error: 'Invalid date' };
  }

  if (!allowPast) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today) {
      return { valid: false, error: 'Date cannot be in the past' };
    }
  }

  return { valid: true };
}
