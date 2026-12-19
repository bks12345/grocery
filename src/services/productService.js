import {
  collection,
  doc,
  getDoc,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";

// Deduplicates concurrent Firestore product reads (e.g. 6 landing page sections mounting at once)
// so all homepage sections resolve together smoothly instead of popping in one by one.
const PRODUCTS_CACHE_TTL_MS = 30_000;
let productsCache = null;
let productsCacheTimestamp = 0;
let productsInFlight = null;

export function invalidateProductCache() {
  productsCache = null;
  productsCacheTimestamp = 0;
  productsInFlight = null;
}

async function fetchAllProductsShared() {
  const now = Date.now();
  if (productsCache && now - productsCacheTimestamp < PRODUCTS_CACHE_TTL_MS) {
    return productsCache;
  }
  if (productsInFlight) {
    return productsInFlight;
  }

  productsInFlight = getDocs(collection(db, "products"))
    .then((snap) => {
      const items = snap.docs.map((d) => ({
        ...d.data(),
        id: d.id,
        firestoreId: d.id,
      }));
      productsCache = items;
      productsCacheTimestamp = Date.now();
      return items;
    })
    .finally(() => {
      productsInFlight = null;
    });

  return productsInFlight;
}

// Common grocery synonyms (Nepali / South Asian / Australian grocery terms)
// so searching "daal", "lentils", "chawal", "aata", "oils", "spices", etc. surfaces relevant products.
const SEARCH_SYNONYMS = [
  ["dal", "daal", "dhal", "lentil", "lentils", "pulses", "masoor", "moong", "maas", "toor", "chana"],
  ["rice", "chawal", "chamal", "basmati", "sona", "chiura", "beaten"],
  ["oil", "oils", "tel", "mustard", "sunflower", "vegetable", "olive", "cooking"],
  ["flour", "atta", "aata", "maida", "besan", "wheat", "millet", "maize", "grain", "grains"],
  ["ghee", "ghiu", "butter"],
  ["spice", "spices", "masala", "turmeric", "besar", "cumin", "jeera", "coriander", "dhaniya", "chili", "chilli", "pepper"],
  ["salt", "nun", "noon"],
  ["sugar", "chini"],
  ["tea", "chiya", "chai"],
  ["milk", "dudh", "curd", "yogurt", "yoghurt", "dahi", "paneer", "cheese", "dairy"],
  ["noodle", "noodles", "chowmein", "wai", "pasta"],
  ["biscuit", "biscuits", "cookie", "cookies", "snack", "snacks"],
  ["goat", "mutton", "meat", "khasi"],
  ["bean", "beans", "rajma", "kidney", "chickpea", "chickpeas", "soybean", "soybeans"],
  ["cleaner", "soap", "shampoo", "toothpaste", "wash", "tissue", "household", "cleaning"],
];

function stemWord(word) {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 4 && word.endsWith("es")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function getSynonymsForToken(token) {
  const stemmed = stemWord(token);
  const related = new Set([token, stemmed]);
  for (const group of SEARCH_SYNONYMS) {
    if (group.includes(token) || group.includes(stemmed)) {
      group.forEach((w) => related.add(w));
    }
  }
  return Array.from(related);
}

/**
 * Computes a relevance score (> 0 means match) for a product against a search query.
 * Ranks exact/prefix/title matches highest, followed by subcategory/category/brand,
 * multi-token coverage, and grocery synonym matches.
 */
export function scoreProductRelevance(product, rawQuery) {
  const query = String(rawQuery || "").trim().toLowerCase();
  if (!query) return 1;

  const name = (product.name || "").toLowerCase();
  const brand = (product.brand || "").toLowerCase();
  const subcategory = (product.subcategory || "").toLowerCase();
  const category = (
    typeof product.category === "object" && product.category !== null
      ? `${product.category.name || ""} ${product.category.slug || ""} ${product.category.id || ""}`
      : `${product.category || ""} ${product.categoryId || ""}`
  )
    .replace(/[-_]/g, " ")
    .toLowerCase();
  const weight = (product.weight || "").toLowerCase();
  const description = (product.description || "").toLowerCase();

  let score = 0;

  // Phrase-level signals (highest weight)
  if (name === query) score += 140;
  else if (name.startsWith(query)) score += 100;
  else if (name.includes(query)) score += 75;

  if (subcategory && (subcategory === query || subcategory.includes(query))) score += 60;
  if (category && category.includes(query)) score += 40;
  if (brand && brand.includes(query)) score += 45;
  if (weight && weight.includes(query)) score += 20;
  if (description && description.includes(query)) score += 15;

  // Token-level & synonym matching (handles multi-word queries like "basmati 5kg" or "daal")
  const tokens = query
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ""))
    .filter((t) => t.length >= 2);

  if (tokens.length > 0) {
    let matchedTokens = 0;

    for (const token of tokens) {
      const stemmed = stemWord(token);
      let tokenScore = 0;

      if (name.includes(token) || name.includes(stemmed)) {
        tokenScore = Math.max(tokenScore, name.split(/\s+/).some((w) => w.startsWith(token) || w.startsWith(stemmed)) ? 34 : 26);
      }
      if (subcategory.includes(token) || subcategory.includes(stemmed)) {
        tokenScore = Math.max(tokenScore, 24);
      }
      if (category.includes(token) || category.includes(stemmed)) {
        tokenScore = Math.max(tokenScore, 18);
      }
      if (brand.includes(token) || brand.includes(stemmed)) {
        tokenScore = Math.max(tokenScore, 18);
      }
      if (weight.includes(token)) {
        tokenScore = Math.max(tokenScore, 14);
      }
      if (description.includes(token) || description.includes(stemmed)) {
        tokenScore = Math.max(tokenScore, 10);
      }

      // Check synonyms only if direct token didn't already score strongly
      if (tokenScore === 0) {
        const synonyms = getSynonymsForToken(token);
        for (const syn of synonyms) {
          if (syn === token || syn === stemmed) continue;
          if (name.includes(syn) || subcategory.includes(syn)) {
            tokenScore = Math.max(tokenScore, 18);
            break;
          }
          if (category.includes(syn) || description.includes(syn)) {
            tokenScore = Math.max(tokenScore, 10);
          }
        }
      }

      if (tokenScore > 0) {
        matchedTokens += 1;
        score += tokenScore;
      }
    }

    // Bonus when all search words match the product
    if (matchedTokens === tokens.length) {
      score += 40;
    } else if (tokens.length > 1 && matchedTokens === 0) {
      return 0;
    }
  }

  if (score > 0 && product.inStock !== false) {
    score += 4;
  }

  return score;
}

