/**
 * Validates an email address (example utility)
 */
export const isValidEmail = (email: string): boolean => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};
export * from './date';
export * from './currency';
export * from './numeric';
export * from './invoice';
export * from './payment-summary';
export * from './tax';
