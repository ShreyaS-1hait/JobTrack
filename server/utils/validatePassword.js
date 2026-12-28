const PASSWORD_RULES = [
  { key: 'length', label: 'at least 8 characters', test: (pw) => pw.length >= 8 },
  { key: 'uppercase', label: '1 uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'lowercase', label: '1 lowercase letter', test: (pw) => /[a-z]/.test(pw) },
  { key: 'number', label: '1 number', test: (pw) => /[0-9]/.test(pw) },
  { key: 'special', label: '1 special character', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export function validatePassword(password) {
  if (typeof password !== 'string' || !password) {
    return { valid: false, message: 'Password is required' };
  }

  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password)).map(
    (rule) => rule.label
  );

  if (missing.length > 0) {
    return {
      valid: false,
      message: `Password must include ${missing.join(', ')}.`,
    };
  }

  return { valid: true, message: '' };
}
