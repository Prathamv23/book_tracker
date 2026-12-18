function getApiUrl() {
  const appConfig = window.BOOK_TRACKER_CONFIG;

  if (appConfig && typeof appConfig.apiUrl === "string") {
    return appConfig.apiUrl.trim();
  }

  return "";
}

export async function getBooks() {
  const apiUrl = getApiUrl();
  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("The server returned an error.");
  }

  const bookList = await response.json();
  return bookList;
}

export async function createBook(bookData) {
  const apiUrl = getApiUrl();
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(bookData)
  });

  if (!response.ok) {
    throw new Error("Could not add the book. Please try again.");
  }
}

export async function updateBook(bookId, bookData) {
  const apiUrl = getApiUrl();
  const response = await fetch(`${apiUrl}/${encodeURIComponent(bookId)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(bookData)
  });

  if (!response.ok) {
    throw new Error("Could not update the book. Please try again.");
  }
}

export async function deleteBook(bookId) {
  const apiUrl = getApiUrl();
  const response = await fetch(`${apiUrl}/${encodeURIComponent(bookId)}`, {
    method: "DELETE"
  });

  if (!response.ok) {
    throw new Error("Could not delete the book. Please try again.");
  }
}
