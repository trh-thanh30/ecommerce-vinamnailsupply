/**
 * Maps Stripe error codes to user-friendly messages.
 * @param code Stripe error code
 * @returns Human-readable message
 */
const mapStripeError = (code?: string): string => {
  switch (code) {
    case 'card_declined':
      return 'Your card was declined. Please try another payment method.';
    case 'expired_card':
      return 'Your card has expired. Please use a different card.';
    case 'incorrect_cvc':
      return 'The CVC code is incorrect. Please check and try again.';
    case 'processing_error':
      return 'An error occurred while processing your card. Please try again.';
    case 'rate_limit':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'incomplete_number':
      return 'The card number is incomplete.';
    case 'incomplete_expiry':
      return 'The expiration date is incomplete.';
    case 'incomplete_cvc':
      return 'The CVC code is incomplete.';
    default:
      return 'Payment failed. Please check your details and try again.';
  }
};
export default mapStripeError;
