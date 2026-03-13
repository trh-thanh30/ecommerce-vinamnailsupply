import HeroBanner from './views/home/components/HeroBanner';
import HighlightCategory from './views/home/components/HighlightCategory';
import SectionDivider from './components/ui/SectionDivider';
import { LayoutGrid, Sparkles, ShoppingBag } from 'lucide-react';
import ProductCard from './components/products/ProductCard';
import CampaignSection from './views/home/components/CampaignSection';
import MiniHero from './views/home/components/MiniHero';

export default function Page() {
  return (
    <main>
      <HeroBanner />
      <SectionDivider title="BEST SELLERS" icon={ShoppingBag} />
      <ProductCard />
      <SectionDivider title="SHOP BY CATEGORY" icon={LayoutGrid} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 md:mb-16">
        <HighlightCategory backgroundColor="bg-white" textAlign="center" />
      </div>

      <div className="space-y-8 md:space-y-16 pb-20">
        <CampaignSection />
        <SectionDivider title="LASTEST PRODUCTS" icon={Sparkles} />
        <ProductCard />
        <MiniHero />
      </div>
    </main>
  );
}
