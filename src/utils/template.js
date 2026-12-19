/**
 * Shared template interpolation helpers for CMS messages and email templates.
 */

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Escapes HTML special characters in user-supplied values before injecting
 * them into HTML email templates.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] || char);
}

/**
 * Replaces `{{placeholder}}` tokens in a template string with values from `variables`.
 *
 * @param {string} template - Template string containing `{{key}}` tokens.
 * @param {Record<string, unknown>} variables - Map of placeholder keys to values.
 * @param {{ escapeValues?: boolean }} [options]
 * @returns {string}
 */
export function renderTemplate(template, variables = {}, options = {}) {
  if (!template || typeof template !== "string") return "";
  const { escapeValues = false } = options;

  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const raw = variables[key];
    if (raw === null || raw === undefined) return "";
    const str = String(raw);
    return escapeValues ? escapeHtml(str) : str;
  });
}

/**
 * Splits a plain-text template into typed segments so React components can
 * safely emphasize interpolated values (such as `#ORD-123456`) without using
 * `dangerouslySetInnerHTML`.
 *
 * @param {string} template
 * @param {Record<string, unknown>} variables
 * @returns {Array<{ type: "text" | "var", value: string, key?: string }>}
 */
export function renderTemplateSegments(template, variables = {}) {
  if (!template || typeof template !== "string") return [];

  const regex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  const segments = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(template)) !== null) {
    const key = match[1];
    let textBefore = template.slice(lastIndex, match.index);
    const rawVal = variables[key];
    let varValue = rawVal === null || rawVal === undefined ? "" : String(rawVal);

    // Keep leading "#" attached to highlighted orderId tokens (e.g. #ORD-523358)
    if (key === "orderId" && textBefore.endsWith("#") && varValue && !varValue.startsWith("#")) {
      textBefore = textBefore.slice(0, -1);
      varValue = `#${varValue}`;
    }

    if (textBefore) {
      segments.push({ type: "text", value: textBefore });
    }
    if (varValue) {
      segments.push({ type: "var", key, value: varValue });
    }

    lastIndex = match.index + match[0].length;
  }

  const trailing = template.slice(lastIndex);
  if (trailing) {
    segments.push({ type: "text", value: trailing });
  }

  return segments;
}

/**
 * Converts HTML template content to clean plain text for EmailJS plain-text
 * message fields and console diagnostics.
 */
export function htmlToPlainText(html) {
  if (!html || typeof html !== "string") return "";

  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
