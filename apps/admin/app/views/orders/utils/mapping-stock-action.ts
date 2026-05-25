export function mapStockActionToDisplayText(action?: string): string {
  switch (action) {
    case 'REFUND_AND_SHIP_REMAINDER':
      return 'Refund and Ship Remainder';
    case 'CONTACT_CUSTOMER':
      return 'Contact Customer';
    default:
      return action || '';
  }
}
