'use client';

import { ShippingFeeListView } from './ShippingFeeListView';

export function ShippingFeeFormView(props: { feeId?: string; mode?: 'create' | 'edit' }) {
  void props;
  return <ShippingFeeListView />;
}
