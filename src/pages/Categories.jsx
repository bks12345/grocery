import { Link } from "react-router-dom";
import * as categoryService from "../services/categoryService";
import { useAsync } from "../hooks/useAsync";
import { getCategoryImage, getCategoryImageFallback } from "../data/images";
import SafeImage from "../components/ui/SafeImage";
import { CategoryCardSkeleton } from "../components/ui/Skeletons";

export default function Categories() {
  const { data: categories, loading } = useAsync(
    () => categoryService.getCategories(),
    []
  );
  const { data: counts } = useAsync(
    () => categoryService.getCategoryProductCounts(),
    []
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl font-semibold text-ink">
        Shop by Category
      </h1>
      <p className="text-ink-soft text-sm mt-1">
        Browse everything, neatly sorted into {categories?.length ?? "…"} categories.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 mt-8">
        {loading || !categories
          ? Array.from({ length: 12 }).map((_, i) => <CategoryCardSkeleton key={i} />)
          : categories.map((cat) => {
              const count = counts?.[cat.id] ?? 0;
              return (
                <div
                  key={cat.id}
                  className="card-elevated group flex flex-col items-center text-center gap-3 p-6 rounded-3xl"
                >
                  <Link
                    to={`/shop?category=${cat.id}`}
                    className="flex flex-col items-center gap-3 w-full"
                  >
                    <div className="w-16 h-16 rounded-full overflow-hidden shadow-soft">
                      <SafeImage
                        src={getCategoryImage(cat.id)}
                        fallbackSrc={getCategoryImageFallback(cat.id)}
                        alt={cat.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        fallbackClassName={`w-full h-full ${cat.color}`}
                      />
                    </div>
                    <div>
                      <p className="font-medium text-ink group-hover:text-basil-600 transition-colors">
                        {cat.name}
                      </p>
                      <p className="text-xs text-ink-soft/70 mt-0.5">
                        {count} product{count !== 1 && "s"}
                      </p>
                    </div>
                  </Link>
                  {(cat.subcategories || []).length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5 pt-2 border-t border-basil-50 w-full">
                      {cat.subcategories.slice(0, 6).map((sub) => (
                        <Link
                          key={sub}
                          to={`/shop?category=${cat.id}&subcategory=${encodeURIComponent(sub)}`}
                          className="text-[11px] font-medium bg-basil-50 text-basil-700 hover:bg-basil-600 hover:text-white px-2.5 py-0.5 rounded-full transition-colors"
                        >
                          {sub}
                        </Link>
                      ))}
                      {cat.subcategories.length > 6 && (
                        <Link
                          to={`/shop?category=${cat.id}`}
                          className="text-[11px] font-medium text-ink-soft/70 hover:text-basil-600 px-1.5 py-0.5"
                        >
                          +{cat.subcategories.length - 6} more
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
      </div>
    </div>
  );
}
