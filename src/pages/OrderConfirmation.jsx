import { Link, Navigate, useLocation } from "react-router-dom";
import { CheckCircle2, Package, Calendar, ArrowRight, Loader2 } from "lucide-react";
import { DEFAULT_CONTENT } from "../services/contentService";
import { useCmsContent } from "../hooks/useCmsContent";
import { renderTemplate, renderTemplateSegments } from "../utils/template";

export default function OrderConfirmation() {
  const location = useLocation();
  const state = location.state;
  const { content, loading } = useCmsContent("order-confirmation");

  // Guard against someone landing here directly without placing an order
  if (!state?.orderId) {
    return <Navigate to="/" replace />;
  }

  // Wait for CMS content before rendering so default fallback text never flashes first
  if (loading || !content) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 flex justify-center">
        <Loader2 size={28} className="text-basil-600 animate-spin" />
      </div>
    );
  }

  const { orderId, customerName, estimatedDelivery, total, itemCount, paymentMethod } = state;
  const formattedTotal = `$${
    typeof total === "number" ? total.toFixed(2) : Number(total || 0).toFixed(2)
  }`;
  const displayPaymentMethod =
    paymentMethod === "cod" ? content.codLabel || "Cash on Delivery" : paymentMethod;

  const templateVars = {
    orderId,
    customerName: customerName || "Valued Customer",
    itemCount: String(itemCount ?? 0),
    paymentMethod: displayPaymentMethod,
    total: formattedTotal,
    estimatedDelivery: estimatedDelivery || "",
  };

  const headingText = renderTemplate(
    content.heading || DEFAULT_CONTENT["order-confirmation"].heading,
    templateVars
  );
  const messageSegments = renderTemplateSegments(
    content.messageTemplate || DEFAULT_CONTENT["order-confirmation"].messageTemplate,
    templateVars
  );
  const extraNoteText = content.extraNote?.trim()
    ? renderTemplate(content.extraNote, templateVars)
    : "";

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <div className="w-16 h-16 mx-auto rounded-full bg-basil-50 flex items-center justify-center">
        <CheckCircle2 size={32} className="text-basil-600" />
      </div>
      <h1 className="mt-5 font-display text-3xl font-semibold text-ink">
        {headingText}
      </h1>
      <p className="mt-2 text-ink-soft whitespace-pre-line">
        {messageSegments.map((seg, idx) =>
          seg.type === "var" ? (
            <span key={idx} className="font-medium text-ink">
              {seg.value}
            </span>
          ) : (
            <span key={idx}>{seg.value}</span>
          )
        )}
      </p>

      <div className="card-elevated rounded-3xl p-6 mt-8 text-left">
        <div className="flex items-center justify-between py-2">
          <span className="text-sm text-ink-soft">
            {content.orderNumberLabel || "Order number"}
          </span>
          <span className="text-sm font-medium text-ink">#{orderId}</span>
        </div>
        <div className="flex items-center justify-between py-2 border-t border-basil-50">
          <span className="text-sm text-ink-soft">
            {content.itemsLabel || "Items"}
          </span>
          <span className="text-sm font-medium text-ink">{itemCount}</span>
        </div>
        <div className="flex items-center justify-between py-2 border-t border-basil-50">
          <span className="text-sm text-ink-soft">
            {content.paymentMethodLabel || "Payment method"}
          </span>
          <span className="text-sm font-medium text-ink">{displayPaymentMethod}</span>
        </div>
        <div className="flex items-center justify-between py-2 border-t border-basil-50">
          <span className="text-sm text-ink-soft">
            {content.totalPaidLabel || "Total paid"}
          </span>
          <span className="font-display text-lg font-semibold text-ink">
            {formattedTotal}
          </span>
        </div>
      </div>

      {extraNoteText && (
        <div className="mt-6 rounded-2xl bg-basil-50/70 border border-basil-100 px-5 py-4 text-sm text-ink-soft text-left whitespace-pre-line leading-relaxed">
          {extraNoteText}
        </div>
      )}

      <div className="flex items-center gap-3 justify-center mt-6 text-sm text-ink-soft">
        <Package size={16} className="text-basil-600" />
        <span>{content.estimatedDeliveryLabel || "Estimated delivery:"}</span>
        <span className="font-medium text-ink flex items-center gap-1">
          <Calendar size={14} /> {estimatedDelivery}
        </span>
      </div>

      <div className="flex flex-wrap gap-3 justify-center mt-8">
        <Link
          to={content.primaryCtaLink || "/shop"}
          className="inline-flex items-center gap-2 bg-basil-600 text-white px-6 py-3 rounded-full font-medium hover:bg-basil-700 hover:shadow-glow transition-all"
        >
          {content.primaryCtaLabel || "Continue Shopping"} <ArrowRight size={17} />
        </Link>
        <Link
          to={content.secondaryCtaLink || "/"}
          className="inline-flex items-center gap-2 bg-white shadow-soft text-ink px-6 py-3 rounded-full font-medium hover:shadow-soft-lg transition-shadow"
        >
          {content.secondaryCtaLabel || "Back to Home"}
        </Link>
      </div>
    </div>
  );
}
