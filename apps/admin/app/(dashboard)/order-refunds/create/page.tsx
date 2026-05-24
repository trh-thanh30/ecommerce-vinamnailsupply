import { OrderRefundFormView } from '@/app/views/orders/OrderRefundFormView';
import { Suspense } from 'react';
import CreateOrderRefundLoading from './loading';

export default function CreateOrderRefundPage() {
  return (
    <Suspense fallback={<CreateOrderRefundLoading />}>
      <OrderRefundFormView />
    </Suspense>
  );
}
