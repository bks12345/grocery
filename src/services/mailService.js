import emailjs from "@emailjs/browser";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { getEmailSenderSettings, getTemplate } from "./adminTemplateService";
import { escapeHtml, renderTemplate, htmlToPlainText } from "../utils/template";

function formatPaymentMethod(paymentMethod) {
  if (!paymentMethod || paymentMethod === "cod") return "Cash on Delivery";
  if (paymentMethod === "card") return "Credit / Debit Card";
  if (paymentMethod === "bank_transfer") return "Bank Transfer";
  return String(paymentMethod);
}

function formatDeliveryMethod(deliveryMethod) {
  if (deliveryMethod === "express") return "Express Delivery";
  if (deliveryMethod === "pickup") return "Store Pickup";
  return "Standard Delivery";
}

/**
 * Dispatches an automated email notification (client-side & serverless).
 * 1. Writes to Firestore `mail` collection (compatible with Firebase Trigger Email extension)
 * 2. Uses EmailJS with full parameter object support
 */
export async function sendEmailNotification({
  to,
  subject,
  html,
  fromEmail,
  fromName,
  orderParams = {},
}) {
  if (!to) {
    console.warn("[mailService] Skipping email dispatch: No recipient email provided.");
    return { success: false, error: "No recipient email" };
  }

  const senderSettings = await getEmailSenderSettings();
  const effectiveSenderEmail = fromEmail || senderSettings.senderEmail || "orders@daalbhat.com";
  const effectiveSenderName = fromName || senderSettings.senderName || "Daalbhat Grocery";

  console.log(`\n======================================================`);
  console.log(`✉️ [EMAIL DISPATCH] ${orderParams.email_title || subject}`);
  console.log(`From: ${effectiveSenderName} <${effectiveSenderEmail}>`);
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Header Title: ${orderParams.email_title || "N/A"}`);
  console.log(`Status: ${orderParams.status || "N/A"}`);
  console.log(`Message: ${orderParams.status_message || htmlToPlainText(html)}`);
  console.log(`======================================================\n`);

  // 1. Write to Firestore `mail` collection (Official Firebase Trigger Email format)
  try {
    await addDoc(collection(db, "mail"), {
      to,
      from: `${effectiveSenderName} <${effectiveSenderEmail}>`,
      message: {
        subject,
        html,
      },
      orderParams,
      createdAt: new Date().toISOString(),
      status: "PENDING",
    });
  } catch (err) {
    console.warn("[mailService] Firestore mail queue record warning:", err.message);
  }

  // 2. If EmailJS keys are configured, send live email immediately from browser
  if (
    senderSettings.emailjsServiceId &&
    senderSettings.emailjsTemplateId &&
    senderSettings.emailjsPublicKey
  ) {
    try {
      const plainMessage = orderParams.status_message || htmlToPlainText(html);
      const templateParams = {
        to_email: to,
        user_email: to,
        email: to,
        recipient: to,
        recipient_email: to,
        to_name: to.split("@")[0],
        name: to.split("@")[0],
        from_name: effectiveSenderName,
        from_email: effectiveSenderEmail,
        reply_to: effectiveSenderEmail,
        subject: subject,
        message: plainMessage,
        message_html: html,
        html: html,
        // Header title aliases so all EmailJS template variable names work:
        email_title: orderParams.email_title || subject,
        header_title: orderParams.email_title || subject,
        order_title: orderParams.email_title || subject,
        heading: orderParams.email_title || subject,
        title: orderParams.email_title || subject,
        head: orderParams.email_title || subject,
        ...orderParams,
      };

      const res = await emailjs.send(
        senderSettings.emailjsServiceId.trim(),
        senderSettings.emailjsTemplateId.trim(),
        templateParams,
        senderSettings.emailjsPublicKey.trim()
      );
      console.log(`[mailService] Live email successfully delivered via EmailJS to ${to}`, res);
      return { success: true, live: true };
    } catch (err) {
      const errorMsg =
        err?.text || err?.message || "EmailJS 422: Template parameter mismatch or invalid keys";
      console.warn("[mailService] EmailJS delivery warning:", errorMsg);
      return { success: false, error: errorMsg, queued: true };
    }
  }

  return { success: true, queued: true };
}

/**
 * Builds the HTML receipt layout dynamically based on status and admin template body HTML.
 */
function buildReceiptHtml({
  title = "Order Confirmed!",
  status = "CONFIRMED",
  bodyHtml = "",
  statusMessage = "We'll send you tracking information when your order ships.",
  statusColor = "#458500",
  orderId,
  items = [],
  shipping = "0.00",
  tax = "0.00",
  total = "0.00",
  customerEmail = "",
}) {
  const safeTitle = escapeHtml(title);
  const safeOrderId = escapeHtml(orderId);
  const safeStatus = escapeHtml(status);
  const safeCustomerEmail = escapeHtml(customerEmail);
  const messageSectionHtml =
    bodyHtml && bodyHtml.trim()
      ? bodyHtml
      : `<p style="margin: 0;">${escapeHtml(statusMessage)}</p>`;

  const itemsHtml = items
    .map(
      (item) => `
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px;">
        <tr style="vertical-align: top">
          <td style="padding: 12px 8px 0 4px; display: inline-block; width: max-content">
            <img style="height: 64px; width: 64px; object-fit: cover; border-radius: 8px; border: 1px solid #eee;" height="64px" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" />
          </td>
          <td style="padding: 12px 8px 0 8px; width: 100%">
            <div style="font-weight: 600; color: #1e293b;">${escapeHtml(item.name)}</div>
            <div style="font-size: 13px; color: #64748b; padding-top: 4px">QTY: ${item.units}</div>
          </td>
          <td style="padding: 12px 4px 0 0; white-space: nowrap; text-align: right;">
            <strong>$${item.price}</strong>
          </td>
        </tr>
      </table>`
    )
    .join("");

  return `
<div style="font-family: system-ui, -apple-system, sans-serif; font-size: 14px; color: #333; padding: 14px 8px; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: auto; background-color: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
    <!-- Dynamic Header Bar -->
    <div style="border-top: 6px solid ${statusColor}; padding: 18px 20px; background-color: #fafdf5; border-bottom: 1px solid #ecfccb;">
      <span style="font-size: 18px; color: #2d5a00; font-weight: bold; vertical-align: middle;">
        Daalbhat Grocery
      </span>
      <span style="font-size: 15px; vertical-align: middle; border-left: 2px solid ${statusColor}; padding-left: 10px; margin-left: 10px; color: #1e293b;">
        <strong>${safeTitle}</strong>
      </span>
    </div>
    <div style="padding: 20px">
      <div style="color: #475569; margin-top: 0; font-size: 14px; line-height: 1.6;">
        ${messageSectionHtml}
      </div>

      <div style="padding-bottom: 8px; border-bottom: 2px solid #333; margin-top: 16px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="text-align: left; font-size: 14px; font-weight: bold; color: #1e293b;">
              Order # ${safeOrderId}
            </td>
            <td style="text-align: right;">
              <span style="background-color: ${statusColor}18; color: ${statusColor}; font-weight: bold; padding: 4px 12px; border-radius: 9999px; font-size: 12px; border: 1px solid ${statusColor}40;">
                ${safeStatus}
              </span>
            </td>
          </tr>
        </table>
      </div>

      <div style="padding-top: 8px;">
        ${itemsHtml}
      </div>

      <div style="padding: 16px 0;">
        <div style="border-top: 2px solid #e2e8f0"></div>
      </div>
      <table style="border-collapse: collapse; width: 100%; text-align: right; font-size: 14px;">
        <tr>
          <td style="width: 50%"></td>
          <td style="color: #64748b; padding: 4px 8px;">Shipping</td>
          <td style="padding: 4px 8px; white-space: nowrap;">$${shipping}</td>
        </tr>
        <tr>
          <td style="width: 50%"></td>
          <td style="color: #64748b; padding: 4px 8px;">Taxes</td>
          <td style="padding: 4px 8px; white-space: nowrap;">$${tax}</td>
        </tr>
        <tr>
          <td style="width: 50%"></td>
          <td style="border-top: 2px solid #333; padding-top: 8px;">
            <strong style="white-space: nowrap; font-size: 15px;">Order Total</strong>
          </td>
          <td style="padding: 8px 8px; border-top: 2px solid #333; white-space: nowrap; font-size: 16px; color: ${statusColor};">
            <strong>$${total}</strong>
          </td>
        </tr>
      </table>
    </div>
  </div>
  <div style="max-width: 600px; margin: 12px auto; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      This email was sent to ${safeCustomerEmail}<br />
      Status: ${safeStatus} | Daalbhat Grocery
    </p>
  </div>
</div>`;
}

/**
 * Sends an Order Confirmation notification to the customer upon checkout
 * using the admin-configured `order_confirmation` template.
 */
export async function sendOrderConfirmationEmail(order) {
  try {
    const customerEmail = order.address?.email || order.email;
    if (!customerEmail) return;

    const [senderSettings, template] = await Promise.all([
      getEmailSenderSettings(),
      getTemplate("order_confirmation"),
    ]);

    const orderId = order.orderId || order.id;
    const customerName = order.address?.fullName || "Valued Customer";
    const orderItems = (order.items || []).map((item) => ({
      name: item.name || "Grocery Item",
      units: Number(item.quantity || 1),
      price: Number(item.price || 0).toFixed(2),
      image_url:
        item.image ||
        "https://images.unsplash.com/photo-1542838132-92c53300491e?w=120&auto=format&fit=crop&q=80",
    }));

    const itemCount = orderItems.reduce((sum, item) => sum + item.units, 0);
    const shippingCost = Number(order.deliveryFee || 0).toFixed(2);
    const discountCost = Number(order.discount || 0).toFixed(2);
    const subtotalCost = Number(order.subtotal ?? order.total ?? 0).toFixed(2);
    const taxCost = "0.00";
    const totalCost = Number(order.total || 0).toFixed(2);
    const paymentMethodLabel = formatPaymentMethod(order.paymentMethod);
    const deliveryMethodLabel = formatDeliveryMethod(order.deliveryMethod);
    const estimatedDelivery = order.estimatedDelivery || "2-3 business days";

    const variables = {
      orderId,
      customerName,
      total: `$${totalCost}`,
      subtotal: `$${subtotalCost}`,
      deliveryFee: `$${shippingCost}`,
      discount: `$${discountCost}`,
      itemCount: String(itemCount),
      paymentMethod: paymentMethodLabel,
      deliveryMethod: deliveryMethodLabel,
      estimatedDelivery,
    };

    const subject = template?.subject
      ? renderTemplate(template.subject, variables)
      : `Order Confirmed #${orderId}!`;
    const renderedBodyHtml = template?.bodyHtml
      ? renderTemplate(template.bodyHtml, variables, { escapeValues: true })
      : `<p>We've received your order and are preparing your fresh groceries.</p>`;
    const statusMessage =
      htmlToPlainText(renderedBodyHtml) ||
      "We've received your order and are preparing your fresh groceries.";

    const title = subject;
    const status = "CONFIRMED";
    const statusColor = "#458500";

    const bodyHtml = buildReceiptHtml({
      title,
      status,
      bodyHtml: renderedBodyHtml,
      statusMessage,
      statusColor,
      orderId,
      items: orderItems,
      shipping: shippingCost,
      tax: taxCost,
      total: totalCost,
      customerEmail,
    });

    return await sendEmailNotification({
      to: customerEmail,
      subject,
      html: bodyHtml,
      fromEmail: senderSettings.senderEmail,
      fromName: senderSettings.senderName,
      orderParams: {
        order_id: orderId,
        customer_name: customerName,
        email_title: title,
        header_title: title,
        order_title: title,
        title: title,
        status: status,
        status_message: statusMessage,
        status_color: statusColor,
        payment_method: paymentMethodLabel,
        delivery_method: deliveryMethodLabel,
        estimated_delivery: estimatedDelivery,
        item_count: itemCount,
        orders: orderItems,
        cost: {
          shipping: shippingCost,
          tax: taxCost,
          total: totalCost,
        },
        cost_shipping: shippingCost,
        cost_tax: taxCost,
        cost_total: totalCost,
        email: customerEmail,
        order_total: totalCost,
      },
    });
  } catch (err) {
    console.error("[mailService] Failed to send order confirmation email:", err);
  }
}

