import Image from 'next/image';

interface CampaignSectionProps {
  title?: string;
  description?: string;
  image: string;
}
const campaigns: CampaignSectionProps[] = [
  {
    title: '',
    description: 'New arrivals',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/left-side-promo33.jpg',
  },
  {
    title: '',
    description: 'New sales',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/right-side-promo-new.jpg',
  },
];
export default function CampaignSection() {
  return (
    <div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row gap-0">
          {campaigns.map((campaign, index) => (
            <div key={index} className="relative flex-1 overflow-hidden cursor-pointer group">
              <div className="aspect-21/9 md:aspect-16/7 overflow-hidden relative">
                <Image
                  src={campaign.image}
                  alt={campaign.description || 'Campaign image'}
                  fill
                  className="object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
                />
              </div>
              {campaign.description && (
                <div className="absolute inset-0 bg-black/5 group-hover:bg-black/10 transition-colors duration-500 flex items-center justify-center">
                  <p className="text-white text-lg md:text-xl font-bold tracking-widest uppercase opacity-0 group-hover:opacity-100 transition-opacity duration-500 transform translate-y-2 group-hover:translate-y-0">
                    {campaign.description}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
