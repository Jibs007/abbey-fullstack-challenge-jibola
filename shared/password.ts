// One list for both sides: the sign up page shows it and the server enforces it.
export const PASSWORD_RULES = [
  { label: '8 or more characters', test: (p: string) => p.length >= 8 },
  { label: 'Upper and lower case', test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: 'A number', test: (p: string) => /\d/.test(p) },
  { label: 'A symbol, like ! or #', test: (p: string) => /[^A-Za-z0-9\s]/.test(p) },
];

export const isStrongPassword = (password: string) => PASSWORD_RULES.every((rule) => rule.test(password));
