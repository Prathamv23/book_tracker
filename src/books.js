const allowedStatuses = ["to-read", "reading", "finished"];

export function validateBookCollection(bookList) {
  if (!Array.isArray(bookList)) {
    throw new Error("The server returned invalid book data.");
  }

  for (let index = 0; index < bookList.length; index += 1) {
    const book = bookList[index];

    if (!book || typeof book !== "object" || Array.isArray(book)) {
      throw new Error("The server returned invalid book data.");
    }

    const hasValidStringId = typeof book.id === "string" && book.id.trim() !== "";
    const hasValidNumberId = typeof book.id === "number" && Number.isFinite(book.id);

    if (!hasValidStringId && !hasValidNumberId) {
      throw new Error("The server returned invalid book data.");
    }

    if (typeof book.title !== "string" || book.title.trim() === "") {
      throw new Error("The server returned invalid book data.");
    }

    if (typeof book.author !== "string" || book.author.trim() === "") {
      throw new Error("The server returned invalid book data.");
    }

    if (!allowedStatuses.includes(book.status)) {
      throw new Error("The server returned invalid book data.");
    }

    if (!Number.isInteger(book.rating) || book.rating < 1 || book.rating > 5) {
      throw new Error("The server returned invalid book data.");
    }
  }

  return bookList;
}

export function getBookProgress(book) {
  if (book.status === "to-read") {
    return 0;
  }

  if (book.status === "finished") {
    return 100;
  }

  if (Number.isInteger(book.progress) && book.progress >= 0 && book.progress <= 100) {
    return book.progress;
  }

  return 0;
}

function shouldComeBefore(firstBook, secondBook, sortOrder) {
  if (sortOrder === "rating-desc") {
    return firstBook.rating > secondBook.rating;
  }

  if (sortOrder === "rating-asc") {
    return firstBook.rating < secondBook.rating;
  }

  const firstTitle = firstBook.title.toLowerCase();
  const secondTitle = secondBook.title.toLowerCase();

  if (sortOrder === "title-asc") {
    return firstTitle < secondTitle;
  }

  if (sortOrder === "title-desc") {
    return firstTitle > secondTitle;
  }

  return false;
}

export function getVisibleBooks(bookList, searchText, selectedStatus, sortOrder) {
  const visibleBooks = [];
  const normalizedSearchText = searchText.trim().toLowerCase();

  for (let index = 0; index < bookList.length; index += 1) {
    const book = bookList[index];
    const titleMatches = book.title.toLowerCase().includes(normalizedSearchText);
    const authorMatches = book.author.toLowerCase().includes(normalizedSearchText);
    const searchMatches = normalizedSearchText === "" || titleMatches || authorMatches;
    const statusMatches = selectedStatus === "all" || book.status === selectedStatus;

    if (searchMatches && statusMatches) {
      visibleBooks.push(book);
    }
  }

  // Insertion sort keeps books with equal values in their original order.
  for (let index = 1; index < visibleBooks.length; index += 1) {
    const currentBook = visibleBooks[index];
    let previousIndex = index - 1;

    while (
      previousIndex >= 0 &&
      shouldComeBefore(currentBook, visibleBooks[previousIndex], sortOrder)
    ) {
      visibleBooks[previousIndex + 1] = visibleBooks[previousIndex];
      previousIndex -= 1;
    }

    visibleBooks[previousIndex + 1] = currentBook;
  }

  return visibleBooks;
}

export function calculateStatistics(bookList) {
  let toReadCount = 0;
  let readingCount = 0;
  let finishedCount = 0;
  let finishedRatingTotal = 0;
  let finishedRatingCount = 0;

  for (let index = 0; index < bookList.length; index += 1) {
    const book = bookList[index];

    if (book.status === "to-read") {
      toReadCount += 1;
    } else if (book.status === "reading") {
      readingCount += 1;
    } else if (book.status === "finished") {
      finishedCount += 1;

      if (Number.isInteger(book.rating) && book.rating >= 1 && book.rating <= 5) {
        finishedRatingTotal += book.rating;
        finishedRatingCount += 1;
      }
    }
  }

  let averageRating = "—";

  if (finishedRatingCount > 0) {
    averageRating = (finishedRatingTotal / finishedRatingCount).toFixed(1);
  }

  return {
    totalBooks: bookList.length,
    toReadCount: toReadCount,
    readingCount: readingCount,
    finishedCount: finishedCount,
    averageRating: averageRating
  };
}