/**
 * Sends a New Order Alert to the configured store administrator email
 * using the admin-configured `admin_new_order` template.
 */
export async function sendAdminNewOrderEmail(order) {
  try {
    const [senderSettings, template] = await Promise.all([
      getEmailSenderSettings(),
      getTemplate("admin_new_order"),
    ]);

    const adminEmail = senderSettings.senderEmail;
    if (!adminEmail) return;

    const orderId = order.orderId || order.id;
    const customerName = order.address?.fullName || "Customer";
    const customerEmail = order.address?.email || order.email || "N/A";
    const phone = order.address?.phone || "N/A";

    const orderItems = (order.items || []).map((item) => ({
      name: item.name || "Grocery Item",
      units: Number(item.quantity || 1),
      price: Number(item.price || 0).toFixed(2),
      image_url:
        item.image ||
        "https://images.unsplash.com/photo-1542838132-92c53300491e?w=120&auto=format&fit=crop&q=80",
    }));

    const itemCount = orderItems.reduce((sum, item) => sum + item.units, 0);
    const shippingCost = Number(order.deliveryFee || 0).toFixed(2);
    const discountCost = Number(order.discount || 0).toFixed(2);
    const subtotalCost = Number(order.subtotal ?? order.total ?? 0).toFixed(2);
    const taxCost = "0.00";
    const totalCost = Number(order.total || 0).toFixed(2);
    const paymentMethodLabel = formatPaymentMethod(order.paymentMethod);
    const deliveryMethodLabel = formatDeliveryMethod(order.deliveryMethod);
    const estimatedDelivery = order.estimatedDelivery || "2-3 business days";

    const variables = {
      orderId,
      customerName,
      customerEmail,
      phone,
      total: `$${totalCost}`,
      subtotal: `$${subtotalCost}`,
      deliveryFee: `$${shippingCost}`,
      discount: `$${discountCost}`,
      itemCount: String(itemCount),
      deliveryMethod: deliveryMethodLabel,
      paymentMethod: paymentMethodLabel,
      estimatedDelivery,
    };

    const subject = template?.subject
      ? renderTemplate(template.subject, variables)
      : `New Store Order - #${orderId}`;
    const renderedBodyHtml = template?.bodyHtml
      ? renderTemplate(template.bodyHtml, variables, { escapeValues: true })
      : `<p>A new order #${escapeHtml(orderId)} of $${totalCost} has been placed via ${escapeHtml(deliveryMethodLabel)}.</p>`;
    const statusMessage =
      htmlToPlainText(renderedBodyHtml) ||
      `A new order #${orderId} of $${totalCost} has been placed.`;

    const title = subject;
    const status = "NEW ORDER";
    const statusColor = "#0284c7";

    const bodyHtml = buildReceiptHtml({
      title,
      status,
      bodyHtml: renderedBodyHtml,
      statusMessage,
      statusColor,
      orderId,
      items: orderItems,
      shipping: shippingCost,
      tax: taxCost,
      total: totalCost,
      customerEmail: adminEmail,
    });

    return await sendEmailNotification({
      to: adminEmail,
      subject,
      html: bodyHtml,
      fromEmail: senderSettings.senderEmail,
      fromName: senderSettings.senderName,
      orderParams: {
        order_id: orderId,
        customer_name: customerName,
        customer_email: customerEmail,
        phone,
        email_title: title,
        header_title: title,
        order_title: title,
        title: title,
        status: status,
        status_message: statusMessage,
        status_color: statusColor,
        payment_method: paymentMethodLabel,
        delivery_method: deliveryMethodLabel,
        item_count: itemCount,
        orders: orderItems,
        cost: {
          shipping: shippingCost,
          tax: taxCost,
          total: totalCost,
        },
        cost_shipping: shippingCost,
        cost_tax: taxCost,
        cost_total: totalCost,
        email: adminEmail,
        order_total: totalCost,
      },
    });
  } catch (err) {
    console.error("[mailService] Failed to send admin new order email:", err);
  }
}

