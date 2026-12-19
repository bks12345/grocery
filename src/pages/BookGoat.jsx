import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useStoreFeatures } from "../hooks/useStoreFeatures";
import {
  Check,
  Minus,
  Plus,
  Trash2,
  ShoppingCart,
  ArrowRight,
  ShieldCheck,
  Truck,
  Sparkles,
  Beef,
  Drumstick,
  Droplet,
  Droplets,
  Heart,
  Bean,
  Brain,
  Skull,
  Footprints,
  Waves,
  Wind,
  Shell,
  Loader2,
} from "lucide-react";
import { goatQtyStep, goatHeroImage, goatFeatureImages } from "../data/goatParts";
import * as goatService from "../services/goatService";
import { useCart } from "../context/CartContext";
import SafeImage from "../components/ui/SafeImage";
import { getDiscountPercent } from "../utils/discount";

// Maps each part's `icon` key (data/goatParts.js) to its component, and each
// `group` to a color pairing — organs and extras get a distinct palette from
// primal cuts so the grid reads as a clear, categorized diagram at a glance.
const partIcons = {
  beef: Beef,
  drumstick: Drumstick,
  droplet: Droplet,
  droplets: Droplets,
  heart: Heart,
  bean: Bean,
  brain: Brain,
  skull: Skull,
  footprints: Footprints,
  waves: Waves,
  wind: Wind,
  shell: Shell,
};

const groupStyles = {
  cut: { bg: "bg-tomato-100", icon: "text-tomato-500" },
  organ: { bg: "bg-mango-100", icon: "text-mango-600" },
  extra: { bg: "bg-cream-100", icon: "text-ink-soft" },
};

