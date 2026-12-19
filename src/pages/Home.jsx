import { Link } from "react-router-dom";
import { ArrowRight, Users, Tags, BadgePercent, Sparkles, Star } from "lucide-react";
import * as productService from "../services/productService";
import * as categoryService from "../services/categoryService";
import { DEFAULT_CONTENT } from "../services/contentService";
import { useAsync } from "../hooks/useAsync";
import { useCmsContent } from "../hooks/useCmsContent";
import { getCategoryImage, getCategoryImageFallback } from "../data/images";
import ProductCard from "../components/ui/ProductCard";
import FestivalSale from "../components/ui/FestivalSale";
import SafeImage from "../components/ui/SafeImage";
import HeroSlider from "../components/ui/HeroSlider";
import { ProductGridSkeleton, CategoryCardSkeleton, ProductCardSkeleton } from "../components/ui/Skeletons";
import Slider from "../components/ui/Slider";
import ScrollReveal from "../components/ui/ScrollReveal";

const defaultHeroSlides = DEFAULT_CONTENT.hero.slides;

const offerButtons = [
  {
    icon: Users,
    label: "Family Bulk Pack",
    to: "/shop?bulk=true",
    iconBg: "bg-mango-100",
    iconColor: "text-mango-600",
  },
  {
    icon: Tags,
    label: "Combo Deals",
    to: "/shop?combo=true",
    iconBg: "bg-basil-50",
    iconColor: "text-basil-600",
  },
  {
    icon: BadgePercent,
    label: "1/2 Half Price Deals",
    to: "/shop?discount=true&promo=half-price",
    iconBg: "bg-tomato-100",
    iconColor: "text-tomato-600",
  },
  {
    icon: Sparkles,
    label: "Offers",
    to: "/offers",
    iconBg: "bg-mango-100",
    iconColor: "text-mango-600",
  },
  {
    icon: Star,
    label: "Best Seller",
    to: "/shop?bestseller=true",
    iconBg: "bg-mango-100",
    iconColor: "text-mango-600",
  },
];

