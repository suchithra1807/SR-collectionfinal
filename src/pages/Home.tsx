import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Ruler, Heart } from 'lucide-react';

const collections = [
  {
    key: 'SR FIORA',
    category: 'THE SIGNATURE EDIT',
    description: 'Romantic silhouettes, delicate details and a little magic in every step.',
    image: '/assets/fiora-editorial.jpg',
    number: '01',
  },
  {
    key: 'SR AVELLE',
    category: 'THE CURATED EDIT',
    description: 'Effortlessly put-together looks for days that deserve something special.',
    image: '/assets/avelle-editorial.jpg',
    number: '02',
  },
  {
    key: 'SR ZIVELLE',
    category: 'THE EVERYDAY EDIT',
    description: 'Fresh, graceful everyday style with thoughtful little details.',
    image: '/assets/zivelle-editorial.jpg',
    number: '03',
  },
  {
    key: 'SR STYLE',
    category: 'THE STYLE EDIT',
    description: 'A considered collection of versatile pieces for every occasion.',
    image: '/assets/sr-style-editorial.jpg',
    number: '04',
  },
];

export default function Home() {
  return (
    <main className="sr-home min-h-screen overflow-hidden bg-mocha text-ivory">
      <section className="sr-home-hero relative">
        <div className="sr-home-hero-inner mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-12 sm:px-8 md:py-16 lg:grid-cols-[.82fr_1.18fr] lg:gap-14 lg:px-14">
          <div className="sr-home-intro relative z-10 order-2 text-center lg:order-1 lg:text-left">
            <p className="mb-5 text-[10px] font-semibold uppercase tracking-[.38em] text-gold-400">A boutique made of beautiful details</p>
            <h1 className="font-display text-5xl font-normal leading-[1.08] tracking-[-.035em] text-ivory sm:text-6xl lg:text-[4.7rem]">
              Find your
              <span className="sr-home-italic block text-gold-400">kind of lovely.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-taupe lg:mx-0">
              Thoughtful styles, feminine details and pieces that make everyday moments feel a little more special.
            </p>
            <Link to="/shop" className="sr-home-link mt-8">Explore the boutique <ArrowRight size={15} /></Link>
            <div className="mt-12 hidden items-center gap-3 text-[9px] uppercase tracking-[.25em] text-taupe lg:flex">
              <span className="h-px w-10 bg-caramel" /> Made to be yours
            </div>
          </div>
          <div className="sr-home-hero-photo order-1 overflow-hidden rounded-[48%_48%_5px_5px] bg-beige lg:order-2">
            <img src="/assets/sr-home-editorial.png" alt="Three elegant fashion looks from SR Collections" className="h-full min-h-[330px] w-full object-cover object-center sm:min-h-[470px] lg:min-h-[590px]" />
          </div>
        </div>
        <div className="sr-home-scroll-label hidden lg:block">THE SR COLLECTIONS EDIT</div>
      </section>

      <section className="bg-taupe">
        <div className="mx-auto max-w-[1440px] px-5 pb-20 pt-12 sm:px-8 md:pb-28 md:pt-20 lg:px-14">
          <div className="mb-10 flex flex-col items-center text-center md:mb-14">
            <p className="text-[10px] font-semibold uppercase tracking-[.36em] text-gold-700">Three little worlds of style</p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[-.025em] text-mocha sm:text-5xl">Meet the collections</h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-mocha">Find the pieces that feel like you. Each collection has its own mood, made to bring out yours.</p>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 md:gap-5 xl:grid-cols-4 xl:gap-8">
            {collections.map((collection) => (
              <Link
                key={collection.key}
                to={`/shop?collection=${encodeURIComponent(collection.key)}`}
                className="sr-home-collection group block"
              >
                <div className="sr-home-collection-card">
                  <div className="sr-home-collection-image relative overflow-hidden bg-warm">
                    <img src={collection.image} alt={`${collection.key} fashion collection`} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.045]" />
                    <span className="absolute left-5 top-5 text-[10px] tracking-[.2em] text-mocha font-semibold drop-shadow">{collection.number} / 04</span>
                    <span className="sr-home-image-arrow absolute bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-beige text-mocha transition-transform duration-300 group-hover:translate-x-1"><ArrowRight size={17} /></span>
                  </div>
                  <div className="px-5 pb-6 pt-6 text-center md:text-left">
                    <p className="text-[9px] font-semibold uppercase tracking-[.28em] text-gold-700">{collection.category}</p>
                    <h3 className="mt-2 font-display text-2xl font-normal tracking-wide text-mocha">{collection.key}</h3>
                    <p className="mx-auto mt-2 max-w-xs text-xs leading-6 text-coffee md:mx-0">{collection.description}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[.2em] text-mocha transition-colors duration-300 group-hover:text-gold-700">Discover the edit <ArrowRight size={13} /></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="sr-home-studio relative overflow-hidden px-5 py-16 text-center sm:px-8 md:py-20">
        <div className="relative mx-auto max-w-3xl">
          <Heart size={19} strokeWidth={1.3} className="mx-auto text-gold-400" />
          <p className="mt-5 text-[9px] font-semibold uppercase tracking-[.34em] text-beige">A personal touch</p>
          <h2 className="mt-4 font-display text-4xl font-normal text-ivory sm:text-5xl">Make it beautifully yours.</h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-beige">Choose fabrics and little design details to create a look that feels uniquely you.</p>
          <Link to="/studio" className="sr-home-studio-link mt-8">Explore the design studio <ArrowRight size={15} /></Link>
        </div>
      </section>

      <section className="px-5 py-12 text-center sm:px-8 md:py-16">
        <p className="font-display text-2xl italic text-gold-400">“Elegance in every thread.”</p>
        <p className="mt-3 text-[9px] font-semibold uppercase tracking-[.32em] text-taupe">With love, SR Collections</p>
      </section>
    </main>
  );
}
