import { CouponFormView } from '@/app/views/coupons/CouponFormView';

interface EditCouponPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCouponPage({ params }: EditCouponPageProps) {
  const { id } = await params;
  return <CouponFormView couponId={id} mode="edit" />;
}