/**
 * Sends an Order Cancelled notification email to both the customer and the
 * configured store admin email using the admin-configured `order_cancelled` template.
 */
export async function sendOrderCancelledEmail(order, cancelReason = "") {
  try {
    const customerEmail = order.address?.email || order.email;
    const [senderSettings, template] = await Promise.all([
      getEmailSenderSettings(),
      getTemplate("order_cancelled"),
    ]);

    const orderId = order.orderId || order.id;
    const customerName = order.address?.fullName || "Valued Customer";
    const orderItems = (order.items || []).map((item) => ({
      name: item.name || "Grocery Item",
      units: Number(item.quantity || 1),
      price: Number(item.price || 0).toFixed(2),
      image_url:
        item.image ||
        "https://images.unsplash.com/photo-1542838132-92c53300491e?w=120&auto=format&fit=crop&q=80",
    }));

    const itemCount = orderItems.reduce((sum, item) => sum + item.units, 0);
    const shippingCost = Number(order.deliveryFee || 0).toFixed(2);
    const taxCost = "0.00";
    const totalCost = Number(order.total || 0).toFixed(2);
    const paymentMethodLabel = formatPaymentMethod(order.paymentMethod);
    const deliveryMethodLabel = formatDeliveryMethod(order.deliveryMethod);
    const cleanReason = String(cancelReason || order.cancelReason || "").trim();
    const cancelReasonText = cleanReason ? `Reason: ${cleanReason}.` : "";

    const variables = {
      orderId,
      customerName,
      status: "CANCELLED",
      total: `$${totalCost}`,
      itemCount: String(itemCount),
      paymentMethod: paymentMethodLabel,
      deliveryMethod: deliveryMethodLabel,
      cancelReason: cleanReason || "Cancelled by customer",
      cancelReasonText,
    };

    const subject = template?.subject
      ? renderTemplate(template.subject, variables)
      : `Order Cancelled - #${orderId}`;
    const renderedBodyHtml = template?.bodyHtml
      ? renderTemplate(template.bodyHtml, variables, { escapeValues: true })
      : `<p>Hello ${escapeHtml(customerName)}, your order <strong>#${escapeHtml(orderId)}</strong> has been cancelled.${cleanReason ? ` Reason: ${escapeHtml(cleanReason)}.` : ""}</p>`;
    const statusMessage =
      htmlToPlainText(renderedBodyHtml) ||
      `Hello ${customerName}, your order #${orderId} has been cancelled.`;

    const title = subject;
    const status = "CANCELLED";
    const statusColor = "#ef4444";

    const dispatches = [];

    if (customerEmail) {
      const customerHtml = buildReceiptHtml({
        title,
        status,
        bodyHtml: renderedBodyHtml,
        statusMessage,
        statusColor,
        orderId,
        items: orderItems,
        shipping: shippingCost,
        tax: taxCost,
        total: totalCost,
        customerEmail,
      });

      dispatches.push(
        sendEmailNotification({
          to: customerEmail,
          subject,
          html: customerHtml,
          fromEmail: senderSettings.senderEmail,
          fromName: senderSettings.senderName,
          orderParams: {
            order_id: orderId,
            customer_name: customerName,
            email_title: title,
            header_title: title,
            order_title: title,
            heading: title,
            title: title,
            status,
            status_message: statusMessage,
            status_color: statusColor,
            cancel_reason: cleanReason || "Cancelled by customer",
            payment_method: paymentMethodLabel,
            delivery_method: deliveryMethodLabel,
            item_count: itemCount,
            orders: orderItems,
            cost: {
              shipping: shippingCost,
              tax: taxCost,
              total: totalCost,
            },
            cost_shipping: shippingCost,
            cost_tax: taxCost,
            cost_total: totalCost,
            email: customerEmail,
            order_total: totalCost,
          },
        })
      );
    }

    // Also alert store admin email when customer cancels an order
    const adminEmail = senderSettings.senderEmail;
    if (adminEmail && adminEmail.toLowerCase() !== (customerEmail || "").toLowerCase()) {
      const adminSubject = `Order Cancelled by Customer - #${orderId} ($${totalCost})`;
      const adminBodyHtml = `<p>Customer <strong>${escapeHtml(customerName)}</strong> (${escapeHtml(customerEmail || "N/A")}) cancelled order <strong>#${escapeHtml(orderId)}</strong> for <strong>$${totalCost}</strong>.${cleanReason ? `<br /><strong>Reason:</strong> ${escapeHtml(cleanReason)}` : ""}</p>`;
      const adminStatusMsg = htmlToPlainText(adminBodyHtml);
      const adminHtml = buildReceiptHtml({
        title: adminSubject,
        status,
        bodyHtml: adminBodyHtml,
        statusMessage: adminStatusMsg,
        statusColor,
        orderId,
        items: orderItems,
        shipping: shippingCost,
        tax: taxCost,
        total: totalCost,
        customerEmail: adminEmail,
      });

      dispatches.push(
        sendEmailNotification({
          to: adminEmail,
          subject: adminSubject,
          html: adminHtml,
          fromEmail: senderSettings.senderEmail,
          fromName: senderSettings.senderName,
          orderParams: {
            order_id: orderId,
            customer_name: customerName,
            email_title: adminSubject,
            header_title: adminSubject,
            order_title: adminSubject,
            title: adminSubject,
            status,
            status_message: adminStatusMsg,
            status_color: statusColor,
            cancel_reason: cleanReason || "Cancelled by customer",
            orders: orderItems,
            cost: {
              shipping: shippingCost,
              tax: taxCost,
              total: totalCost,
            },
            cost_shipping: shippingCost,
            cost_tax: taxCost,
            cost_total: totalCost,
            email: adminEmail,
            order_total: totalCost,
          },
        })
      );
    }

    return await Promise.all(dispatches);
  } catch (err) {
    console.error("[mailService] Failed to send order cancelled email:", err);
  }
}

