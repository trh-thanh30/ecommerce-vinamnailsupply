import HomePage from '@/app/views/home/HomePage';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Home',
  description:
    'Welcome to our e-commerce store! Explore a wide range of products and enjoy seamless shopping experience!',
};

export default function Page() {
  return <HomePage />;
}
