import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  User,
  Package,
  Lock,
  LogOut,
  Loader2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  ShieldCheck,
  XCircle,
  AlertTriangle,
  X,
} from "lucide-react";
import { auth } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import * as authService from "../services/authService";
import * as orderService from "../services/orderService";

const tabs = [
  { id: "profile", label: "Profile", icon: User },
  { id: "orders", label: "Order History", icon: Package },
  { id: "security", label: "Security", icon: Lock },
];

export default function Account() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    tabs.some((t) => t.id === initialTab) ? initialTab : "profile"
  );

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab && tabs.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === "profile" ? {} : { tab: tabId }, { replace: true });
  };

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/login", { state: { from: "/account" }, replace: true });
    }
  }, [loading, isAuthenticated, navigate]);

  if (loading || !isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 flex justify-center">
        <Loader2 className="animate-spin text-basil-600" size={28} />
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-full bg-basil-600 text-white flex items-center justify-center font-display text-xl font-semibold shrink-0">
          {user.name?.charAt(0).toUpperCase() || "U"}
        </div>
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">{user.name}</h1>
          <p className="text-ink-soft text-sm">{user.email}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-[220px_1fr] gap-8">
        {/* Sidebar nav */}
        <nav className="card-elevated rounded-3xl p-3 flex md:flex-col gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleSelectTab(tab.id)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? "bg-basil-50 text-basil-700"
                  : "text-ink-soft hover:bg-basil-50/60"
              }`}
            >
              <tab.icon size={16} /> {tab.label}
            </button>
          ))}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-tomato-500 hover:bg-tomato-100/50 transition-colors whitespace-nowrap"
          >
            <LogOut size={16} /> Log Out
          </button>
        </nav>

        {/* Tab content */}
        <div>
          {activeTab === "profile" && <ProfileTab />}
          {activeTab === "orders" && <OrdersTab userId={user.id} />}
          {activeTab === "security" && <SecurityTab userId={user.id} />}
        </div>
      </div>
    </div>
  );
}

function ProfileTab() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user.name || "",
    email: user.email || "",
    phone: user.phone || "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setSaved(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ name: form.name.trim(), phone: form.phone.trim() });
      setSaved(true);
    } catch (err) {
      setError(err.message || "Couldn't save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-elevated rounded-3xl p-6">
      <h2 className="font-display text-lg font-semibold text-ink mb-4">
        Personal Information
      </h2>
      <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4 max-w-xl">
        <Field label="Full name" value={form.name} onChange={handleChange("name")} required />
        <Field
          label="Email (Primary Login - Unchangeable)"
          type="email"
          value={form.email}
          disabled
          readOnly
        />
        <Field label="Phone number" type="tel" value={form.phone} onChange={handleChange("phone")} />

        <div className="sm:col-span-2 flex items-center gap-3 mt-1">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-basil-600 text-white px-6 py-2.5 rounded-full font-medium hover:bg-basil-700 hover:shadow-glow transition-all disabled:opacity-60"
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            Save Changes
          </button>
          {saved && (
            <span className="flex items-center gap-1.5 text-sm text-basil-600">
              <CheckCircle2 size={15} /> Saved
            </span>
          )}
          {error && <span className="text-sm text-tomato-500">{error}</span>}
        </div>
      </form>
    </div>
  );
}

const orderStatusStyles = {
  confirmed: "bg-basil-50 text-basil-700 border-basil-200",
  shipped: "bg-mango-100 text-mango-700 border-mango-300",
  delivered: "bg-basil-600 text-white border-basil-600",
  cancelled: "bg-tomato-100 text-tomato-600 border-tomato-200",
};

const CANCEL_REASON_PRESETS = [
  "Ordered by mistake",
  "Changed my mind",
  "Need to update delivery address or items",
  "Delivery time is too long",
];

function OrdersTab({ userId }) {
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState({});
  const [cancellingTarget, setCancellingTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [submittingCancel, setSubmittingCancel] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const [cancelNotice, setCancelNotice] = useState(null);

  useEffect(() => {
    let cancelled = false;
    orderService.getOrderHistory(userId).then((data) => {
      if (!cancelled) {
        setOrders(data);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const toggleExpand = (orderId) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const openCancelModal = (order) => {
    setCancellingTarget(order);
    setCancelReason("");
    setCancelError(null);
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancellingTarget) return;
    setSubmittingCancel(true);
    setCancelError(null);
    try {
      const updated = await orderService.cancelOrder(cancellingTarget.orderId, cancelReason, {
        docId: cancellingTarget.id,
        userId,
      });
      setOrders((prev) =>
        (prev || []).map((o) =>
          o.orderId === cancellingTarget.orderId ? { ...o, ...updated, status: "cancelled" } : o
        )
      );
      setCancelNotice(
        `Order #${cancellingTarget.orderId} has been cancelled and a confirmation email has been sent.`
      );
      setTimeout(() => setCancelNotice(null), 6000);
      setCancellingTarget(null);
      setCancelReason("");
    } catch (err) {
      setCancelError(err.message || "Could not cancel this order. Please contact support.");
    } finally {
      setSubmittingCancel(false);
    }
  };

  if (loading) {
    return (
      <div className="card-elevated rounded-3xl p-10 flex justify-center">
        <Loader2 className="animate-spin text-basil-600" size={24} />
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="card-elevated rounded-3xl p-10 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-basil-50 flex items-center justify-center">
          <Package size={24} className="text-basil-600" aria-hidden="true" />
        </div>
        <p className="text-ink-soft mt-3 font-medium">You haven't placed any orders yet.</p>
        <p className="text-xs text-ink-soft/70 mt-1">
          When you place an order, its details and delivery tracking will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {cancelNotice && (
        <div className="bg-basil-50 border border-basil-200 text-basil-800 px-4 py-3 rounded-2xl text-sm flex items-center gap-2.5 shadow-soft">
          <CheckCircle2 size={18} className="text-basil-600 shrink-0" />
          <span>{cancelNotice}</span>
        </div>
      )}

      {orders.map((order) => {
        const isExpanded = expandedOrders[order.orderId] !== false; // Default expanded so items are always visible!
        const items = order.items || [];
        const status = (order.status || "confirmed").toLowerCase();
        const canCancel = status === "pending" || status === "confirmed";

        return (
          <div
            key={order.orderId}
            className="card-elevated rounded-3xl p-6 bg-white border border-basil-50 transition-all shadow-soft"
          >
            {/* Header: Order ID, Date & Status */}
            <div className="flex items-center justify-between flex-wrap gap-3 pb-4 border-b border-basil-50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-semibold text-base text-ink">
                    Order #{order.orderId}
                  </span>
                  <span
                    className={`text-xs font-semibold px-3 py-0.5 rounded-full border capitalize ${
                      orderStatusStyles[status] || "bg-basil-50 text-basil-700 border-basil-200"
                    }`}
                  >
                    {status}
                  </span>
                </div>
                <p className="text-xs text-ink-soft/70 mt-1">
                  Placed on{" "}
                  {new Date(order.placedAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-xs text-ink-soft block">Total</span>
                  <span className="font-display text-lg font-bold text-ink">
                    $
                    {typeof order.total === "number"
                      ? order.total.toFixed(2)
                      : Number(order.total || 0).toFixed(2)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleExpand(order.orderId)}
                  className="p-1.5 rounded-full text-ink-soft hover:bg-basil-50 transition-colors"
                  aria-label="Toggle order details"
                >
                  {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </div>
            </div>

            {/* Items List */}
            {isExpanded && (
              <div className="mt-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Items in this order ({items.length})
                </p>

                <div className="divide-y divide-basil-50/70">
                  {items.map((item, idx) => {
                    const price = Number(item.price ?? 0);
                    const qty = Number(item.quantity ?? 1);
                    const itemTotal = (price * qty).toFixed(2);

                    return (
                      <div
                        key={item.productId || idx}
                        className="py-3 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-12 h-12 rounded-xl object-cover border border-basil-100/60 shrink-0 bg-cream"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-basil-50 text-basil-700 font-bold flex items-center justify-center shrink-0 border border-basil-100 text-sm">
                              {(item.name || "P").charAt(0).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">
                              {item.name || "Item"}
                            </p>
                            <p className="text-xs text-ink-soft mt-0.5">
                              ${price.toFixed(2)} × {qty}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-sm font-bold text-ink">${itemTotal}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Order Summary & Delivery Address Footer */}
                <div className="mt-4 pt-4 border-t border-basil-50 grid sm:grid-cols-2 gap-4 text-xs text-ink-soft bg-basil-50/20 p-4 rounded-2xl">
                  <div>
                    <span className="font-semibold text-ink flex items-center gap-1 mb-1">
                      <MapPin size={13} className="text-basil-600" /> Delivery Address
                    </span>
                    <p className="text-ink">
                      {order.address?.fullName || "Valued Customer"}
                    </p>
                    <p>{order.address?.addressLine || ""}</p>
                    <p>
                      {[order.address?.city, order.address?.state, order.address?.pincode]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    {status === "cancelled" && order.cancelReason && (
                      <p className="mt-2 text-tomato-600 font-medium">
                        Cancellation reason: {order.cancelReason}
                      </p>
                    )}
                  </div>

                  <div className="sm:text-right space-y-1">
                    <p className="flex justify-between sm:justify-end gap-3">
                      <span>Subtotal:</span>
                      <span className="font-medium text-ink">
                        ${Number(order.subtotal || order.total || 0).toFixed(2)}
                      </span>
                    </p>
                    {Number(order.deliveryFee || 0) > 0 && (
                      <p className="flex justify-between sm:justify-end gap-3">
                        <span>Delivery:</span>
                        <span className="font-medium text-ink">
                          +${Number(order.deliveryFee).toFixed(2)}
                        </span>
                      </p>
                    )}
                    {Number(order.discount || 0) > 0 && (
                      <p className="flex justify-between sm:justify-end gap-3 text-tomato-500 font-medium">
                        <span>Discount:</span>
                        <span>-${Number(order.discount).toFixed(2)}</span>
                      </p>
                    )}
                    <p className="flex justify-between sm:justify-end gap-3 pt-1 border-t border-basil-100 font-bold text-ink text-sm">
                      <span>Total:</span>
                      <span className="text-basil-700">
                        ${Number(order.total || 0).toFixed(2)}
                      </span>
                    </p>
                  </div>
                </div>

                {canCancel && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => openCancelModal(order)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-tomato-50 text-tomato-600 hover:bg-tomato-100 border border-tomato-200 transition-colors"
                    >
                      <XCircle size={14} /> Cancel Order
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Cancel Order Confirmation Modal */}
      {cancellingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-elevated w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-basil-50">
              <div className="flex items-center gap-2 text-tomato-600 font-semibold">
                <AlertTriangle size={19} />
                Cancel Order #{cancellingTarget.orderId}
              </div>
              <button
                type="button"
                onClick={() => !submittingCancel && setCancellingTarget(null)}
                className="p-1 text-ink-soft hover:bg-basil-50 rounded-full transition-colors"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmCancel} className="p-6 flex flex-col gap-4">
              <p className="text-sm text-ink-soft leading-relaxed">
                Are you sure you want to cancel order{" "}
                <strong className="text-ink">#{cancellingTarget.orderId}</strong> ($
                {Number(cancellingTarget.total || 0).toFixed(2)})? A cancellation confirmation email
                will be sent to you.
              </p>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-ink-soft uppercase tracking-wider">
                  Reason for cancellation (Optional)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CANCEL_REASON_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCancelReason(preset)}
                      className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                        cancelReason === preset
                          ? "bg-tomato-500 text-white border-tomato-500"
                          : "bg-cream text-ink-soft border-basil-100 hover:bg-tomato-50 hover:text-tomato-600"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Add an optional note..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-cream border border-basil-100 focus:bg-white focus:border-tomato-300 outline-none text-sm text-ink resize-none"
                />
              </div>

              {cancelError && (
                <p className="text-xs text-tomato-600 font-medium">{cancelError}</p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={submittingCancel}
                  onClick={() => setCancellingTarget(null)}
                  className="px-5 py-2.5 rounded-full text-sm font-medium text-ink-soft hover:bg-basil-50 transition-colors"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  disabled={submittingCancel}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-tomato-500 text-white hover:bg-tomato-600 hover:shadow-glow disabled:opacity-60 transition-all"
                >
                  {submittingCancel ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <XCircle size={15} />
                  )}
                  Confirm Cancellation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SecurityTab({ userId }) {
  const isGoogleUser = auth.currentUser?.providerData?.some(
    (p) => p.providerId === "google.com"
  );

  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  if (isGoogleUser) {
    return (
      <div className="card-elevated rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-ink mb-4">Account Security</h2>
        <div className="flex items-start gap-3 p-5 rounded-2xl bg-basil-50 border border-basil-200 text-sm">
          <ShieldCheck size={22} className="shrink-0 text-basil-600 mt-0.5" />
          <div>
            <p className="font-medium text-ink">Signed in with Google</p>
            <p className="mt-1 text-ink-soft">
              Your authentication and password security are managed directly by Google. No separate Daalbhat password is required.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (form.next !== form.confirm) {
      setMessage({ type: "error", text: "New passwords don't match." });
      return;
    }
    if (form.next.length < 6) {
      setMessage({ type: "error", text: "New password must be at least 6 characters." });
      return;
    }

    setSaving(true);
    try {
      await authService.changePassword(userId, form.current, form.next);
      setMessage({ type: "success", text: "Password updated successfully." });
      setForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Couldn't update password." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-elevated rounded-3xl p-6">
      <h2 className="font-display text-lg font-semibold text-ink mb-4">Change Password</h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-sm">
        <Field
          label="Current password"
          type="password"
          value={form.current}
          onChange={handleChange("current")}
          required
        />
        <Field
          label="New password"
          type="password"
          value={form.next}
          onChange={handleChange("next")}
          required
        />
        <Field
          label="Confirm new password"
          type="password"
          value={form.confirm}
          onChange={handleChange("confirm")}
          required
        />

        {message && (
          <p className={`text-sm ${message.type === "success" ? "text-basil-600" : "text-tomato-500"}`}>
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="flex items-center justify-center gap-2 bg-basil-600 text-white py-2.5 rounded-full font-medium hover:bg-basil-700 hover:shadow-glow transition-all disabled:opacity-60 self-start px-6"
        >
          {saving && <Loader2 size={15} className="animate-spin" />}
          Update Password
        </button>
      </form>
    </div>
  );
}

function Field({ label, ...inputProps }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-ink-soft">{label}</span>
      <input
        {...inputProps}
        className="px-4 py-2.5 rounded-full bg-cream shadow-soft focus:shadow-soft-lg outline-none transition-shadow text-ink"
      />
    </label>
  );
}
