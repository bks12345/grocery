import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Search, Heart, ShoppingCart, User, Menu, X, ChevronDown, Package, LogOut, Salad, Beef, ArrowRight, Loader2 } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";
import { categories } from "../../data/categories";
import { offersMenu, isOfferActive, offerBadgeStyles } from "../../data/offers";
import { getProductImage, getProductImageFallback } from "../../data/images";
import { getDiscountPercent } from "../../utils/discount";
import * as productService from "../../services/productService";
import SafeImage from "../ui/SafeImage";
import NavDropdown from "./NavDropdown";
import MegaMenu from "./MegaMenu";
import OffersDropdown from "./OffersDropdown";
import CustomizeGroceryModal from "../ui/CustomizeGroceryModal";
import { useStoreFeatures } from "../../hooks/useStoreFeatures";

function SearchBar({ className = "", inputId = "nav-search" }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Debounced live relevant product search
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setSuggestions([]);
      setTotalMatches(0);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      productService
        .queryProducts({ search: trimmed, sort: "relevance", pageSize: 6 })
        .then((res) => {
          if (!cancelled) {
            setSuggestions(res.items || []);
            setTotalMatches(res.total || 0);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSuggestions([]);
            setTotalMatches(0);
          }
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setOpen(false);
    navigate(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : "/shop");
  };

  const handleSelectProduct = (productId) => {
    setOpen(false);
    navigate(`/product/${productId}`);
  };

  const showDropdown = open && searchTerm.trim().length > 0;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSearch}>
        <label htmlFor={inputId} className="sr-only">
          Search for products
        </label>
        <div className="relative w-full">
          <input
            id={inputId}
            type="search"
            value={searchTerm}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setOpen(true);
            }}
            autoComplete="off"
            placeholder="Search for rice, dal, oil, spices..."
            className="w-full pl-4 pr-12 py-2.5 rounded-full bg-white shadow-soft focus:shadow-soft-lg text-sm placeholder:text-ink-soft/50 outline-none transition-shadow"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-mango-400 hover:bg-mango-500 hover:shadow-glow text-basil-900 transition-all"
          >
            <Search size={15} />
          </button>
        </div>
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-white rounded-3xl shadow-elevated border border-basil-100 overflow-hidden">
          {searching ? (
            <div className="p-5 flex items-center justify-center gap-2 text-xs text-ink-soft">
              <Loader2 size={15} className="animate-spin text-basil-600" />
              Finding relevant products...
            </div>
          ) : suggestions.length === 0 ? (
            <div className="p-5 text-center">
              <p className="text-sm text-ink font-medium">
                No products found for "{searchTerm.trim()}"
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate("/shop");
                }}
                className="mt-2 text-xs font-semibold text-basil-600 hover:underline"
              >
                Browse all products →
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-basil-50 max-h-80 overflow-y-auto">
                {suggestions.map((product) => {
                  const discount = getDiscountPercent(product);
                  return (
                    <li key={product.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectProduct(product.id)}
                        className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-basil-50/70 transition-colors text-left"
                      >
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-basil-50 shrink-0 border border-basil-100/60">
                          <SafeImage
                            src={getProductImage(product)}
                            fallbackSrc={getProductImageFallback(product)}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-medium text-ink truncate">{product.name}</p>
                            {discount > 0 && (
                              <span className="text-[10px] font-bold bg-tomato-500 text-white px-1.5 py-0.5 rounded-full shrink-0">
                                {discount}% OFF
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-ink-soft/70 truncate">
                            {[product.brand, product.subcategory, product.weight]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-ink">
                            ${Number(product.price || 0).toFixed(2)}
                          </p>
                          {product.oldPrice && Number(product.oldPrice) > Number(product.price) && (
                            <p className="text-[11px] text-ink-soft/50 line-through">
                              ${Number(product.oldPrice).toFixed(2)}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={handleSearch}
                className="w-full px-4 py-2.5 bg-basil-50/70 hover:bg-basil-50 text-xs font-semibold text-basil-700 flex items-center justify-center gap-1.5 border-t border-basil-100 transition-colors"
              >
                View all {totalMatches} result{totalMatches !== 1 ? "s" : ""} for "{searchTerm.trim()}"
                <ArrowRight size={13} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// Mobile-only: a single category row that drill-down expands to show its
// subcategories, instead of showing every subcategory for every category
// at once (which was overwhelming and made everything hard to scan/scroll).
function MobileCategoryItem({ category, onNavigate }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-basil-50 last:border-b-0">
      <div className="flex items-center">
        <Link
          to={`/shop?category=${category.id}`}
          onClick={onNavigate}
          className="flex-1 py-2.5 text-sm font-medium text-ink hover:text-basil-600"
        >
          {category.name}
        </Link>
        {category.subcategories?.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} ${category.name} subcategories`}
            className="p-2.5 -mr-1 text-ink-soft"
          >
            <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
      {open && (
        <ul className="pb-2 pl-3 flex flex-col">
          {category.subcategories.map((sub) => (
            <li key={sub}>
              <Link
                to={`/shop?category=${category.id}&subcategory=${encodeURIComponent(sub)}`}
                onClick={onNavigate}
                className="block py-1.5 text-sm text-ink-soft hover:text-basil-600"
              >
                {sub}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
// Mobile-only expandable section (accordion) since hover mega menus don't
// translate well to touch screens.
function MobileAccordion({ title, children }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border-b border-basil-100 last:border-b-0">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-ink-soft hover:bg-basil-50 rounded-lg"
      >
        {title}
        <ChevronDown size={16} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="pl-3 pb-2 max-h-[50vh] overflow-y-auto overscroll-contain">
          {children}
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [customizeGroceryOpen, setCustomizeGroceryOpen] = useState(false);
  const { itemCount } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { user, isAuthenticated, logout } = useAuth();
  const { goatBookingActive, customizeGroceryActive } = useStoreFeatures();
  const navigate = useNavigate();
  const location = useLocation();
  const offersActive = offersMenu.some((item) =>
    isOfferActive(item, location.pathname, location.search)
  );

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="glass-panel backdrop-blur-xl shadow-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-xl font-semibold text-ink">
              Daal<span className="text-mango-500">Bhat</span>
            </span>
          </Link>

          {/* Desktop nav links */}
          <nav className="hidden lg:flex items-center gap-6 ml-2">
            {/* Category — dropdown with subcategories, opens on hover or click */}
            <NavDropdown label="Category" panelClassName="left-0">
              {(close) => <MegaMenu onNavigate={close} />}
            </NavDropdown>

            {/* Offers & Deals — flat dropdown, opens on hover or click */}
            <NavDropdown label="Offers & Deals" isActive={offersActive} panelClassName="left-0">
              {(close) => <OffersDropdown onNavigate={close} />}
            </NavDropdown>

            {/* About (temporarily hidden, kept for future use)
            {simpleLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium transition-colors ${
                    isActive
                      ? "text-basil-700 after:absolute after:-bottom-[1px] after:left-0 after:right-0 after:h-0.5 after:bg-mango-400 after:rounded-full"
                      : "text-ink-soft hover:text-basil-600"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            */}

            {customizeGroceryActive && (
              <button
                type="button"
                onClick={() => setCustomizeGroceryOpen(true)}
                className="group flex items-center gap-2 pl-3 pr-4 py-2 rounded-full bg-gradient-to-r from-basil-600 to-basil-700 text-white text-sm font-semibold shadow-soft hover:shadow-glow hover:-translate-y-0.5 active:translate-y-0 active:scale-95 transition-all duration-200"
              >
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-white/15 group-hover:bg-white/25 transition-colors">
                  <Salad size={14} aria-hidden="true" />
                </span>
                Customize Grocery
              </button>
            )}

            {goatBookingActive && (
              <NavLink
                to="/book-goat"
                className="group flex items-center gap-2 pl-3 pr-4 py-2 rounded-full bg-gradient-to-r from-mango-500 to-mango-600 text-basil-900 text-sm font-semibold shadow-soft hover:shadow-glow hover:-translate-y-0.5 active:translate-y-0 text-white active:scale-95 transition-all duration-200"
              >
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-white/30 group-hover:bg-white/45 transition-colors">
                  <Beef size={14} aria-hidden="true" />
                </span>
                Book a Goat
              </NavLink>
            )}
          </nav>

          {/* Search - desktop */}
          <SearchBar className="hidden md:block flex-1 max-w-md ml-auto" />

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2 ml-auto md:ml-0">
            <Link
              to="/wishlist"
              aria-label={`Wishlist, ${wishlistItems.length} items`}
              className="relative p-2 rounded-full hover:bg-basil-50 transition-colors"
            >
              <Heart size={20} className="text-ink" />
              {wishlistItems.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 flex items-center justify-center rounded-full bg-mango-400 text-basil-900 text-[10px] font-semibold">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label={`Cart, ${itemCount} items`}
              className="relative p-2 rounded-full hover:bg-basil-50 transition-colors"
            >
              <ShoppingCart size={20} className="text-ink" />
              {itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 flex items-center justify-center rounded-full bg-mango-400 text-basil-900 text-[10px] font-semibold">
                  {itemCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="hidden sm:block">
                <NavDropdown
                  label={
                    <span className="w-8 h-8 flex items-center justify-center rounded-full bg-basil-600 text-white text-xs font-semibold">
                      {user.name?.charAt(0).toUpperCase() || "U"}
                    </span>
                  }
                  panelClassName="right-0"
                  hideChevron
                >
                  {(close) => (
                    <div className="w-56 p-2">
                      <div className="px-3 py-2">
                        <p className="text-sm font-medium text-ink line-clamp-1">{user.name}</p>
                        <p className="text-xs text-ink-soft/60 line-clamp-1">{user.email}</p>
                      </div>
                      <div className="border-t border-basil-100 my-1" />
                      <Link
                        to="/account"
                        onClick={close}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink hover:bg-basil-50 transition-colors"
                      >
                        <User size={15} /> My Profile
                      </Link>
                      <Link
                        to="/account?tab=orders"
                        onClick={close}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink hover:bg-basil-50 transition-colors"
                      >
                        <Package size={15} /> Order History
                      </Link>
                      <button
                        onClick={() => {
                          close();
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-tomato-500 hover:bg-tomato-100/50 transition-colors"
                      >
                        <LogOut size={15} /> Log Out
                      </button>
                    </div>
                  )}
                </NavDropdown>
              </div>
            ) : (
              <Link
                to="/login"
                aria-label="Log in"
                className="hidden sm:flex p-2 rounded-full hover:bg-basil-50 transition-colors"
              >
                <User size={20} className="text-ink" />
              </Link>
            )}

            <button
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className="lg:hidden p-2 rounded-full hover:bg-basil-50 transition-colors"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Search - mobile (always visible, own row) */}
        <div className="md:hidden pb-3">
          <SearchBar inputId="nav-search-mobile" />
        </div>

        {/* Mobile nav links */}
        {menuOpen && (
          <nav className="lg:hidden flex flex-col gap-1 pb-4 max-h-[60vh] overflow-y-auto overscroll-contain">
            {/* Category accordion: tap a category to expand its subcategories */}
            <MobileAccordion title="Category">
              <div className="flex flex-col">
                {categories.map((cat) => (
                  <MobileCategoryItem
                    key={cat.id}
                    category={cat}
                    onNavigate={() => setMenuOpen(false)}
                  />
                ))}
              </div>
            </MobileAccordion>

            {/* Offers accordion: flat list with badges */}
            <MobileAccordion title="Offers & Deals">
              <div className="flex flex-col">
                {offersMenu.map((item) => {
                  const active = isOfferActive(item, location.pathname, location.search);
                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between gap-2 py-2.5 text-sm transition-colors ${
                        active ? "text-basil-700 font-semibold" : "text-ink hover:text-basil-600"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span
                          className={`shrink-0 text-[9px] font-bold tracking-wide px-1.5 py-0.5 rounded-full ${offerBadgeStyles[item.badge]}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </MobileAccordion>

            {customizeGroceryActive && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setCustomizeGroceryOpen(true);
                }}
                className="flex items-center gap-2.5 mx-1 mt-1 px-4 py-3 rounded-2xl bg-gradient-to-r from-basil-600 to-basil-700 text-white text-sm font-semibold shadow-soft active:scale-[0.98] transition-transform text-left"
              >
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white/15 shrink-0">
                  <Salad size={15} aria-hidden="true" />
                </span>
                Customize Grocery
              </button>
            )}

            {goatBookingActive && (
              <NavLink
                to="/book-goat"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 mx-1 mt-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-mango-500 to-mango-600 text-basil-900 text-sm font-semibold shadow-soft active:scale-[0.98] transition-transform"
              >
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white/30 shrink-0">
                  <Beef size={15} aria-hidden="true" />
                </span>
                Book a Goat
              </NavLink>
            )}

            {/* About (temporarily hidden, kept for future use)
            {simpleLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive ? "bg-basil-50 text-basil-700" : "text-ink-soft hover:bg-basil-50"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            */}

            {isAuthenticated ? (
              <>
                <Link
                  to="/account"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-ink-soft hover:bg-basil-50"
                >
                  My Account
                </Link>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                  className="text-left px-3 py-2 rounded-lg text-sm font-medium text-tomato-500 hover:bg-tomato-100/50"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-ink-soft hover:bg-basil-50"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-basil-600 hover:bg-basil-50"
                >
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        )}
      </div>

      {customizeGroceryOpen && (
        <CustomizeGroceryModal onClose={() => setCustomizeGroceryOpen(false)} />
      )}
    </header>
  );
}
