import HomePage from '@/app/views/home/HomePage';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Home',

  description:
    'Welcome to our e-commerce store! Explore a wide range of products and enjoy seamless shopping experience. Find the best deals and latest trends all in one place. Start shopping now and discover amazing offers tailored just for you! Your satisfaction is our priority.',
};

export default function Page() {
  return <HomePage />;
}
