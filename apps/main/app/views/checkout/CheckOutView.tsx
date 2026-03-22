'use client';

import { useCart } from '@/app/hooks/useCart';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, SubmitHandler, SubmitErrorHandler, Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { checkoutSchema, CheckoutFormData } from '@/app/schema/billingform.schema';
import CheckoutSteps from '@/app/(shop)/checkout/components/CheckoutSteps';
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
    resolver: zodResolver(checkoutSchema) as Resolver<CheckoutFormData>,
    mode: 'onTouched', // Báo lỗi khi chạm vào rồi bỏ qua
    reValidateMode: 'onChange', // Xóa lỗi NGAY LẬP TỨC khi đang gõ đúng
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
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (mounted && items.length === 0) {
      router.push('/cart');
    }
  }, [mounted, items.length, router]);

  if (!mounted || items.length === 0) return null;

  const onSubmit: SubmitHandler<CheckoutFormData> = async (data) => {
    setIsSubmitting(true);
    console.log('Form Data Success:', data);

    // Giả lập gọi API thanh toán
    await new Promise((resolve) => setTimeout(resolve, 2000));

    setIsSubmitting(false);
    clearCart();
    router.push('/checkout/order');
  };

  const onError: SubmitErrorHandler<CheckoutFormData> = (formErrors) => {
    console.log('Validation Errors:', formErrors);

    // Ưu tiên cuộn đến Billing Container nếu có lỗi trong đó
    const hasBillingErrors = Object.keys(formErrors).some(
      (key) =>
        key.startsWith('billing_') || key === 'account_password' || key.startsWith('shipping_'),
    );

    if (hasBillingErrors) {
      setTimeout(() => {
        const container = document.querySelector('.billing-form-container');
        if (container) {
          const headerHeight =
            document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
          const elementPosition = container.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = elementPosition - headerHeight - 20;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      }, 50);
    } else {
      // Tìm ô lỗi đầu tiên theo name attribute để cuộn đến
      const firstErrorKey = Object.keys(formErrors)[0];
      if (firstErrorKey) {
        const errorElements = document.getElementsByName(firstErrorKey);
        const errorElement = errorElements[0];
        if (errorElement) {
          const headerHeight =
            document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
          const elementPosition = errorElement.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = elementPosition - headerHeight - 100; // Cuộn sâu hơn để thấy label

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      }
    }
  };

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-12">
          <CheckoutSteps currentStep={2} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Form Details */}
          <div className="lg:col-span-7 space-y-8">
            <CouponLoginToggles />

            <form
              id="checkout-form"
              onSubmit={handleSubmit(onSubmit, onError)}
              noValidate
              className="space-y-8"
            >
              <div className="bg-white border border-zinc-100 shadow-sm overflow-hidden">
                <BillingForm
                  register={register}
                  errors={errors}
                  shipToDifferent={shipToDifferent}
                  setShipToDifferent={(val) => setValue('ship_to_different', val)}
                  createAccount={createAccount}
                  setCreateAccount={(val) => setValue('create_account', val)}
                />
              </div>

              <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
                <ShippingOptions />
              </div>
            </form>
          </div>
          {/* Right Column: Order Summary & Review */}
          <div className="lg:col-span-5 relative">
            <div className="sticky top-10 space-y-6">
              <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
                <OrderReview />
              </div>

              <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
                <PaymentSection />
              </div>

              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className="w-full bg-zinc-900 text-white py-5 rounded-none font-bold text-sm hover:bg-color-primary-500 transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] uppercase tracking-[0.2em] flex items-center justify-between px-10 overflow-hidden relative group shadow-xl hover:shadow-color-primary-500/20"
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
                    <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-linear-to-r from-transparent to-white/10 opacity-40 group-hover:animate-shine" />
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