/**
 * Sends an Order Status Update notification to the customer
 * using the admin-configured `order_status` template (or `order_cancelled` when cancelled).
 */
export async function sendOrderStatusEmail(order, newStatus) {
  try {
    const customerEmail = order.address?.email || order.email;
    if (!customerEmail) {
      console.warn("[mailService] Cannot send status email: No email on order record.");
      return;
    }

    const statusKey = (newStatus || "confirmed").toLowerCase();
    if (statusKey === "cancelled") {
      return await sendOrderCancelledEmail(order, order.cancelReason || "Cancelled by store administrator");
    }

    const [senderSettings, template] = await Promise.all([
      getEmailSenderSettings(),
      getTemplate("order_status"),
    ]);

    const customerName = order.address?.fullName || "Valued Customer";
    const orderId = order.orderId || order.id;
    const formattedStatus = statusKey.replace(/_/g, " ").toUpperCase();

    const statusSubjects = {
      confirmed: `Order Confirmed #${orderId}!`,
      processing: `🔄 Order Processing #${orderId}!`,
      shipped: `🚚 Order Shipped #${orderId}!`,
      delivered: `🎉 Order Delivered #${orderId}!`,
      cancelled: `❌ Order Cancelled #${orderId}`,
    };

    const statusColors = {
      confirmed: "#458500",
      processing: "#0284c7",
      shipped: "#f59e0b",
      delivered: "#16a34a",
      cancelled: "#ef4444",
    };

    const statusMessages = {
      confirmed: `your order #${orderId} is confirmed and our team is preparing your items.`,
      processing: `your order #${orderId} is currently being packed with fresh items.`,
      shipped: `great news! Your groceries for order #${orderId} are on their way to your address.`,
      delivered: `your order #${orderId} has been successfully delivered. Enjoy your fresh groceries!`,
      cancelled: `your order #${orderId} has been cancelled. Please contact us if you need help.`,
    };

    const orderItems = (order.items || []).map((item) => ({
      name: item.name || "Grocery Item",
      units: Number(item.quantity || 1),
      price: Number(item.price || 0).toFixed(2),
      image_url:
        item.image ||
        "https://images.unsplash.com/photo-1542838132-92c53300491e?w=120&auto=format&fit=crop&q=80",
    }));

    const itemCount = orderItems.reduce((sum, item) => sum + item.units, 0);
    const shippingCost = Number(order.deliveryFee || 0).toFixed(2);
    const taxCost = "0.00";
    const totalCost = Number(order.total || 0).toFixed(2);
    const paymentMethodLabel = formatPaymentMethod(order.paymentMethod);
    const deliveryMethodLabel = formatDeliveryMethod(order.deliveryMethod);
    const estimatedDelivery = order.estimatedDelivery || "2-3 business days";
    const defaultStatusMessage =
      statusMessages[statusKey] || `your order #${orderId} status has been updated to ${formattedStatus}.`;

    const variables = {
      orderId,
      customerName,
      status: formattedStatus,
      statusMessage: defaultStatusMessage,
      total: `$${totalCost}`,
      estimatedDelivery,
      deliveryMethod: deliveryMethodLabel,
      paymentMethod: paymentMethodLabel,
      itemCount: String(itemCount),
    };

    const subject = template?.subject
      ? renderTemplate(template.subject, variables)
      : statusSubjects[statusKey] || `Order ${formattedStatus} #${orderId}!`;
    const renderedBodyHtml = template?.bodyHtml
      ? renderTemplate(template.bodyHtml, variables, { escapeValues: true })
      : `<p>Hello ${escapeHtml(customerName)}, ${escapeHtml(defaultStatusMessage)}</p>`;
    const statusMessage =
      htmlToPlainText(renderedBodyHtml) || `Hello ${customerName}, ${defaultStatusMessage}`;

    const title = subject;
    const statusColor = statusColors[statusKey] || "#458500";

    const bodyHtml = buildReceiptHtml({
      title,
      status: formattedStatus,
      bodyHtml: renderedBodyHtml,
      statusMessage,
      statusColor,
      orderId,
      items: orderItems,
      shipping: shippingCost,
      tax: taxCost,
      total: totalCost,
      customerEmail,
    });

    return await sendEmailNotification({
      to: customerEmail,
      subject,
      html: bodyHtml,
      fromEmail: senderSettings.senderEmail,
      fromName: senderSettings.senderName,
      orderParams: {
        order_id: orderId,
        customer_name: customerName,
        email_title: title,
        header_title: title,
        order_title: title,
        heading: title,
        title: title,
        head: title,
        status: formattedStatus,
        status_message: statusMessage,
        status_color: statusColor,
        payment_method: paymentMethodLabel,
        delivery_method: deliveryMethodLabel,
        estimated_delivery: estimatedDelivery,
        item_count: itemCount,
        orders: orderItems,
        cost: {
          shipping: shippingCost,
          tax: taxCost,
          total: totalCost,
        },
        cost_shipping: shippingCost,
        cost_tax: taxCost,
        cost_total: totalCost,
        email: customerEmail,
        order_total: totalCost,
      },
    });
  } catch (err) {
    console.error("[mailService] Failed to send order status email:", err);
  }
}

