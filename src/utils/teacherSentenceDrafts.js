export function createSentenceItemId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `sentence-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function createSavedSentenceSignature(items, published) {
  return JSON.stringify({
    published: Boolean(published),
    items: (Array.isArray(items) ? items : []).map((item) => [
      String(item?.text ?? ""),
      Array.isArray(item?.tokens) ? item.tokens.map(String) : [],
    ]),
  });
}

export function reindexSentenceItems(items) {
  return (Array.isArray(items) ? items : []).map((item, index) => ({
    ...item,
    order: index + 1,
  }));
}
