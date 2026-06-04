'use client';

import React, { useState } from 'react';
import { CheckCircle, Loader2 } from 'lucide-react';

export default function ContactForm() {
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'General Inquiry',
    message: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setFormSubmitted(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: 'General Inquiry',
        message: '',
      });
      setFormErrors({});
    }, 1000);
  };

  return (
    <div className="bg-zinc-50 border border-zinc-200 p-6 sm:p-8 rounded-none h-full flex flex-col justify-between">
      {!formSubmitted ? (
        <form onSubmit={handleFormSubmit} className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold text-zinc-950 uppercase tracking-tight">
              Send Us a Message
            </h2>
            <p className="text-xs text-zinc-500 mt-1 uppercase tracking-wider">
              We usually reply within a few hours.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
                Your Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Jane Doe"
                className={`w-full rounded-none border ${formErrors.name ? 'border-red-500' : 'border-zinc-200'} px-4 py-2.5 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
              />
              {formErrors.name && (
                <p className="text-[10px] text-red-500 font-medium mt-0.5">{formErrors.name}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="name@example.com"
                  className={`w-full rounded-none border ${formErrors.email ? 'border-red-500' : 'border-zinc-200'} px-4 py-2.5 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
                />
                {formErrors.email && (
                  <p className="text-[10px] text-red-500 font-medium mt-0.5">{formErrors.email}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+44 73 8370 8370"
                  className={`w-full rounded-none border ${formErrors.phone ? 'border-red-500' : 'border-zinc-200'} px-4 py-2.5 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900`}
                />
                {formErrors.phone && (
                  <p className="text-[10px] text-red-500 font-medium mt-0.5">{formErrors.phone}</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
                Subject
              </label>
              <select
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full rounded-none border border-zinc-200 px-4 py-2.5 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-800"
              >
                <option value="General Inquiry">General Inquiry</option>
                <option value="Order Support">Order Support & Tracking</option>
                <option value="Product Question">Product Information</option>
                <option value="Wholesale Access">Wholesale Salon Access</option>
                <option value="Returns & Refunds">Returns & Refunds</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="How can we help you? Please include order numbers if applicable."
                className={`w-full rounded-none border ${formErrors.message ? 'border-red-500' : 'border-zinc-200'} px-4 py-2.5 text-xs focus:border-primary-400 focus:outline-none transition-all bg-white text-zinc-900 resize-none`}
              />
              {formErrors.message && (
                <p className="text-[10px] text-red-500 font-medium mt-0.5">{formErrors.message}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 bg-primary-400 text-white text-[11px] font-semibold uppercase tracking-[0.2em] hover:bg-primary-500 transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending Inquiry...
              </>
            ) : (
              'Send Message'
            )}
          </button>
        </form>
      ) : (
        <div className="py-12 px-6 text-center flex flex-col items-center justify-center space-y-4 h-full">
          <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center text-green-500 border border-green-100">
            <CheckCircle className="w-7 h-7" />
          </div>
          <h3 className="text-sm font-semibold text-zinc-950 uppercase tracking-wider">
            Inquiry Sent Successfully!
          </h3>
          <p className="text-xs text-zinc-600 leading-relaxed max-w-sm">
            Thank you for contacting us. We have received your message and will review it. Our
            customer service team will get back to you by email or phone within 1-2 hours.
          </p>
          <button
            type="button"
            onClick={() => setFormSubmitted(false)}
            className="mt-4 px-6 py-2.5 bg-zinc-900 text-white text-[10px] font-semibold uppercase tracking-wider hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Send Another Message
          </button>
        </div>
      )}
    </div>
  );
}