/**
 * Builds HTML for Nepal Custom Sourcing / Delivery Orders.
 */
function buildNepalReceiptHtml({
  title = "Nepal Order Request Received!",
  status = "PENDING",
  bodyHtml = "",
  statusMessage = "We've received your Nepal order request and will contact you shortly.",
  statusColor = "#458500",
  orderId,
  customerName = "Customer",
  phone = "",
  deliveryAddress = "",
  items = [],
  notes = "",
  customerEmail = "",
}) {
  const safeTitle = escapeHtml(title);
  const safeOrderId = escapeHtml(orderId);
  const safeStatus = escapeHtml(status);
  const safeCustomerName = escapeHtml(customerName);
  const safePhone = escapeHtml(phone || "N/A");
  const safeAddress = escapeHtml(deliveryAddress || "N/A");
  const safeNotes = escapeHtml(notes);
  const safeCustomerEmail = escapeHtml(customerEmail || "customer");
  const messageSectionHtml =
    bodyHtml && bodyHtml.trim()
      ? bodyHtml
      : `<p style="margin: 0;">${escapeHtml(statusMessage)}</p>`;

  const itemsRows = (items || [])
    .map(
      (item, idx) => `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 10px 8px; font-weight: 600; color: #1e293b;">
          ${idx + 1}. ${escapeHtml(item.name || "Custom Item")}
        </td>
        <td style="padding: 10px 8px; text-align: right; color: #64748b; font-weight: 500;">
          ${escapeHtml(item.quantity || "1")}
        </td>
      </tr>`
    )
    .join("");

  return `
<div style="font-family: system-ui, -apple-system, sans-serif; font-size: 14px; color: #333; padding: 14px 8px; background-color: #f8fafc;">
  <div style="max-width: 600px; margin: auto; background-color: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
    <!-- Dynamic Header Bar -->
    <div style="border-top: 6px solid ${statusColor}; padding: 20px 24px; background-color: #fafdf5; border-bottom: 1px solid #ecfccb;">
      <span style="font-size: 18px; color: #2d5a00; font-weight: bold; vertical-align: middle;">
        Daalbhat 🇳🇵 Order from Nepal
      </span>
      <span style="font-size: 14px; vertical-align: middle; border-left: 2px solid ${statusColor}; padding-left: 10px; margin-left: 10px; color: #1e293b;">
        <strong>${safeTitle}</strong>
      </span>
    </div>
    <div style="padding: 24px">
      <div style="color: #475569; margin-top: 0; font-size: 14px; line-height: 1.6;">
        ${messageSectionHtml}
      </div>

      <div style="padding-bottom: 8px; border-bottom: 2px solid #0f172a; margin-top: 16px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="text-align: left; font-size: 14px; font-weight: bold; color: #1e293b;">
              Order Request # ${safeOrderId}
            </td>
            <td style="text-align: right;">
              <span style="background-color: ${statusColor}18; color: ${statusColor}; font-weight: bold; padding: 4px 12px; border-radius: 9999px; font-size: 12px; border: 1px solid ${statusColor}40;">
                ${safeStatus}
              </span>
            </td>
          </tr>
        </table>
      </div>

      <!-- Items Table -->
      <div style="padding-top: 12px;">
        <p style="font-size: 12px; text-transform: uppercase; font-weight: 700; color: #64748b; letter-spacing: 0.5px; margin-bottom: 6px;">Requested Items (${items.length})</p>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background-color: #f8fafc; font-size: 12px; color: #64748b; text-align: left;">
              <th style="padding: 8px;">Product</th>
              <th style="padding: 8px; text-align: right;">Quantity</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows || '<tr><td colspan="2" style="padding: 10px; color: #94a3b8;">No items listed</td></tr>'}
          </tbody>
        </table>
      </div>

      <!-- Delivery & Contact Information -->
      <div style="margin-top: 20px; padding: 16px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
        <h4 style="margin: 0 0 8px 0; font-size: 13px; color: #0f172a;">Customer & Delivery Details:</h4>
        <p style="margin: 3px 0; font-size: 13px; color: #475569;"><strong>Customer:</strong> ${safeCustomerName}</p>
        <p style="margin: 3px 0; font-size: 13px; color: #475569;"><strong>Phone:</strong> ${safePhone}</p>
        <p style="margin: 3px 0; font-size: 13px; color: #475569;"><strong>Delivery Address:</strong> ${safeAddress}</p>
        ${safeNotes ? `<p style="margin: 6px 0 0 0; font-size: 13px; color: #475569;"><strong>Special Instructions:</strong> <em>${safeNotes}</em></p>` : ""}
      </div>
    </div>
  </div>
  <div style="max-width: 600px; margin: 12px auto; text-align: center;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0;">
      Sent to ${safeCustomerEmail} · Daalbhat Grocery Platform
    </p>
  </div>
</div>`;
}

