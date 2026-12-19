export function ProductCardSkeleton() {
  return (
    <div className="card-elevated rounded-3xl overflow-hidden">
      <div className="h-36 skeleton-shimmer" />
      <div className="flex flex-col gap-2.5 p-4 pb-5">
        <div className="h-2.5 w-16 skeleton-shimmer rounded-full" />
        <div className="h-4 w-full skeleton-shimmer rounded-full" />
        <div className="h-4 w-2/3 skeleton-shimmer rounded-full" />
        <div className="h-3 w-14 skeleton-shimmer rounded-full mt-0.5" />
        <div className="flex items-center justify-between mt-2 pt-2">
          <div className="h-6 w-16 skeleton-shimmer rounded-full" />
          <div className="h-9 w-9 skeleton-shimmer rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 5,
  gridClassName = "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5",
}) {
  return (
    <div className={gridClassName}>
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ProductListItemSkeleton() {
  return (
    <div className="card-elevated rounded-3xl p-4 flex items-center gap-4">
      <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-2xl skeleton-shimmer" />
      <div className="flex-1 flex flex-col gap-2">
        <div className="h-2.5 w-16 skeleton-shimmer rounded-full" />
        <div className="h-4 w-1/2 skeleton-shimmer rounded-full" />
        <div className="h-3 w-32 skeleton-shimmer rounded-full" />
      </div>
      <div className="flex flex-col items-end gap-2 shrink-0">
        <div className="h-7 w-16 skeleton-shimmer rounded-full" />
        <div className="flex gap-1.5">
          <div className="h-9 w-9 skeleton-shimmer rounded-full" />
          <div className="h-9 w-9 skeleton-shimmer rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ProductListSkeleton({ count = 8 }) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <ProductListItemSkeleton key={i} />
      ))}
    </div>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="card-elevated rounded-3xl p-5 flex flex-col items-center gap-3">
      <div className="w-14 h-14 rounded-full skeleton-shimmer" />
      <div className="h-3 w-20 skeleton-shimmer rounded-full" />
    </div>
  );
}
