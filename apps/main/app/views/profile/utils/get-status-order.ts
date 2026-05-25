import { OrderStatus } from '@repo/shared';
import { AlertCircle, CheckCircle2, Clock, PackageCheck, Truck, XCircle } from 'lucide-react';

export const getStatusConfig = (status: OrderStatus) => {
  switch (status) {
    case 'DELIVERED':
      return {
        color: 'text-green-500',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-500',
        icon: CheckCircle2,
        label: 'Delivered',
      };
    case 'CONFIRMED':
      return {
        color: 'text-sky-500',
        bgColor: 'bg-sky-50',
        borderColor: 'border-sky-500',
        icon: PackageCheck,
        label: 'Confirmed',
      };
    case 'SHIPPING':
      return {
        color: 'text-blue-500',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-500',
        icon: Truck,
        label: 'In Transit',
      };
    case 'PROCESSING':
      return {
        color: 'text-orange-500',
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-500',
        icon: Clock,
        label: 'Processing',
      };
    case 'PENDING':
      return {
        color: 'text-primary-400',
        bgColor: 'bg-primary-50',
        borderColor: 'border-primary-400',
        icon: Clock,
        label: 'Pending',
      };
    case 'CANCELLED':
      return {
        color: 'text-red-500',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-500',
        icon: XCircle,
        label: 'Cancelled',
      };
    default:
      return {
        color: 'text-zinc-500',
        bgColor: 'bg-zinc-50',
        borderColor: 'border-zinc-500',
        icon: AlertCircle,
        label: status,
      };
  }
};