export default function Home() {
  const { content: heroContent, loading: heroLoading } = useCmsContent("hero");
  const heroSlides =
    heroContent?.slides && Array.isArray(heroContent.slides) && heroContent.slides.length > 0
      ? heroContent.slides
      : defaultHeroSlides;

  const { data: categories, loading: categoriesLoading } = useAsync(
    () => categoryService.getCategories(),
    []
  );
  const { data: featured, loading: featuredLoading } = useAsync(
    () => productService.getFeaturedProducts(),
    []
  );
  const { data: bestSellers, loading: bestSellersLoading } = useAsync(
    () => productService.getBestSellers(),
    []
  );
  const { data: bulkProducts, loading: bulkLoading } = useAsync(
    () => productService.getBulkProducts(),
    []
  );
  const { data: comboDeals, loading: comboLoading } = useAsync(
    () => productService.getComboDeals(),
    []
  );
  const { data: latestProducts, loading: latestLoading } = useAsync(
    () => productService.queryProducts({ sort: "latest", pageSize: 6 }).then((r) => r.items),
    []
  );

  return (
    <div>
      {/* Hero */}
      {heroLoading ? (
        <section className="relative bg-gradient-to-br from-basil-900 via-basil-900 to-basil-700 h-[460px] sm:h-[500px] lg:h-[480px] overflow-hidden">
          <div className="h-full flex items-center px-6 sm:px-10 lg:px-14">
            <div className="max-w-lg w-full rounded-3xl p-6 sm:p-8 space-y-4">
              <div className="h-7 w-40 rounded-full skeleton-shimmer-dark" />
              <div className="h-9 w-full rounded-2xl skeleton-shimmer-dark" />
              <div className="h-9 w-3/4 rounded-2xl skeleton-shimmer-dark" />
              <div className="h-4 w-5/6 rounded-full skeleton-shimmer-dark" />
              <div className="flex gap-3 pt-2">
                <div className="h-11 w-32 rounded-full skeleton-shimmer-dark" />
                <div className="h-11 w-36 rounded-full skeleton-shimmer-dark" />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="animate-smooth-in">
          <HeroSlider slides={heroSlides} />
        </div>
      )}

      {/* Offer shortcuts */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10 pb-2">
          <nav
            aria-label="Shop by offer"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4"
          >
            {offerButtons.map(({ icon: Icon, label, to, iconBg, iconColor }) => (
              <Link
                key={label}
                to={to}
                className="card-elevated group flex flex-col items-center gap-3 rounded-3xl p-5 sm:p-6 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-basil-600"
              >
                <div
                  className={`w-12 h-12 shrink-0 rounded-full ${iconBg} flex items-center justify-center transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon size={20} className={iconColor} />
                </div>
                <span className="text-sm font-semibold text-ink group-hover:text-basil-600 transition-colors">
                  {label}
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* Festival Sale — hides itself entirely when no sale is active */}
      <FestivalSale />

      {/* Categories */}
      <ScrollReveal>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
              Shop by Category
            </h2>
            <p className="text-ink-soft text-sm mt-1">Everything you need, neatly sorted.</p>
          </div>
          <Link
            to="/categories"
            className="group hidden sm:flex items-center gap-1 text-sm font-medium text-basil-600 hover:text-basil-700"
          >
            View all <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <Slider
          items={categories || []}
          loading={categoriesLoading || !categories}
          skeletonCount={6}
          getKey={(cat) => cat.id}
          ariaLabel="Shop by category"
          autoplay
          autoplayInterval={1000}
          loop
          gapClassName="gap-4"
          slideClassName="basis-[calc((100%-1rem)/2)] sm:basis-[calc((100%-2rem)/3)] md:basis-[calc((100%-3rem)/4)] lg:basis-[calc((100%-5rem)/6)]"
          renderSkeleton={() => <CategoryCardSkeleton />}
          renderItem={(cat) => (
            <Link
              to={`/shop?category=${cat.id}`}
              className="card-elevated group flex flex-col items-center gap-3 p-5 rounded-3xl h-full"
            >
              <div className="w-14 h-14 rounded-full overflow-hidden shadow-soft">
                <SafeImage
                  src={getCategoryImage(cat.id)}
                  fallbackSrc={getCategoryImageFallback(cat.id)}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  fallbackClassName={`w-full h-full ${cat.color}`}
                />
              </div>
              <span className="text-sm font-medium text-ink text-center">
                {cat.name}
              </span>
            </Link>
          )}
        />
      </section>
      </ScrollReveal>

      {/* Bulk deals — highlighted per spec */}
      <ScrollReveal>
      <section className="relative bg-gradient-to-br from-basil-900 via-basil-900 to-basil-700 overflow-hidden">
        {/* Decorative glow shapes */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-mango-400/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-basil-400/10 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-mango-400 text-xs font-semibold uppercase tracking-wide">
                Stock up & save
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-cream mt-1">
                Family Bulk Packs
              </h2>
              <p className="text-cream/60 text-sm mt-1 max-w-md">
                Buy in bulk for the week or the month — better value per kg for the whole family.
              </p>
            </div>
            <Link
              to="/shop?bulk=true"
              className="group hidden sm:flex items-center gap-1 text-sm font-medium text-mango-400 hover:text-mango-500"
            >
              View all <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {bulkLoading || !bulkProducts ? (
            <ProductGridSkeleton count={5} />
          ) : (
            <div className="animate-smooth-in">
              {/* Mobile: horizontal scroll-snap slider */}
              <div className="sm:hidden -mx-4 px-4 flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
                {bulkProducts.map((product) => (
                  <div key={product.id} className="snap-start shrink-0 w-[78%]">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {/* Tablet & up: grid */}
              <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
                {bulkProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
      </ScrollReveal>

      {/* Combo deals */}
      <ScrollReveal>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-basil-600 text-xs font-semibold uppercase tracking-wide">
              Bundle & save
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink mt-1">
              Combo Deals
            </h2>
            <p className="text-ink-soft text-sm mt-1 max-w-md">
              Handpicked bundles at a better price than buying each item separately.
            </p>
          </div>
          <Link
            to="/shop?combo=true"
            className="group hidden sm:flex items-center gap-1 text-sm font-medium text-basil-600 hover:text-basil-700"
          >
            View all <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <Slider
          items={comboDeals || []}
          loading={comboLoading || !comboDeals}
          skeletonCount={4}
          ariaLabel="Combo deals"
          autoplay
          autoplayInterval={4000}
          loop
          showDots
          gapClassName="gap-5"
          slideClassName="basis-full sm:basis-[calc((100%-1.25rem)/2)] md:basis-[calc((100%-2.5rem)/3)] lg:basis-[calc((100%-3.75rem)/4)]"
          renderSkeleton={() => <ProductCardSkeleton />}
          renderItem={(product) => <ProductCard product={product} />}
        />
      </section>
      </ScrollReveal>

      {/* Featured products */}
      <ScrollReveal>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
              Featured Products
            </h2>
            <p className="text-ink-soft text-sm mt-1">Hand-picked favorites from the store.</p>
          </div>
          <Link
            to="/shop?featured=true"
            className="group hidden sm:flex items-center gap-1 text-sm font-medium text-basil-600 hover:text-basil-700"
          >
            View all <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {featuredLoading || !featured ? (
          <ProductGridSkeleton count={10} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 animate-smooth-in">
            {featured.slice(0, 10).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
      </ScrollReveal>

      {/* Latest products */}
      <ScrollReveal>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
              Latest Products
            </h2>
            <p className="text-ink-soft text-sm mt-1">Freshly added to the store.</p>
          </div>
          <Link
            to="/shop?sort=latest"
            className="group hidden sm:flex items-center gap-1 text-sm font-medium text-basil-600 hover:text-basil-700"
          >
            View all <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <Slider
          items={latestProducts || []}
          loading={latestLoading || !latestProducts}
          skeletonCount={4}
          ariaLabel="Latest products"
          autoplay
          autoplayInterval={3000}
          loop
          gapClassName="gap-5"
          slideClassName="basis-full sm:basis-[calc((100%-1.25rem)/2)] md:basis-[calc((100%-2.5rem)/3)] lg:basis-[calc((100%-3.75rem)/4)]"
          renderSkeleton={() => <ProductCardSkeleton />}
          renderItem={(product) => <ProductCard product={product} />}
        />
      </section>
      </ScrollReveal>

      {/* Best sellers */}
      <ScrollReveal>
      <section className="bg-gradient-to-b from-mango-100/50 to-mango-100/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                Best Sellers
              </h2>
              <p className="text-ink-soft text-sm mt-1">Most loved by our customers.</p>
            </div>
            <Link
              to="/shop?bestseller=true"
              className="group hidden sm:flex items-center gap-1 text-sm font-medium text-basil-600 hover:text-basil-700"
            >
              View all <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {bestSellersLoading || !bestSellers ? (
            <ProductGridSkeleton count={5} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 animate-smooth-in">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
      </ScrollReveal>
    </div>
  );
}