/**
 * Dispatches an automated email when an Order from Nepal is submitted
 * using the admin-configured `nepal_order_confirmation` template.
 */
export async function sendNepalOrderConfirmationEmail(order) {
  try {
    const customerEmail = order.senderEmail || order.email;
    if (!customerEmail) {
      console.warn("[mailService] Cannot send Nepal order email: No customer email provided.");
      return { success: false, error: "No email" };
    }

    const [senderSettings, template] = await Promise.all([
      getEmailSenderSettings(),
      getTemplate("nepal_order_confirmation"),
    ]);

    const orderId = order.orderId || order.id || `NEP-${Date.now().toString().slice(-6)}`;
    const customerName = order.senderName || order.recipientName || "Valued Customer";
    const phone = order.senderPhone || order.recipientPhone || "";
    const deliveryAddress = order.recipientAddress || order.address || "";
    const items = order.items || [];
    const notes = order.notes || "";

    const variables = {
      orderId,
      customerName,
      phone: phone || "your phone/email",
      deliveryAddress: deliveryAddress || "N/A",
      itemsCount: String(items.length),
      notes: notes || "None",
    };

    const defaultMsg = `Namaste ${customerName}, we have received your custom Nepal order request with ${items.length} item(s). Our team will review the availability and reach out to you shortly on ${phone || "your phone/email"} to confirm details!`;
    const subject = template?.subject
      ? renderTemplate(template.subject, variables)
      : `🇳🇵 Order from Nepal Received - #${orderId}`;
    const renderedBodyHtml = template?.bodyHtml
      ? renderTemplate(template.bodyHtml, variables, { escapeValues: true })
      : `<p>${escapeHtml(defaultMsg)}</p>`;
    const statusMessage = htmlToPlainText(renderedBodyHtml) || defaultMsg;

    const title = subject;
    const status = "PENDING";
    const statusColor = "#458500";

    const bodyHtml = buildNepalReceiptHtml({
      title,
      status,
      bodyHtml: renderedBodyHtml,
      statusMessage,
      statusColor,
      orderId,
      customerName,
      phone,
      deliveryAddress,
      items,
      notes,
      customerEmail,
    });

    return await sendEmailNotification({
      to: customerEmail,
      subject,
      html: bodyHtml,
      fromEmail: senderSettings.senderEmail,
      fromName: senderSettings.senderName,
      orderParams: {
        order_id: orderId,
        email_title: title,
        header_title: title,
        order_title: title,
        heading: title,
        title: title,
        status: status,
        status_message: statusMessage,
        status_color: statusColor,
        customer_name: customerName,
        phone: phone,
        delivery_address: deliveryAddress,
        items_count: items.length,
        notes: notes,
        email: customerEmail,
      },
    });
  } catch (err) {
    console.error("[mailService] Failed to send Nepal order confirmation email:", err);
  }
}

