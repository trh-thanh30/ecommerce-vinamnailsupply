import Image from 'next/image';

const miniHeroes = [
  {
    name: 'OPI Infinite Shine 2',
    description: 'Regular Polish, gel-like shine',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/opi-infinite-shine.jpg',
    link: '#',
  },
  {
    name: 'Essential CND Care',
    description: 'Strengthen, Nourish and Revive your nails!',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/cnd-treatment.jpeg',
    link: '#',
  },
  {
    name: 'Pedicure Chair Sale',
    description: 'Extended sale on all Pedicure Chairs *while stocks last',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/12/sale-pedicre-chair-2-400x400-1.jpg',
    link: '#',
  },
];

export default function MiniHero() {
  return (
    <div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {miniHeroes.map((hero, index) => (
            <div
              key={index}
              className="relative aspect-video overflow-hidden cursor-pointer group rounded-sm"
            >
              <Image
                src={hero.image}
                alt={hero.name}
                fill
                className="object-cover transition-transform duration-700 ease-in-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-black/30 md:bg-black/20 md:group-hover:bg-black/40 transition-colors duration-500 flex flex-col items-center justify-center p-4 text-center">
                <div
                  className="animate-mobile-info md:animate-none"
                  style={{ animationDelay: `${index * 1.5}s` }}
                >
                  <h3 className="text-white text-lg md:text-xl font-black tracking-tighter uppercase mb-1 md:transform md:translate-y-2 md:group-hover:translate-y-0 transition-transform duration-500">
                    {hero.name}
                  </h3>
                  <p className="text-white/90 md:text-white/80 text-[10px] md:text-xs font-medium uppercase tracking-widest md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-500">
                    {hero.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
