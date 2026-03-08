'use client';

import React, { useState, useRef, useEffect } from 'react';
import { cn } from '../../../lib/utils';
import { ChevronDown, MapPin, Check } from 'lucide-react';

interface BillingFormProps {
  className?: string;
}

const InputField = ({
  label,
  required,
  type = 'text',
  placeholder,
  containerClassName,
  name,
}: {
  label: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  containerClassName?: string;
  name?: string;
}) => (
  <div className={cn('space-y-1 scroll-mt-32', containerClassName)}>
    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1">
      {label}
      {required && <span className="text-pink-500 font-bold">*</span>}
    </label>
    <input
      type={type}
      name={name}
      placeholder={placeholder}
      required={required}
      className="w-full bg-white border border-gray-200 p-2.5 rounded-none focus:outline-none focus:border-zinc-900 transition-all text-xs font-medium placeholder:text-gray-300"
    />
  </div>
);

export default function BillingForm({ className }: BillingFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [shipToDifferent, setShipToDifferent] = useState(false);
  const [createAccount, setCreateAccount] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const shippingRef = useRef<HTMLDivElement>(null);
  const createAccountRef = useRef<HTMLDivElement>(null);
  const shippingToggleRef = useRef<HTMLDivElement>(null);

  // Tự động mở form nếu có lỗi bên trong (event bubbling)
  useEffect(() => {
    const handleInvalid = (e: Event) => {
      if (!isOpen) {
        setIsOpen(true);
      }
    };

    const current = containerRef.current;
    if (current) {
      current.addEventListener('invalid', handleInvalid, true);
    }
    return () => {
      if (current) {
        current.removeEventListener('invalid', handleInvalid, true);
      }
    };
  }, [isOpen]);

  const toggleOpen = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);

    if (!nextState) return;

    // Cuộn đến TOÀN BỘ CONTAINER (khung viền ngoài cùng) để hiển thị đầy đủ bối cảnh
    // Dùng scrollIntoView giúp trình duyệt tự căn chỉnh theo scroll-mt-32 của container
    setTimeout(() => {
      containerRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 350); // Đợi form bắt đầu mở rộng để cuộn chính xác
  };

  const handleCreateAccountToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setCreateAccount(isChecked);

    // Đồng bộ logic cuộn chuẩn xác 15px cho phần Create Account
    setTimeout(
      () => {
        if (createAccountRef.current) {
          const headerHeight =
            document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
          const elementPosition =
            createAccountRef.current.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = elementPosition - headerHeight - 15;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      },
      isChecked ? 100 : 300,
    );
  };

  const handleShippingToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setShipToDifferent(isChecked);

    // Dù bật hay tắt, chúng ta đều cuộn để giữ ô tích chọn ở vị trí chuẩn (cách Header 15px)
    // Điều này giúp người dùng không bị "hẫng" khi nội dung co giãn đột ngột
    setTimeout(
      () => {
        if (shippingToggleRef.current) {
          const headerHeight =
            document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
          const elementPosition =
            shippingToggleRef.current.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = elementPosition - headerHeight - 15;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      },
      isChecked ? 100 : 300,
    ); // Khi tắt (isChecked=false) đợi lâu hơn một chút để animation co lại bắt đầu
  };

  return (
    /* Đặt scroll-mt-32 ở đây để khi Place Order, nó cuộn đến cả cái khung này */
    <div
      id="billing-form-section"
      ref={containerRef}
      className={cn(
        'animate-in fade-in duration-700 billing-form-container scroll-mt-32',
        className,
      )}
    >
      {/* Toggle Header */}
      <div
        id="billing-details-header"
        ref={headerRef}
        onClick={toggleOpen}
        className={cn(
          'flex items-center justify-between p-5 border cursor-pointer transition-all duration-300 group bg-white',
          isOpen ? 'border-zinc-900' : 'border-gray-100 hover:border-zinc-900',
        )}
      >
        <div className="flex items-center gap-4">
          <MapPin
            size={18}
            className={cn(
              'transition-colors',
              isOpen ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-900',
            )}
          />
          <div>
            <p
              className={cn(
                'text-xs font-bold uppercase tracking-widest transition-colors',
                isOpen ? 'text-zinc-900' : 'text-zinc-500 group-hover:text-zinc-900',
              )}
            >
              Billing Details{' '}
              <span className="text-pink-500 ml-1 hidden md:inline">
                PLEASE ENTER YOUR SHIPPING INFORMATION
              </span>
            </p>
          </div>
        </div>
        <ChevronDown
          size={18}
          className={cn(
            'transition-all duration-300',
            isOpen ? 'rotate-180 text-zinc-900' : 'text-zinc-300 group-hover:text-zinc-900',
          )}
        />
      </div>

      {/* Expandable Content */}
      <div
        className={cn(
          'overflow-hidden transition-all duration-500 ease-in-out border-x border-b border-gray-100 bg-white',
          isOpen
            ? 'max-h-[3000px] opacity-100 p-6 visible'
            : 'max-h-0 opacity-0 p-0 invisible border-none',
        )}
      >
        <div className="space-y-6">
          <InputField
            label="Email address"
            type="email"
            required
            name="billing_email"
            placeholder="Email address"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <InputField
              label="First name"
              required
              name="billing_first_name"
              placeholder="First name"
            />
            <InputField
              label="Last name"
              required
              name="billing_last_name"
              placeholder="Last name"
            />
          </div>

          <InputField
            label="Company name (optional)"
            name="billing_company"
            placeholder="Company name"
          />

          <div className="space-y-1 scroll-mt-32">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1">
              Country / Region <span className="text-pink-500 font-bold">*</span>
            </label>
            <select
              name="billing_country"
              required
              className="w-full bg-white border border-gray-200 p-2.5 rounded-none focus:outline-none focus:border-zinc-900 transition-all text-xs font-medium appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22currentColor%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%20%2F%3E%3C%2Fsvg%3E')] bg-[length:1rem_1rem] bg-[right_1rem_center] bg-no-repeat pr-12"
            >
              <option value="GB">United Kingdom (UK)</option>
              <option value="US">United States (US)</option>
              <option value="VN">Vietnam</option>
            </select>
          </div>

          <InputField
            label="Street address"
            required
            name="billing_address_1"
            placeholder="House number and street name"
          />
          <InputField
            label="Street address line 2 (optional)"
            name="billing_address_2"
            placeholder="Apartment, suite, unit, etc."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <InputField
              label="Town / City"
              required
              name="billing_city"
              placeholder="Town / City"
            />
            <InputField label="County (Optional)" name="billing_state" placeholder="County" />
            <InputField label="Postcode" required name="billing_postcode" placeholder="Postcode" />
          </div>

          <InputField
            label="Phone"
            type="tel"
            required
            name="billing_phone"
            placeholder="Phone number"
          />

          {/* Checkboxes */}
          <div className="pt-4 space-y-4">
            <div ref={createAccountRef} className="scroll-mt-32">
              <label className="flex items-center gap-3 cursor-pointer group w-fit">
                <div className="relative w-4 h-4">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={createAccount}
                    onChange={handleCreateAccountToggle}
                  />
                  <div className="w-4 h-4 border border-zinc-200 rounded-none transition-all bg-white peer-checked:bg-pink-500 peer-checked:border-pink-500" />
                  <div className="absolute inset-0 scale-0 peer-checked:scale-100 transition-transform duration-200 text-white flex items-center justify-center">
                    <Check size={12} strokeWidth={4} />
                  </div>
                </div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest group-hover:text-pink-500 transition-colors">
                  Create an account?
                </span>
              </label>
            </div>

            {createAccount && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <InputField
                  label="Account password"
                  type="password"
                  required
                  name="account_password"
                  placeholder="Password"
                />
              </div>
            )}

            <div ref={shippingToggleRef} className="scroll-mt-32">
              <label className="flex items-center gap-3 cursor-pointer group w-fit">
                <div className="relative w-4 h-4">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={shipToDifferent}
                    onChange={handleShippingToggle}
                  />
                  <div className="w-4 h-4 border border-zinc-200 rounded-none transition-all bg-white peer-checked:bg-pink-500 peer-checked:border-pink-500" />
                  <div className="absolute inset-0 scale-0 peer-checked:scale-100 transition-transform duration-200 text-white flex items-center justify-center">
                    <Check size={12} strokeWidth={4} />
                  </div>
                </div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest group-hover:text-pink-500 transition-colors">
                  Ship to a different address?
                </span>
              </label>
            </div>

            <div
              ref={shippingRef}
              className={cn(
                'overflow-hidden transition-all duration-500 ease-in-out scroll-mt-40',
                shipToDifferent
                  ? 'max-h-[2000px] opacity-100 mt-4 pt-4 border-t border-gray-50 visible'
                  : 'max-h-0 opacity-0 p-0 m-0 invisible border-none',
              )}
            >
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputField
                    label="First name"
                    required={shipToDifferent}
                    name="shipping_first_name"
                    placeholder="First name"
                  />
                  <InputField
                    label="Last name"
                    required={shipToDifferent}
                    name="shipping_last_name"
                    placeholder="Last name"
                  />
                </div>

                <InputField
                  label="Company name (optional)"
                  name="shipping_company"
                  placeholder="Company name"
                />

                <div className="space-y-1 scroll-mt-32">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1">
                    Country / Region{' '}
                    <span className={cn('text-pink-500 font-bold', !shipToDifferent && 'hidden')}>
                      *
                    </span>
                  </label>
                  <select
                    name="shipping_country"
                    required={shipToDifferent}
                    className="w-full bg-white border border-gray-200 p-2.5 rounded-none focus:outline-none focus:border-zinc-900 transition-all text-xs font-medium appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22currentColor%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%20%2F%3E%3C%2Fsvg%3E')] bg-[length:1rem_1rem] bg-[right_1rem_center] bg-no-repeat pr-12"
                  >
                    <option value="GB">United Kingdom (UK)</option>
                    <option value="US">United States (US)</option>
                    <option value="VN">Vietnam</option>
                  </select>
                </div>

                <InputField
                  label="Street address"
                  required={shipToDifferent}
                  name="shipping_address_1"
                  placeholder="House number and street name"
                />
                <InputField
                  label="Street address line 2 (optional)"
                  name="shipping_address_2"
                  placeholder="Apartment, suite, unit, etc."
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <InputField
                    label="Town / City"
                    required={shipToDifferent}
                    name="shipping_city"
                    placeholder="Town / City"
                  />
                  <InputField
                    label="County (optional)"
                    name="shipping_state"
                    placeholder="County"
                  />
                  <InputField
                    label="Postcode"
                    required={shipToDifferent}
                    name="shipping_postcode"
                    placeholder="Postcode"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
