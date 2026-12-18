const allowedSortOrders = ["default", "rating-desc", "rating-asc", "title-asc", "title-desc"];
const sortPreferenceKey = "book-tracker-sort-order";

export function getSavedSortOrder() {
  try {
    const savedSortOrder = localStorage.getItem(sortPreferenceKey);

    if (allowedSortOrders.includes(savedSortOrder)) {
      return savedSortOrder;
    }
  } catch (error) {
    // If browser storage is unavailable, use the default order.
  }

  return "default";
}

export function saveSortOrder(sortOrder) {
  if (!allowedSortOrders.includes(sortOrder)) {
    return;
  }

  try {
    localStorage.setItem(sortPreferenceKey, sortOrder);
  } catch (error) {
    // Sorting still works for this page even when browser storage is unavailable.
  }
}
