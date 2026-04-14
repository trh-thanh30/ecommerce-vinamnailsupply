import HomePage from '@/app/views/home/HomePage';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Home',
};

export default function Page() {
  return <HomePage />;
}
