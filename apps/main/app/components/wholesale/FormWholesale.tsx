import type { User } from '@/app/(shop)/store/useAuthStore';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { useCreateWholesaleApplication } from '@/app/hooks/useWholesaleApplication';
import {
  wholesaleApplicationSchema,
  type WholesaleApplicationFormData,
} from '@/app/schema/wholesale.schema';
import { DEFAULT_STOREFRONT_FOOTER_CONFIG } from '@repo/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { CheckCircle, HelpCircle, Loader2, Mail, MapPin, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function FormWholesale({
  showWholesaleModal,
  user,
  setShowWholesaleModal,
}: {
  showWholesaleModal: boolean;
  user: User | null;
  setShowWholesaleModal: (show: boolean) => void;
}) {
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState<WholesaleApplicationFormData>({
    name: '',
    email: '',
    phone: '',
    postcode: '',
    address: '',
    salonName: '',
    message: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const createWholesaleApplication = useCreateWholesaleApplication();
  const { data: storefrontSetting } = useStorefrontSetting();
  const footerConfig = storefrontSetting?.footer_config ?? DEFAULT_STOREFRONT_FOOTER_CONFIG;
  const phoneHref = footerConfig.phone ? `tel:${footerConfig.phone.replace(/[^\d+]/g, '')}` : '#';
  const emailHref = footerConfig.email ? `mailto:${footerConfig.email}` : '#';
  const addressHref = footerConfig.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(footerConfig.address)}`
    : '/contact';

  useEffect(() => {
    if (showWholesaleModal) {
      setFormData({
        name: user?.full_name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        postcode: '',
        address: '',
        salonName: '',
        message: 'Request for Wholesale salon membership',
      });
      setFormErrors({});
      setFormSubmitted(false);
    }
  }, [showWholesaleModal, user]);

  const validateForm = () => {
    const result = wholesaleApplicationSchema.safeParse(formData);

    if (result.success) {
      setFormErrors({});
      return true;
    }

    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && !errors[key]) {
        errors[key] = issue.message;
      }
    }

    setFormErrors(errors);
    return false;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await createWholesaleApplication.mutateAsync({
        full_name: formData.name,
        email: formData.email,
        phone: formData.phone,
        postcode: formData.postcode,
        address: formData.address,
        business_name: formData.salonName,
        message: formData.message,
      });
      setFormSubmitted(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not submit your wholesale request. Please try again.';
      setFormErrors({ form: message });
    }
  };

  const isSubmitting = createWholesaleApplication.isPending;
  return (
    <Dialog open={showWholesaleModal} onOpenChange={setShowWholesaleModal}>
      <DialogContent className="w-full max-w-full sm:max-w-2xl h-full sm:h-auto max-h-screen sm:max-h-[90vh] p-6 rounded-none border-0 sm:border border-zinc-200 bg-white shadow-2xl md:overflow-y-hidden overflow-y-scroll">
        <DialogHeader className="flex flex-col items-center text-center space-y-3 pb-2">
          <div className="w-12 h-12 rounded-full bg-primary-50 flex items-center justify-center text-primary-400 border border-primary-100/30">
            <HelpCircle className="w-5 h-5" />
          </div>
          <DialogTitle className="text-sm font-medium uppercase tracking-[0.2em] text-primary-400 leading-tight">
            Wholesale Pricing
          </DialogTitle>
          <DialogDescription className="text-xs text-primary-400 uppercase tracking-widest font-medium text-center leading-relaxed">
            Wholesale pricing is reserved exclusively for salon members.
          </DialogDescription>
        </DialogHeader>

        {!formSubmitted ? (
          <form noValidate onSubmit={handleFormSubmit} className="space-y-4 my-2">
            {formErrors.form && (
              <p className="border border-red-100 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-600">
                {formErrors.form}
              </p>
            )}
            <div className="space-y-1">
              <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider block text-left">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Jane Doe"
                className={`w-full rounded-none border ${formErrors.name ? 'border-red-500' : 'border-zinc-200'} px-3 py-2 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
              />
              {formErrors.name && (
                <p className="text-[10px] text-red-500 font-medium mt-0.5 text-left">
                  {formErrors.name}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider block text-left">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  maxLength={160}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="name@example.com"
                  className={`w-full rounded-none border ${formErrors.email ? 'border-red-500' : 'border-zinc-200'} px-3 py-2 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
                />
                {formErrors.email && (
                  <p className="text-[10px] text-red-500 font-medium mt-0.5 text-left">
                    {formErrors.email}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider block text-left">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  pattern="[0-9+\s-]{10,15}"
                  maxLength={15}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. +44 73 8370 8370"
                  className={`w-full rounded-none border ${formErrors.phone ? 'border-red-500' : 'border-zinc-200'} px-3 py-2 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
                />
                {formErrors.phone && (
                  <p className="text-[10px] text-red-500 font-medium mt-0.5 text-left">
                    {formErrors.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider block text-left">
                Postcode <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={12}
                value={formData.postcode}
                onChange={(e) => setFormData({ ...formData, postcode: e.target.value })}
                placeholder="e.g. SW1A 1AA"
                className={`w-full rounded-none border ${formErrors.postcode ? 'border-red-500' : 'border-zinc-200'} px-3 py-2 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
              />
              {formErrors.postcode && (
                <p className="text-[10px] text-red-500 font-medium mt-0.5 text-left">
                  {formErrors.postcode}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider block text-left">
                Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={255}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="e.g. 12 King Street, London"
                className={`w-full rounded-none border ${formErrors.address ? 'border-red-500' : 'border-zinc-200'} px-3 py-2 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
              />
              {formErrors.address && (
                <p className="text-[10px] text-red-500 font-medium mt-0.5 text-left">
                  {formErrors.address}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider block text-left">
                Salon / Business Name
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={formData.salonName}
                onChange={(e) => setFormData({ ...formData, salonName: e.target.value })}
                placeholder="e.g. Glow Nails Salon"
                className={`w-full rounded-none border ${formErrors.salonName ? 'border-red-500' : 'border-zinc-200'} px-3 py-2 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
              />
              {formErrors.salonName && (
                <p className="text-[10px] text-red-500 font-medium mt-0.5 text-left">
                  {formErrors.salonName}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider block text-left">
                Message / Note
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="e.g. I would like to request access to salon wholesale pricing."
                className="w-full rounded-none border border-zinc-200 px-3 py-2 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-primary-400 text-white text-[11px] font-medium uppercase tracking-[0.2em] hover:bg-primary-500 transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending Request...
                </>
              ) : (
                'Submit Salon Request'
              )}
            </button>
          </form>
        ) : (
          <div className="my-4 py-6 px-4 text-center flex flex-col items-center space-y-3 bg-zinc-50 border border-zinc-100">
            <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-500 border border-green-100">
              <CheckCircle className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-zinc-950 uppercase tracking-wider">
              Request Submitted!
            </p>
            <p className="text-[11px] text-zinc-600 leading-relaxed max-w-xs">
              Thank you! We have received your request for wholesale salon pricing. Our team will
              review your info and get back to you within 24 hours.
            </p>
          </div>
        )}

        <div className="flex flex-col items-center gap-2 border-t border-zinc-100 pt-4 mt-2">
          <span className="text-[9px] font-medium text-primary-400 uppercase tracking-[0.18em]">
            Or Contact Admin Directly
          </span>
          <div className="flex items-center gap-4">
            <a
              href={phoneHref}
              className="w-10 h-10 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-primary-400 hover:border-primary-200 hover:bg-primary-50/50 transition-all cursor-pointer"
              title={footerConfig.phone ? `Call ${footerConfig.phone}` : 'Call Admin'}
            >
              <Phone className="w-4 h-4" />
            </a>
            <a
              href={emailHref}
              className="w-10 h-10 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-primary-400 hover:border-primary-200 hover:bg-primary-50/50 transition-all cursor-pointer"
              title={footerConfig.email ? `Email ${footerConfig.email}` : 'Email Admin'}
            >
              <Mail className="w-4 h-4" />
            </a>

            <a
              href={addressHref}
              target={footerConfig.address ? '_blank' : undefined}
              rel={footerConfig.address ? 'noopener noreferrer' : undefined}
              className="w-10 h-10 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-primary-400 hover:border-primary-200 hover:bg-primary-50/50 transition-all cursor-pointer"
              title={footerConfig.address ? footerConfig.address : 'Go to Contact Page'}
            >
              <MapPin className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* <div className="flex justify-end gap-2 mt-4 border-t border-zinc-100 pt-3">
          <button
            type="button"
            onClick={() => setShowWholesaleModal(false)}
            className="w-full h-11 bg-zinc-100 text-zinc-600 text-[11px] font-medium uppercase tracking-[0.2em] hover:bg-zinc-200 transition-colors active:scale-[0.98] cursor-pointer"
          >
            Close
          </button>
        </div> */}
      </DialogContent>
    </Dialog>
  );
}
