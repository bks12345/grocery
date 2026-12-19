import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Truck, Zap, Banknote, CreditCard, Smartphone, Loader2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import * as orderService from "../services/orderService";
import { getContent } from "../services/contentService";
import {
  AU_STATES,
  getCitiesForState,
  getSuburbsForCity,
} from "../data/australiaLocations";

const FREE_DELIVERY_THRESHOLD = 700;
const STANDARD_FEE = 49;
const EXPRESS_FEE = 99;

const initialAddress = {
  fullName: "",
  email: "",
  phone: "",
  state: "NSW",
  city: "Sydney",
  customCity: "",
  suburb: "",
  customSuburb: "",
  streetAddress: "",
  pincode: "",
};

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { discount = 0, appliedCode = null } = location.state || {};

  const [address, setAddress] = useState(initialAddress);
  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState(null);

  // Pre-warm the CMS Order Confirmation template while the customer is on checkout
  // so /order-confirmation renders the live admin template immediately with zero flash.
  useEffect(() => {
    getContent("order-confirmation").catch(() => {});
  }, []);

  // `user` loads asynchronously (session restore on refresh isn't instant),
  // so pre-filling via useState's initial value alone would often run
  // before the user is available. Fill in name/phone once they load,
  // without clobbering anything the person has already typed.
  useEffect(() => {
    if (!user) return;
    setAddress((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name || "",
      email: prev.email || user.email || "",
      phone: prev.phone || user.phone || "",
    }));
  }, [user]);

  const orderPlacedRef = useRef(false);

  useEffect(() => {
    if (items.length === 0 && !orderPlacedRef.current) {
      navigate("/cart", { replace: true });
    }
  }, [items.length, navigate]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      navigate("/login", { replace: true, state: { from: "/checkout" } });
    }
  }, [user, loading, navigate]);

  const availableCities = getCitiesForState(address.state);
  const availableSuburbs =
    address.city && address.city !== "__other__" ? getSuburbsForCity(address.city) : [];

  const deliveryFee =
    deliveryMethod === "express"
      ? EXPRESS_FEE
      : subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_FEE;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  const handleAddressChange = (field) => (e) =>
    setAddress((prev) => ({ ...prev, [field]: e.target.value }));

  const handleStateChange = (e) => {
    const nextState = e.target.value;
    const cities = getCitiesForState(nextState);
    const firstCity = cities[0] || "";
    setAddress((prev) => ({
      ...prev,
      state: nextState,
      city: firstCity,
      customCity: "",
      suburb: "",
      customSuburb: "",
      pincode: "",
    }));
  };

  const handleCityChange = (e) => {
    const nextCity = e.target.value;
    setAddress((prev) => ({
      ...prev,
      city: nextCity,
      customCity: nextCity === "__other__" ? prev.customCity : "",
      suburb: "",
      customSuburb: "",
      pincode: "",
    }));
  };

  const handleSuburbChange = (e) => {
    const nextSuburb = e.target.value;
    if (nextSuburb === "__other__") {
      setAddress((prev) => ({
        ...prev,
        suburb: "__other__",
        pincode: prev.pincode,
      }));
      return;
    }
    const matched = availableSuburbs.find((s) => s.name === nextSuburb);
    setAddress((prev) => ({
      ...prev,
      suburb: nextSuburb,
      customSuburb: "",
      pincode: matched ? matched.postcode : prev.pincode,
    }));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setPlacing(true);
    setError(null);

    const resolvedCity =
      address.city === "__other__" ? address.customCity.trim() : address.city;
    const resolvedSuburb =
      address.suburb === "__other__" ? address.customSuburb.trim() : address.suburb;
    const street = address.streetAddress.trim();
    const combinedAddressLine = [street, resolvedSuburb].filter(Boolean).join(", ");

    if (!address.state || !resolvedCity || !combinedAddressLine || !address.pincode.trim()) {
      setError("Please select your Australian state, city, address/suburb, and postcode.");
      setPlacing(false);
      return;
    }

    const formattedAddress = {
      fullName: address.fullName.trim(),
      email: address.email.trim(),
      phone: address.phone.trim(),
      addressLine: combinedAddressLine,
      suburb: resolvedSuburb,
      city: resolvedCity,
      state: address.state,
      country: "Australia",
      pincode: address.pincode.trim(),
    };

    try {
      const placedOrder = await orderService.placeOrder(
        {
          items: items.map((i) => ({
            productId: i.product?.id || i.id,
            name: i.product?.name || i.name || "Product",
            price: Number(i.product?.price ?? i.price ?? 0),
            quantity: Number(i.quantity || 1),
            image: i.product?.image || i.image || "",
          })),
          address: formattedAddress,
          deliveryMethod,
          paymentMethod,
          subtotal: Number(subtotal || 0),
          deliveryFee: Number(deliveryFee || 0),
          discount: Number(discount || 0),
          couponCode: appliedCode,
          total: Number(total || 0),
          estimatedDelivery:
            deliveryMethod === "express"
              ? "Tomorrow, 4pm – 9pm"
              : "2-3 business days",
        },
        user?.id || null
      );

      orderPlacedRef.current = true;
      const itemCount = items.reduce((sum, i) => sum + (Number(i.quantity) || 1), 0);
      clearCart();
      navigate("/order-confirmation", {
        replace: true,
        state: {
          orderId: placedOrder.orderId,
          customerName: formattedAddress.fullName || user?.name || "",
          estimatedDelivery: placedOrder.estimatedDelivery,
          total: placedOrder.total,
          itemCount,
          paymentMethod,
        },
      });
    } catch (err) {
      setError(err.message || "Something went wrong placing your order.");
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return null; // useEffect above redirects; avoid a flash of the empty form
  }

  if (loading || !user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 flex justify-center">
        <Loader2 size={32} className="text-basil-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl font-semibold text-ink">Checkout</h1>
      <p className="text-ink-soft text-sm mt-1">
        Almost there — just a few details and you're done.
      </p>

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-3 gap-8 mt-8">
        {/* Left: forms */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Delivery address */}
          <div className="card-elevated rounded-3xl p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-semibold text-ink">
                Delivery Address (Australia)
              </h2>
              <span className="text-xs font-medium text-basil-700 bg-basil-50 px-2.5 py-1 rounded-full">
                🇦🇺 Australia
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                label="Full name"
                value={address.fullName}
                onChange={handleAddressChange("fullName")}
                autoComplete="name"
                required
              />
              <Field
                label="Email address"
                type="email"
                value={address.email}
                onChange={handleAddressChange("email")}
                autoComplete="email"
                required
              />
              <Field
                label="Phone number"
                type="tel"
                value={address.phone}
                onChange={handleAddressChange("phone")}
                placeholder="e.g. 0412 345 678"
                autoComplete="tel"
                required
              />

              {/* State (Australia) Dropdown */}
              <SelectField
                label="State / Territory (Australia)"
                value={address.state}
                onChange={handleStateChange}
                required
              >
                <option value="">Select state...</option>
                {AU_STATES.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name} ({st.code})
                  </option>
                ))}
              </SelectField>

              {/* City / Region Dropdown */}
              <SelectField
                label="City / Region"
                value={address.city}
                onChange={handleCityChange}
                disabled={!address.state}
                required
              >
                <option value="">Select city...</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
                <option value="__other__">Other city / town (Enter manually)</option>
              </SelectField>

              {address.city === "__other__" && (
                <Field
                  label="Enter City / Town"
                  value={address.customCity}
                  onChange={handleAddressChange("customCity")}
                  placeholder="e.g. Bathurst"
                  required
                />
              )}

              {/* Suburb / Delivery Area Dropdown */}
              {availableSuburbs.length > 0 ? (
                <SelectField
                  label="Address / Suburb"
                  value={address.suburb}
                  onChange={handleSuburbChange}
                  required
                >
                  <option value="">Select suburb...</option>
                  {availableSuburbs.map((s) => (
                    <option key={`${s.name}-${s.postcode}`} value={s.name}>
                      {s.name} ({s.postcode})
                    </option>
                  ))}
                  <option value="__other__">Other suburb (Enter manually)</option>
                </SelectField>
              ) : (
                <Field
                  label="Address / Suburb"
                  value={address.customSuburb}
                  onChange={handleAddressChange("customSuburb")}
                  placeholder="Enter your suburb"
                  required
                />
              )}

              {address.suburb === "__other__" && (
                <Field
                  label="Enter Suburb"
                  value={address.customSuburb}
                  onChange={handleAddressChange("customSuburb")}
                  placeholder="e.g. Auburn"
                  required
                />
              )}

              <Field
                label="Street Address (Unit / House No. & Street)"
                value={address.streetAddress}
                onChange={handleAddressChange("streetAddress")}
                placeholder="e.g. Unit 4, 25 George Street"
                autoComplete="street-address"
                required
                className="sm:col-span-2"
              />

              <Field
                label="Postcode"
                value={address.pincode}
                onChange={handleAddressChange("pincode")}
                placeholder="e.g. 2150"
                autoComplete="postal-code"
                inputMode="numeric"
                maxLength={4}
                required
              />
            </div>
          </div>

          {/* Delivery method */}
          <div className="card-elevated rounded-3xl p-6">
            <h2 className="font-display text-lg font-semibold text-ink mb-4">
              Delivery Method
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <RadioCard
                icon={Truck}
                title="Standard Delivery"
                detail={
                  subtotal >= FREE_DELIVERY_THRESHOLD
                    ? "Free — 2 to 3 days"
                    : `$${STANDARD_FEE} — 2 to 3 days`
                }
                selected={deliveryMethod === "standard"}
                onSelect={() => setDeliveryMethod("standard")}
              />
              <RadioCard
                icon={Zap}
                title="Express Delivery"
                detail={`$${EXPRESS_FEE} — next day`}
                selected={deliveryMethod === "express"}
                onSelect={() => setDeliveryMethod("express")}
              />
            </div>
          </div>

          {/* Payment method */}
          <div className="card-elevated rounded-3xl p-6">
            <h2 className="font-display text-lg font-semibold text-ink mb-4">
              Payment Method
            </h2>
            <div className="flex flex-col gap-3">
              <RadioCard
                icon={Banknote}
                title="Cash on Delivery"
                detail="Pay when your order arrives"
                selected={paymentMethod === "cod"}
                onSelect={() => setPaymentMethod("cod")}
              />
              <RadioCard
                icon={CreditCard}
                title="Credit / Debit Card"
                detail="Card payment integration coming soon"
                selected={paymentMethod === "card"}
                onSelect={() => setPaymentMethod("card")}
                disabled
              />
              <RadioCard
                icon={Smartphone}
                title="UPI / Mobile Wallet"
                detail="Wallet integration coming soon"
                selected={paymentMethod === "upi"}
                onSelect={() => setPaymentMethod("upi")}
                disabled
              />
            </div>
          </div>
        </div>

        {/* Right: order summary */}
        <div className="lg:col-span-1">
          <div className="card-elevated rounded-3xl p-6 sticky top-40">
            <h2 className="font-display text-lg font-semibold text-ink mb-4">
              Order Summary
            </h2>

            <div className="flex flex-col gap-3 max-h-64 overflow-y-auto pr-1">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="text-ink line-clamp-1">{product.name}</p>
                    <p className="text-ink-soft/60 text-xs">Qty {quantity}</p>
                  </div>
                  <span className="text-ink font-medium shrink-0">
                    ${product.price * quantity}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 text-sm mt-4 pt-4 border-t border-basil-50">
              <div className="flex items-center justify-between text-ink-soft">
                <span>Subtotal</span>
                <span className="text-ink font-medium">${subtotal}</span>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between text-basil-600">
                  <span>Discount ({appliedCode})</span>
                  <span className="font-medium">−${discount}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-ink-soft">
                <span>Delivery</span>
                <span className="text-ink font-medium">
                  {deliveryFee === 0 ? "Free" : `$${deliveryFee}`}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-basil-50">
              <span className="font-semibold text-ink">Total</span>
              <span className="font-display text-xl font-semibold text-ink">${total}</span>
            </div>

            {error && (
              <p className="text-sm text-tomato-500 mt-3" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={placing}
              className="w-full mt-5 flex items-center justify-center gap-2 bg-basil-600 text-white py-3 rounded-full font-medium hover:bg-basil-700 hover:shadow-glow transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {placing ? (
                <>
                  <Loader2 size={17} className="animate-spin" /> Placing order...
                </>
              ) : (
                "Place Order"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Field({ label, className = "", ...inputProps }) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${className}`}>
      <span className="font-medium text-ink-soft">{label}</span>
      <input
        {...inputProps}
        className="px-4 py-2.5 rounded-full bg-cream shadow-soft focus:shadow-soft-lg outline-none transition-shadow text-ink"
      />
    </label>
  );
}

function SelectField({ label, className = "", children, ...selectProps }) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${className}`}>
      <span className="font-medium text-ink-soft">{label}</span>
      <select
        {...selectProps}
        className="px-4 py-2.5 rounded-full bg-cream shadow-soft focus:shadow-soft-lg outline-none transition-shadow text-ink cursor-pointer disabled:opacity-60"
      >
        {children}
      </select>
    </label>
  );
}

function RadioCard({ icon: Icon, title, detail, selected, onSelect, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={`flex items-center gap-3 p-4 rounded-2xl text-left transition-all ${
        disabled
          ? "opacity-50 cursor-not-allowed bg-cream"
          : selected
          ? "bg-basil-50 shadow-soft"
          : "bg-cream hover:bg-basil-50/60"
      }`}
    >
      <div
        className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${
          selected && !disabled ? "bg-basil-600 text-white" : "bg-white text-ink-soft shadow-soft"
        }`}
      >
        <Icon size={16} />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="text-xs text-ink-soft/70">{detail}</p>
      </div>
    </button>
  );
}
