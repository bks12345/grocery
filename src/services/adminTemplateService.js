import { collection, doc, getDocs, setDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";

export const DEFAULT_TEMPLATES = [
  {
    id: "order_confirmation",
    type: "order_confirmation",
    subject: "Order Confirmed #{{orderId}}!",
    bodyHtml:
      "<p>Hi {{customerName}}, thank you for shopping with Daalbhat! We've received your order <strong>#{{orderId}}</strong> ({{itemCount}} item(s), total <strong>{{total}}</strong> via {{paymentMethod}}) and are preparing your fresh groceries.</p>",
  },
  {
    id: "order_status",
    type: "order_status",
    subject: "Order {{status}} - #{{orderId}}",
    bodyHtml:
      "<p>Hello {{customerName}}, {{statusMessage}}</p>",
  },
  {
    id: "order_cancelled",
    type: "order_cancelled",
    subject: "Order Cancelled - #{{orderId}}",
    bodyHtml:
      "<p>Hello {{customerName}}, your order <strong>#{{orderId}}</strong> ({{total}}) has been <strong>cancelled</strong>. {{cancelReasonText}} If you have any questions or cancelled by mistake, please reach out to our support team.</p>",
  },
  {
    id: "admin_new_order",
    type: "admin_new_order",
    subject: "New Store Order - #{{orderId}} ({{total}})",
    bodyHtml:
      "<p>A new order <strong>#{{orderId}}</strong> for <strong>{{total}}</strong> ({{itemCount}} item(s)) has been placed by <strong>{{customerName}}</strong> ({{customerEmail}}) via {{deliveryMethod}} / {{paymentMethod}}.</p>",
  },
  {
    id: "nepal_order_confirmation",
    type: "nepal_order_confirmation",
    subject: "🇳🇵 Order from Nepal Received - #{{orderId}}",
    bodyHtml:
      "<p>Namaste {{customerName}}, we have received your custom Nepal order request <strong>#{{orderId}}</strong> with {{itemsCount}} item(s). Our team will review your request and notify you once it is Approved or Not Approved.</p>",
  },
  {
    id: "nepal_order_approved",
    type: "nepal_order_approved",
    subject: "🇳🇵 Nepal Order Approved - #{{orderId}}",
    bodyHtml:
      "<p>Namaste {{customerName}}, great news! Your Order from Nepal <strong>#{{orderId}}</strong> ({{itemsCount}} item(s)) has been <strong>Approved</strong>. Our team is now preparing your items for delivery to {{deliveryAddress}}.</p>",
  },
  {
    id: "nepal_order_not_approved",
    type: "nepal_order_not_approved",
    subject: "🇳🇵 Nepal Order Not Approved - #{{orderId}}",
    bodyHtml:
      "<p>Namaste {{customerName}}, unfortunately your Order from Nepal <strong>#{{orderId}}</strong> is <strong>Not Approved</strong> at this time. Please reach out to our team if you have any questions or would like to update your request.</p>",
  },
  {
    id: "otp",
    type: "otp",
    subject: "Daalbhat: Your Password Reset Link / OTP",
    bodyHtml:
      "<p>Hello, please use this link or code to reset your password: <strong>{{otp}}</strong></p>",
  },
];

const defaultSenderSettings = {
  senderEmail: "orders@daalbhat.com",
  senderName: "Daalbhat Store",
  replyTo: "support@daalbhat.com",
  emailjsServiceId: "",
  emailjsTemplateId: "",
  emailjsPublicKey: "",
};

const TEMPLATES_KEY = "daalbhat_mock_email_templates";
const SENDER_KEY = "daalbhat_email_sender_settings";

const RETIRED_TEMPLATE_TYPES = new Set(["nepal_order_status"]);

function mergeWithDefaults(overridesMap) {
  const merged = DEFAULT_TEMPLATES.map((def) => {
    const override = overridesMap.get(def.type);
    return override
      ? {
          ...def,
          ...override,
          id: def.id,
          type: def.type,
        }
      : { ...def };
  });

  // Preserve any extra custom templates stored in Firestore that aren't in DEFAULT_TEMPLATES or retired
  for (const [type, tpl] of overridesMap.entries()) {
    if (!RETIRED_TEMPLATE_TYPES.has(type) && !DEFAULT_TEMPLATES.some((d) => d.type === type)) {
      merged.push({ id: type, type, ...tpl });
    }
  }

  return merged;
}

function getStoredTemplates() {
  try {
    const data = localStorage.getItem(TEMPLATES_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        const map = new Map(parsed.map((t) => [t.type || t.id, t]));
        return mergeWithDefaults(map);
      }
    }
  } catch {}
  return DEFAULT_TEMPLATES.map((t) => ({ ...t }));
}

