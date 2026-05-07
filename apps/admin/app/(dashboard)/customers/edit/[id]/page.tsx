'use client';

import { useCustomer } from '@/app/features/customers/hooks/use-customers';
import { CustomerFormView } from '@/app/views/customers/CustomerFormView';
import { Loader2 } from 'lucide-react';
import { useParams } from 'next/navigation';

export default function EditCustomerPage() {
  const params = useParams();
  const id = params.id as string;
  const { data: customer, isLoading } = useCustomer(id);

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <p className="text-muted-foreground">Customer not found.</p>
      </div>
    );
  }

  // Map Customer to CustomerFormValues
  const initialData = {
    email: customer.email,
    username: customer.username,
    full_name: customer.user?.full_name || '',
    phone: customer.phone,
    avatar_url: customer.user?.avatar_url || '',
    customer_tier: customer.user?.customer_tier || 'MEMBER',
    loyalty_enabled: customer.loyalty_enabled,
  };

  return (
    <CustomerFormView
      mode="edit"
      customerId={id}
      initialData={initialData}
      isGuestCustomer={!customer.user_id}
    />
  );
}