/**
 * Dispatches an automated email when Nepal Order status changes in Admin Panel
 * (`approved` or `not_approved`) using the dedicated admin-configured template.
 */
export async function sendNepalOrderStatusEmail(order, newStatus, customNotes = "") {
  try {
    const customerEmail = order.senderEmail || order.email;
    if (!customerEmail) {
      console.warn("[mailService] Cannot send Nepal status email: No customer email provided.");
      return { success: false, error: "No email" };
    }

    const statusKey = (newStatus || "not_approved").toLowerCase();
    const isApproved = statusKey === "approved";
    const templateType = isApproved ? "nepal_order_approved" : "nepal_order_not_approved";

    const [senderSettings, template] = await Promise.all([
      getEmailSenderSettings(),
      getTemplate(templateType),
    ]);

    const orderId = order.orderId || order.id || `NEP-${Date.now().toString().slice(-6)}`;
    const customerName = order.senderName || order.recipientName || "Valued Customer";
    const phone = order.senderPhone || order.recipientPhone || "";
    const deliveryAddress = order.recipientAddress || order.address || "";
    const items = order.items || [];
    const notes = customNotes || order.notes || "";

    const formattedStatus = isApproved ? "APPROVED" : "NOT APPROVED";
    const statusColor = isApproved ? "#16a34a" : "#ef4444";
    const defaultStatusMessage = isApproved
      ? `great news! Your Order from Nepal #${orderId} has been approved and our team is preparing your items.`
      : `unfortunately your Order from Nepal #${orderId} is not approved at this time. Please contact us if you have any questions.`;

    const variables = {
      orderId,
      customerName,
      status: formattedStatus,
      statusMessage: defaultStatusMessage,
      phone: phone || "N/A",
      deliveryAddress: deliveryAddress || "N/A",
      itemsCount: String(items.length),
      notes: notes || "None",
    };

    const subject = template?.subject
      ? renderTemplate(template.subject, variables)
      : `🇳🇵 Nepal Order ${isApproved ? "Approved" : "Not Approved"} - #${orderId}`;
    const renderedBodyHtml = template?.bodyHtml
      ? renderTemplate(template.bodyHtml, variables, { escapeValues: true })
      : `<p>Namaste ${escapeHtml(customerName)}, ${escapeHtml(defaultStatusMessage)}</p>`;
    const statusMessage =
      htmlToPlainText(renderedBodyHtml) || `Namaste ${customerName}, ${defaultStatusMessage}`;

    const title = subject;

    const bodyHtml = buildNepalReceiptHtml({
      title,
      status: formattedStatus,
      bodyHtml: renderedBodyHtml,
      statusMessage,
      statusColor,
      orderId,
      customerName,
      phone,
      deliveryAddress,
      items,
      notes,
      customerEmail,
    });

    return await sendEmailNotification({
      to: customerEmail,
      subject,
      html: bodyHtml,
      fromEmail: senderSettings.senderEmail,
      fromName: senderSettings.senderName,
      orderParams: {
        order_id: orderId,
        email_title: title,
        header_title: title,
        order_title: title,
        heading: title,
        title: title,
        status: formattedStatus,
        status_message: statusMessage,
        status_color: statusColor,
        customer_name: customerName,
        phone: phone,
        delivery_address: deliveryAddress,
        items_count: items.length,
        notes: notes,
        email: customerEmail,
      },
    });
  } catch (err) {
    console.error("[mailService] Failed to send Nepal order status email:", err);
  }
}