function saveStoredTemplates(templates) {
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  } catch {}
}

function upsertStoredTemplate(type, data) {
  const templates = getStoredTemplates();
  const index = templates.findIndex((t) => t.type === type);
  const updated =
    index !== -1
      ? { ...templates[index], ...data, id: type, type }
      : { id: type, type, ...data };

  if (index !== -1) {
    templates[index] = updated;
  } else {
    templates.push(updated);
  }
  saveStoredTemplates(templates);
  return updated;
}

export async function getAllTemplates() {
  try {
    const snap = await getDocs(collection(db, "emailTemplates"));
    if (!snap.empty) {
      const remoteMap = new Map();
      snap.docs.forEach((d) => {
        remoteMap.set(d.id, { ...d.data(), id: d.id, type: d.id });
      });
      const merged = mergeWithDefaults(remoteMap);
      saveStoredTemplates(merged);
      return merged;
    }
  } catch (err) {
    console.warn("[adminTemplateService] Firestore getTemplates failed, using fallback:", err.message);
  }
  return getStoredTemplates();
}

export async function getTemplate(type) {
  const defaultTpl = DEFAULT_TEMPLATES.find((t) => t.type === type) || null;

  try {
    const docSnap = await getDoc(doc(db, "emailTemplates", type));
    if (docSnap.exists()) {
      const merged = {
        ...(defaultTpl || {}),
        ...docSnap.data(),
        id: docSnap.id,
        type: docSnap.id,
      };
      upsertStoredTemplate(type, merged);
      return merged;
    }
  } catch (err) {
    console.warn("[adminTemplateService] Firestore getTemplate failed, using fallback:", err.message);
  }

  const stored = getStoredTemplates();
  return stored.find((t) => t.type === type) || defaultTpl;
}

export async function updateTemplate(type, data) {
  const payload = {
    subject: data.subject,
    bodyHtml: data.bodyHtml,
    updatedAt: new Date().toISOString(),
  };

  let saved = null;
  try {
    const docRef = doc(db, "emailTemplates", type);
    await setDoc(docRef, payload, { merge: true });
    const updated = await getDoc(docRef);
    const defaultTpl = DEFAULT_TEMPLATES.find((t) => t.type === type) || {};
    saved = { ...defaultTpl, ...updated.data(), id: updated.id, type: updated.id };
  } catch (err) {
    console.warn("[adminTemplateService] Firestore updateTemplate failed, using fallback:", err.message);
  }

  const localUpdated = upsertStoredTemplate(type, saved || payload);
  return saved || localUpdated;
}

export async function resetTemplate(type) {
  const defaultTpl = DEFAULT_TEMPLATES.find((t) => t.type === type);
  if (!defaultTpl) return null;
  return await updateTemplate(type, {
    subject: defaultTpl.subject,
    bodyHtml: defaultTpl.bodyHtml,
  });
}

export async function getEmailSenderSettings() {
  try {
    const docSnap = await getDoc(doc(db, "settings", "emailConfig"));
    if (docSnap.exists()) {
      return { ...defaultSenderSettings, ...docSnap.data() };
    }
  } catch (err) {
    console.warn("[adminTemplateService] Firestore getEmailSenderSettings failed, using fallback:", err.message);
  }

  try {
    const saved = localStorage.getItem(SENDER_KEY);
    return saved ? { ...defaultSenderSettings, ...JSON.parse(saved) } : defaultSenderSettings;
  } catch {
    return defaultSenderSettings;
  }
}

export async function updateEmailSenderSettings(settings) {
  try {
    const docRef = doc(db, "settings", "emailConfig");
    await setDoc(docRef, { ...settings, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.warn("[adminTemplateService] Firestore updateEmailSenderSettings failed, using fallback:", err.message);
  }

  try {
    localStorage.setItem(SENDER_KEY, JSON.stringify(settings));
  } catch {}

  return settings;
}
