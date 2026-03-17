import { CouponFormView } from '@/app/views/coupons/CouponFormView';

interface EditCouponPageProps {
  params: {
    id: string;
  };
}

export default function EditCouponPage({ params }: EditCouponPageProps) {
  return <CouponFormView couponId={params.id} mode="edit" />;
}