function GoatPartIllustration({ part, size = "md" }) {
  // Tries, in order: custom/uploaded cut photo -> local fallback photo -> colored icon tile.
  const sources = useMemo(
    () => [part.image, `/images/goat-parts/${part.id}.jpg`].filter(Boolean),
    [part.id, part.image]
  );
  const [sourceIndex, setSourceIndex] = useState(0);

  const Icon = partIcons[part.icon] || Beef;
  const style = groupStyles[part.group] || groupStyles.cut;
  const dims = size === "sm" ? "w-10 h-10" : "w-14 h-14";
  const iconSize = size === "sm" ? 16 : 20;

  if (sourceIndex < sources.length) {
    return (
      <div className={`${dims} rounded-full overflow-hidden shrink-0 ${style.bg}`}>
        <img
          src={sources[sourceIndex]}
          alt={part.name}
          loading="lazy"
          onError={() => setSourceIndex((i) => i + 1)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`${dims} rounded-full ${style.bg} flex items-center justify-center shrink-0`}>
      <Icon
        size={iconSize}
        className={style.icon}
        style={{ transform: part.rotate ? `rotate(${part.rotate}deg)` : undefined }}
        aria-hidden="true"
      />
    </div>
  );
}

export default function BookGoat() {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { goatBookingActive, loading: featuresLoading } = useStoreFeatures();

  const [availableParts, setAvailableParts] = useState(null);
  // selections: { [partId]: quantityInKg }
  const [selections, setSelections] = useState({});
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', message }

  useEffect(() => {
    goatService.getAvailableGoatParts().then((parts) => {
      setAvailableParts(parts);
    });
  }, []);

  const selectedIds = Object.keys(selections);

  const togglePart = (part) => {
    setSelections((prev) => {
      const next = { ...prev };
      if (next[part.id] != null) {
        delete next[part.id];
      } else {
        next[part.id] = part.minQty || 0.5;
      }
      return next;
    });
    setFeedback(null);
  };

  const setQuantity = (part, qty) => {
    const min = part.minQty || 0.5;
    const clamped = Math.max(min, Math.round(qty / goatQtyStep) * goatQtyStep);
    setSelections((prev) => ({ ...prev, [part.id]: clamped }));
  };

  const removeSelection = (partId) => {
    setSelections((prev) => {
      const next = { ...prev };
      delete next[partId];
      return next;
    });
  };

  const selectionDetails = useMemo(
    () =>
      selectedIds
        .map((id) => {
          const part = (availableParts || []).find((p) => p.id === id);
          if (!part) return null;
          const qty = selections[id];
          const discount = getDiscountPercent(part);
          const total = Math.round(qty * Number(part.pricePerKg || 0) * 100) / 100;
          const regularTotal =
            part.oldPricePerKg && Number(part.oldPricePerKg) > Number(part.pricePerKg)
              ? Math.round(qty * Number(part.oldPricePerKg) * 100) / 100
              : total;
          return {
            ...part,
            quantity: qty,
            discount,
            total,
            regularTotal,
            savings: Math.max(0, Math.round((regularTotal - total) * 100) / 100),
          };
        })
        .filter(Boolean),
    [selections, selectedIds, availableParts]
  );

  const totalWeight = selectionDetails.reduce((sum, s) => sum + s.quantity, 0);
  const totalAmount = Math.round(selectionDetails.reduce((sum, s) => sum + s.total, 0) * 100) / 100;
  const totalSavings = Math.round(selectionDetails.reduce((sum, s) => sum + s.savings, 0) * 100) / 100;

  const handleAddToCart = () => {
    if (selectionDetails.length === 0) {
      setFeedback({ type: "error", message: "Select at least one part before adding to cart." });
      return;
    }
    selectionDetails.forEach((item) => {
      addItem(
        {
          id: item.id,
          name: `Goat ${item.name}`,
          price: item.pricePerKg,
          oldPrice: item.oldPricePerKg || null,
          discountPercent: item.discount || null,
          isHalfPrice: item.discount === 50,
          weight: "per kg",
          category: "meat-seafood",
          inStock: true,
          image: item.image || `/images/goat-parts/${item.id}.jpg`,
          fallbackImage: `/images/goat-parts/${item.id}.jpg`,
        },
        item.quantity
      );
    });
    setFeedback({ type: "success", message: "Added to your cart!" });
  };

  const handleCheckout = () => {
    if (selectionDetails.length === 0) {
      setFeedback({ type: "error", message: "Select at least one part before checking out." });
      return;
    }
    handleAddToCart();
    navigate("/checkout");
  };

  if (!featuresLoading && !goatBookingActive) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-16 px-4">
        <div className="max-w-md w-full card-elevated rounded-3xl p-8 text-center bg-white border border-basil-100 shadow-soft-lg">
          <div className="w-16 h-16 rounded-full bg-mango-100 text-mango-700 flex items-center justify-center mx-auto mb-4">
            <Beef size={32} />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">Goat Booking is Temporarily Closed</h1>
          <p className="text-ink-soft text-sm mt-3 leading-relaxed">
            We are currently not accepting goat portion bookings at this time. Please check back during our upcoming festive harvest seasons or browse our fresh grocery catalog.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/shop"
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-basil-600 text-white text-sm font-semibold hover:bg-basil-700 hover:shadow-glow transition-all shadow-soft"
            >
              Browse Grocery Shop
            </Link>
            <Link
              to="/"
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-basil-50 text-basil-700 text-sm font-semibold hover:bg-basil-100 transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Hero banner */}
      <div className="relative rounded-3xl overflow-hidden shadow-elevated h-56 sm:h-72 lg:h-80">
        <SafeImage
          src={goatHeroImage}
          alt="Healthy farm-raised goat"
          className="absolute inset-0 w-full h-full object-cover"
          fallbackClassName="absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/40 to-transparent" />
        <div className="relative h-full flex flex-col justify-center px-6 sm:px-10 max-w-xl">
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-white/15 backdrop-blur-sm px-3 py-1 text-xs font-medium text-white">
            <ShieldCheck size={13} aria-hidden="true" />
            100% Healthy Goat · Farm Raised · Halal
          </span>
          <h1 className="mt-4 font-display text-2xl sm:text-4xl font-semibold text-white">Book a Goat</h1>
          <p className="mt-2 text-sm sm:text-base text-white/85">
            Select the parts you need and place your order — fresh, hygienic, and delivered to your door.
          </p>
        </div>
      </div>

      {/* Feature image cards */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {goatFeatureImages.map((feature) => (
          <div
            key={feature.id}
            className="relative rounded-2xl overflow-hidden shadow-soft h-32 sm:h-36 group"
          >
            <SafeImage
              src={feature.image}
              alt={feature.title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              fallbackClassName="absolute inset-0 w-full h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
            <div className="relative h-full flex flex-col justify-end p-3.5">
              <p className="text-sm font-semibold text-white">{feature.title}</p>
              <p className="text-xs text-white/80">{feature.subtitle}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:items-start">
        {/* 1. Parts grid */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-ink">1. Select Available Goat Body Parts</h2>
            {availableParts && (
              <span className="text-xs text-basil-600 font-medium">
                {availableParts.length} cut{availableParts.length !== 1 ? "s" : ""} in stock
              </span>
            )}
          </div>

          {!availableParts ? (
            <div className="p-12 flex justify-center items-center rounded-2xl bg-white shadow-soft">
              <Loader2 className="animate-spin text-basil-600" size={24} />
            </div>
          ) : availableParts.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-white shadow-soft">
              <Beef size={32} className="text-ink-soft/40 mx-auto mb-2" />
              <p className="text-sm font-medium text-ink">No goat cuts currently in stock.</p>
              <p className="text-xs text-ink-soft/60 mt-1">Please check back soon as fresh inventory is updated daily.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {availableParts.map((part) => {
                const selected = selections[part.id] != null;
                const discount = getDiscountPercent(part);
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => togglePart(part)}
                    aria-pressed={selected}
                    className={`relative flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition-all ${
                      selected
                        ? "border-basil-600 bg-basil-50 shadow-soft"
                        : "border-ink-soft/10 bg-white hover:border-basil-300"
                    }`}
                  >
                    {discount > 0 && (
                      <span className="absolute top-2 left-2 rounded-full bg-tomato-500 text-white text-[10px] font-bold px-2 py-0.5 shadow-sm">
                        {discount}% OFF
                      </span>
                    )}
                    {selected && (
                      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-basil-600 text-white flex items-center justify-center">
                        <Check size={12} aria-hidden="true" />
                      </span>
                    )}
                    <GoatPartIllustration part={part} />
                    <span className="text-sm font-medium text-ink">{part.name}</span>
                    <div className="flex items-center justify-center gap-1.5 flex-wrap text-xs">
                      <span className={discount > 0 ? "text-tomato-600 font-semibold" : "text-ink-soft/60"}>
                        ${part.pricePerKg?.toLocaleString()} /kg
                      </span>
                      {part.oldPricePerKg && Number(part.oldPricePerKg) > Number(part.pricePerKg) && (
                        <span className="text-[11px] text-ink-soft/45 line-through">
                          ${Number(part.oldPricePerKg).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column: 2. Quantity editor, 3. Selection summary */}
        <div className="lg:col-span-1 flex flex-col gap-6">
        <div>
          <h2 className="text-sm font-semibold text-ink mb-3">2. Enter Quantity / Weight</h2>
          {selectionDetails.length === 0 ? (
            <p className="text-sm text-ink-soft/60 rounded-2xl bg-white shadow-soft p-5 text-center">
              Select parts to set their quantity.
            </p>
          ) : (
            <div className="rounded-2xl bg-white shadow-soft overflow-hidden overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-ink-soft/60 text-xs uppercase tracking-wide bg-cream">
                    <th className="px-4 py-3 font-medium">Part</th>
                    <th className="px-4 py-3 font-medium">Qty</th>
                    <th className="px-2 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {selectionDetails.map((item) => (
                    <tr key={item.id} className="border-t border-basil-50">
                      <td className="px-4 py-3 text-ink font-medium">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{item.name}</span>
                          {item.discount > 0 && (
                            <span className="text-[10px] font-bold bg-tomato-100 text-tomato-700 px-1.5 py-0.5 rounded-full">
                              {item.discount}% OFF
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-soft/60 font-normal mt-0.5">
                          <span className={item.discount > 0 ? "text-tomato-600 font-medium" : ""}>
                            ${item.pricePerKg.toLocaleString()}/kg
                          </span>
                          {item.oldPricePerKg && Number(item.oldPricePerKg) > Number(item.pricePerKg) && (
                            <span className="line-through ml-1 text-ink-soft/45">
                              ${Number(item.oldPricePerKg).toLocaleString()}
                            </span>
                          )}
                          {" · "}${item.total.toLocaleString()} total
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setQuantity(item, item.quantity - goatQtyStep)}
                            aria-label={`Decrease ${item.name} quantity`}
                            className="w-7 h-7 shrink-0 flex items-center justify-center rounded-full bg-cream text-basil-600 hover:bg-basil-50"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="min-w-[2rem] text-center font-medium text-ink">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(item, item.quantity + goatQtyStep)}
                            aria-label={`Increase ${item.name} quantity`}
                            className="w-7 h-7 shrink-0 flex items-center justify-center rounded-full bg-cream text-basil-600 hover:bg-basil-50"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeSelection(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1.5 rounded-full text-tomato-500 hover:bg-tomato-100/50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 3. Selection summary */}
        <div className="lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white shadow-soft p-5">
            <h3 className="font-display text-base font-semibold text-ink">3. Your Selection</h3>

            {selectionDetails.length === 0 ? (
              <p className="text-sm text-ink-soft/60 mt-4">No parts selected yet.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {selectionDetails.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <GoatPartIllustration part={item} size="sm" />
                      <div>
                        <p className="text-sm font-medium text-ink">{item.name}</p>
                        <p className="text-xs text-ink-soft/60">
                          {item.quantity} kg · ${item.pricePerKg.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-ink">${item.total.toLocaleString()}</span>
                      <button
                        type="button"
                        onClick={() => removeSelection(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 rounded-full text-tomato-500 hover:bg-tomato-100/50"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 pt-4 border-t border-basil-100 flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between text-ink-soft">
                <span>Total Weight</span>
                <span className="text-ink font-medium">{totalWeight.toFixed(1)} kg</span>
              </div>
              {totalSavings > 0 && (
                <div className="flex justify-between text-tomato-600 text-xs font-semibold">
                  <span>Discount Savings</span>
                  <span>−${totalSavings.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-base mt-1">
                <span className="font-medium text-ink">Total Amount</span>
                <span className="font-semibold text-basil-700">${totalAmount.toLocaleString()}</span>
              </div>
            </div>

            {feedback && (
              <p
                role="status"
                className={`mt-3 text-xs text-center ${
                  feedback.type === "error" ? "text-tomato-500" : "text-basil-700"
                }`}
              >
                {feedback.message}
              </p>
            )}

            <button
              onClick={handleAddToCart}
              className="w-full mt-4 flex items-center justify-center gap-2 bg-basil-600 text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-basil-700 hover:shadow-glow transition-all"
            >
              <ShoppingCart size={15} aria-hidden="true" />
              Add to Cart
            </button>
            <button
              onClick={handleCheckout}
              className="w-full mt-2 flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-ink-soft border border-ink-soft/15 hover:bg-basil-50 transition-colors"
            >
              Proceed to Checkout
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Trust strip */}
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-soft/70 border-t border-basil-100 pt-5">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-basil-600" /> Halal Certified
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles size={14} className="text-basil-600" /> Farm Fresh
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check size={14} className="text-basil-600" /> Hygienically Packed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Truck size={14} className="text-basil-600" /> Home Delivery Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-basil-600" /> Secure Payment
        </span>
      </div>
    </div>
  );
}
