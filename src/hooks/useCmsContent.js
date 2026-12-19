import { useEffect, useState } from "react";
import {
  getContent,
  getMemoryCachedContent,
  DEFAULT_CONTENT,
} from "../services/contentService";

/**
 * Loads a CMS content section from Firestore without flashing hardcoded default
 * copy on first render.
 *
 * - If the section was already fetched during this session (`memoryCache`),
 *   returns it synchronously on frame 1 (`loading: false`).
 * - Otherwise returns `{ content: null, loading: true }` until Firestore resolves,
 *   then merges the live document over `DEFAULT_CONTENT[key]`.
 * - Subscribes to `daalbhat:content-updated` for instant Admin CMS sync.
 */
export function useCmsContent(key) {
  const [content, setContent] = useState(() => {
    const cached = getMemoryCachedContent(key);
    return cached ? { ...(DEFAULT_CONTENT[key] || {}), ...cached } : null;
  });

  useEffect(() => {
    let cancelled = false;

    getContent(key)
      .then((res) => {
        if (!cancelled) {
          setContent({
            ...(DEFAULT_CONTENT[key] || {}),
            ...(res || {}),
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setContent(DEFAULT_CONTENT[key] || {});
        }
      });

    const handleContentUpdate = (e) => {
      if (e.detail?.key === key && e.detail.data) {
        setContent({
          ...(DEFAULT_CONTENT[key] || {}),
          ...e.detail.data,
        });
      }
    };

    window.addEventListener("daalbhat:content-updated", handleContentUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener("daalbhat:content-updated", handleContentUpdate);
    };
  }, [key]);

  return { content, loading: content === null };
}