export async function queryProducts(params = {}) {
  try {
    let items = [...(await fetchAllProductsShared())];

    if (params.category && params.category !== "all") {
      items = items.filter(
        (p) =>
          p.category === params.category ||
          p.categoryId === params.category ||
          (p.category && (p.category.slug === params.category || p.category.id === params.category))
      );
    }
    if (params.subcategory && params.subcategory !== "all") {
      const subRaw = String(params.subcategory).trim().toLowerCase();
      const subTerms = subRaw
        .split(/[()/,&]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2);

      items = items.filter((p) => {
        const prodSub = (p.subcategory || "").trim().toLowerCase();
        if (prodSub) {
          return prodSub === subRaw || prodSub.includes(subRaw) || subRaw.includes(prodSub);
        }
        const haystack = `${p.name || ""} ${p.description || ""} ${p.brand || ""}`.toLowerCase();
        return subTerms.some((term) => haystack.includes(term));
      });
    }

    // Relevance-scored search
    const searchQuery = String(params.search || "").trim();
    const relevanceMap = new Map();
    if (searchQuery) {
      const scored = [];
      for (const p of items) {
        const s = scoreProductRelevance(p, searchQuery);
        if (s > 0) {
          relevanceMap.set(p.id, s);
          scored.push(p);
        }
      }
      items = scored;
    }

    if (params.featuredOnly) items = items.filter((p) => p.isFeatured || p.featured);
    if (params.bestSellerOnly) items = items.filter((p) => p.isBestSeller || p.bestSeller);
    if (params.bulkOnly) items = items.filter((p) => p.isBulk);
    if (params.comboOnly) items = items.filter((p) => p.isCombo);
    if (params.newOnly) items = items.filter((p) => p.isNew);
    if (params.inStockOnly) items = items.filter((p) => p.inStock !== false);
    if (params.festivalSaleOnly) items = items.filter((p) => p.isFestivalSale || p.onFestivalSale);
    if (params.discountOnly) {
      items = items.filter(
        (p) =>
          (p.discountPercent && Number(p.discountPercent) > 0) ||
          p.isHalfPrice ||
          (p.oldPrice && Number(p.oldPrice) > Number(p.price))
      );
    }

    if (params.brand && params.brand !== "all") {
      items = items.filter((p) => p.brand === params.brand);
    }
    if (Array.isArray(params.brands) && params.brands.length > 0) {
      items = items.filter((p) => params.brands.includes(p.brand));
    }
    if (params.minPrice !== undefined && params.minPrice !== "" && Number(params.minPrice) > 0) {
      items = items.filter((p) => Number(p.price) >= Number(params.minPrice));
    }
    if (
      params.maxPrice !== undefined &&
      params.maxPrice !== "" &&
      params.maxPrice !== Infinity &&
      Number.isFinite(Number(params.maxPrice))
    ) {
      items = items.filter((p) => Number(p.price) <= Number(params.maxPrice));
    }

    // Sorting
    const sort = params.sort || "relevance";
    if (sort === "price-low-high") {
      items.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sort === "price-high-low") {
      items.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sort === "latest") {
      items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (sort === "best-selling" || sort === "popularity") {
      items.sort(
        (a, b) =>
          (b.isBestSeller || b.bestSeller ? 1 : 0) - (a.isBestSeller || a.bestSeller ? 1 : 0) ||
          (b.isFeatured || b.featured ? 1 : 0) - (a.isFeatured || a.featured ? 1 : 0)
      );
    } else if (searchQuery) {
      items.sort((a, b) => (relevanceMap.get(b.id) || 0) - (relevanceMap.get(a.id) || 0));
    }

    const total = items.length;
    if (params.pageSize && Number(params.pageSize) > 0) {
      const size = Number(params.pageSize);
      const totalPages = Math.max(1, Math.ceil(total / size));
      const page = Math.min(totalPages, Math.max(1, Number(params.page) || 1));
      const start = (page - 1) * size;
      return {
        items: items.slice(start, start + size),
        total,
        totalPages,
        page,
      };
    }

    return { items, total, totalPages: 1 };
  } catch (err) {
    console.warn("[productService] Firestore query failed:", err.message);
    return { items: [], total: 0, totalPages: 1 };
  }
}

export async function getProduct(id) {
  if (!id) return null;
  try {
    const docSnap = await getDoc(doc(db, "products", String(id)));
    if (docSnap.exists()) {
      return { ...docSnap.data(), id: docSnap.id, firestoreId: docSnap.id };
    }
    return null;
  } catch (err) {
    console.warn("[productService] Get product from Firestore failed:", err.message);
    return null;
  }
}

export const getProductById = getProduct;

export async function getFeaturedProducts(limitCount = 8) {
  const { items } = await queryProducts({ featuredOnly: true });
  return items.slice(0, limitCount);
}

export async function getBestSellers(limitCount = 8) {
  const { items } = await queryProducts({ bestSellerOnly: true });
  return items.slice(0, limitCount);
}

export async function getFestivalSaleProducts(limitCount = 8) {
  const { items } = await queryProducts({ festivalSaleOnly: true });
  return items.slice(0, limitCount);
}

export async function getBulkProducts(limitCount = 8) {
  const { items } = await queryProducts({ bulkOnly: true });
  return items.slice(0, limitCount);
}

export async function getComboProducts(limitCount = 8) {
  const { items } = await queryProducts({ comboOnly: true });
  return items.slice(0, limitCount);
}

export const getComboDeals = getComboProducts;

export async function getComboItemDetails(product) {
  if (!product?.comboItems?.length) return [];
  const { items } = await queryProducts();
  return product.comboItems
    .map((itemIdentifier) =>
      items.find(
        (p) =>
          String(p.id) === String(itemIdentifier) ||
          p.name?.toLowerCase() === String(itemIdentifier).toLowerCase()
      )
    )
    .filter(Boolean);
}

export async function getRelatedProducts(productId, categoryId, limitCount = 4) {
  const { items } = await queryProducts({ category: categoryId });
  return items.filter((p) => p.id !== productId).slice(0, limitCount);
}

export async function getBrands() {
  const { items } = await queryProducts();
  const brands = new Set(items.map((p) => p.brand).filter(Boolean));
  return Array.from(brands).sort();
}

export async function getMaxPrice() {
  const { items } = await queryProducts();
  if (!items.length) return 100;
  return Math.ceil(Math.max(...items.map((p) => p.price || 0)));
}
