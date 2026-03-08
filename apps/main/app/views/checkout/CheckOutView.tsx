'use client';

import { useCart } from '@/app/hooks/useCart';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { checkoutSchema, CheckoutFormData } from '@/app/schema/billingform.schema';
import CheckoutSteps from '@/app/checkout/components/CheckoutSteps';
import BillingForm from '@/app/components/checkout/BillingForm';
import OrderReview from '@/app/components/checkout/OrderReview';
import PaymentSection from '@/app/components/checkout/PaymentSection';
import CouponLoginToggles from '@/app/components/checkout/CouponLoginToggles';
import ShippingOptions from '@/app/components/checkout/ShippingOptions';

export default function CheckOutView() {
  const { items, getTotalPrice, clearCart } = useCart();
  const [mounted, setMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      create_account: false,
      ship_to_different: false,
      billing_country: 'GB',
    },
  });

  // Theo dõi trạng thái checkbox để hiển thị UI tương ứng
  const shipToDifferent = watch('ship_to_different');
  const createAccount = watch('create_account');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && items.length === 0) {
      router.push('/cart');
    }
  }, [mounted, items.length, router]);

  if (!mounted || items.length === 0) return null;

  const onSubmit = async (data: CheckoutFormData) => {
    setIsSubmitting(true);
    console.log('Form Data Success:', data);

    // Giả lập gọi API thanh toán
    await new Promise((resolve) => setTimeout(resolve, 2000));

    setIsSubmitting(false);
    clearCart();
    router.push('/checkout/order');
  };

  const handleInvalidForm = (e: React.FormEvent) => {
    // Chặn hành vi cuộn mặc định của trình duyệt để tránh giật màn hình
    e.preventDefault();

    const target = e.target as HTMLInputElement;
    const form = target.form;
    if (!form) return;

    // Tìm ô lỗi ĐẦU TIÊN
    const firstInvalid =
      (form.querySelector(':invalid') as HTMLElement) ||
      form.querySelector('[aria-invalid="true"]');

    // Chỉ chạy logic cho ô lỗi đầu tiên
    if (target !== firstInvalid) return;

    // Kiểm tra xem ô lỗi có nằm trong phần Billing Details không
    const isInsideBilling = firstInvalid.closest('.billing-form-container');
    const billingHeader = document.getElementById('billing-details-header');

    if (isInsideBilling && billingHeader) {
      // Cuộn đến Container của Billing Form để hiển thị trọn vẹn
      setTimeout(() => {
        const container = document.querySelector('.billing-form-container');
        container?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 50);
    } else {
      // Nếu lỗi ở phần khác, cuộn trực tiếp đến ô đó
      firstInvalid.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }

    // Focus vào ô lỗi mà không gây giật màn hình
    setTimeout(() => {
      if (firstInvalid instanceof HTMLElement) {
        firstInvalid.focus({ preventScroll: true });
      }
    }, 600);
  };

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10">
          <CheckoutSteps currentStep={2} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          {/* Left Column: Form Details */}
          <div className="lg:col-span-7 space-y-10">
            <CouponLoginToggles />

            <form
              id="checkout-form"
              onSubmit={handleSubmit(onSubmit)}
              onInvalid={handleInvalidForm}
              className="space-y-10"
            >
              <BillingForm
                register={register}
                errors={errors}
                shipToDifferent={shipToDifferent}
                setShipToDifferent={(val) => setValue('ship_to_different', val)}
                createAccount={createAccount}
                setCreateAccount={(val) => setValue('create_account', val)}
              />
              <ShippingOptions />
            </form>
          </div>
          {/* Right Column: Order Summary & Review */}
          <div className="lg:col-span-5 relative">
            <div className="sticky top-10 space-y-6">
              <OrderReview />
              <PaymentSection />

              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className="w-full bg-zinc-900 text-white py-5 rounded-none font-bold text-sm hover:bg-pink-600 transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] uppercase tracking-[0.2em] flex items-center justify-between px-10 overflow-hidden relative group shadow-xl hover:shadow-pink-200"
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center w-full gap-3">
                    <div className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    <span className="animate-pulse">Processing Order...</span>
                  </div>
                ) : (
                  <>
                    <span className="relative z-10 group-hover:translate-x-1 transition-transform duration-500">
                      Place Order
                    </span>
                    <div className="h-px w-12 bg-white/20 group-hover:w-16 transition-all duration-500" />
                    <span className="relative z-10 font-black text-lg group-hover:scale-110 transition-transform duration-500">
                      £{getTotalPrice().toFixed(2)}
                    </span>

                    {/* Decorative Shine Effect */}
                    <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white/10 opacity-40 group-hover:animate-shine" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
