const appConfig = window.BOOK_TRACKER_CONFIG;
let API_URL = "";

if (appConfig && typeof appConfig.apiUrl === "string") {
  API_URL = appConfig.apiUrl.trim();
}

const addBookButton = document.querySelector("#add-book-button");
const themeToggleButton = document.querySelector("#theme-toggle");
const bookForm = document.querySelector("#book-form");
const bookDialog = document.querySelector("#book-dialog");
const bookDialogTitle = document.querySelector("#book-dialog-title");
const bookDialogDescription = document.querySelector("#book-dialog-description");
const bookTitleInput = document.querySelector("#book-title");
const bookAuthorInput = document.querySelector("#book-author");
const bookStatusInput = document.querySelector("#book-status");
const bookRatingInput = document.querySelector("#book-rating");
const bookDescriptionInput = document.querySelector("#book-description");
const publicationYearInput = document.querySelector("#book-publication-year");
const progressInput = document.querySelector("#book-progress");
const progressHelp = document.querySelector("#progress-help");
const bookSearchInput = document.querySelector("#book-search");
const statusFilterSelect = document.querySelector("#status-filter");
const sortOrderSelect = document.querySelector("#sort-order");
const clearFiltersButton = document.querySelector("#clear-filters");

const bookshelf = document.querySelector("#bookshelf");
const bookCardTemplate = document.querySelector("#book-card-template");
const loadingState = document.querySelector("#loading-state");
const apiErrorState = document.querySelector("#api-error-state");
const emptyState = document.querySelector("#empty-state");
const noMatchesState = document.querySelector("#no-matches-state");
const toastRegion = document.querySelector("#toast-region");

const deleteDialog = document.querySelector("#delete-dialog");
const deleteDialogDescription = document.querySelector("#delete-dialog-description");
const confirmDeleteButton = document.querySelector('[data-action="confirm-delete"]');

const totalBooksOutput = document.querySelector("#stat-total");
const toReadOutput = document.querySelector("#stat-to-read");
const readingOutput = document.querySelector("#stat-reading");
const finishedOutput = document.querySelector("#stat-finished");
const averageRatingOutput = document.querySelector("#stat-average-rating");

const allowedStatuses = ["to-read", "reading", "finished"];
const allowedSortOrders = ["default", "rating-desc", "rating-asc", "title-asc", "title-desc"];
const sortPreferenceKey = "book-tracker-sort-order";

let bookList = [];
let editingBookId = null;
let bookPendingDeletion = null;
let isLoadingBooks = false;
let hasBooksLoadError = false;
let isBackfillingCovers = false;

function showToast(message) {
  toastRegion.textContent = message;
}

function toggleTheme() {
  const darkModeIsActive = document.documentElement.classList.toggle("dark");

  if (darkModeIsActive) {
    themeToggleButton.textContent = "Light mode";
    themeToggleButton.setAttribute("aria-label", "Switch to light mode");
    themeToggleButton.setAttribute("aria-pressed", "true");
  } else {
    themeToggleButton.textContent = "Dark mode";
    themeToggleButton.setAttribute("aria-label", "Switch to dark mode");
    themeToggleButton.setAttribute("aria-pressed", "false");
  }
}

function getStatusLabel(status) {
  if (status === "to-read") {
    return "To Read";
  }

  if (status === "reading") {
    return "Reading";
  }

  if (status === "finished") {
    return "Finished";
  }

  return "Status unavailable";
}

function getBookProgress(book) {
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

function getSafeCoverUrl(coverUrl) {
  if (typeof coverUrl !== "string" || coverUrl.trim() === "") {
    return "";
  }

  try {
    const parsedUrl = new URL(coverUrl);

    if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "covers.openlibrary.org") {
      return "";
    }

    return parsedUrl.href;
  } catch (error) {
    return "";
  }
}

function updateProgressHelp() {
  if (bookStatusInput.value === "to-read") {
    progressInput.value = "0";
    progressInput.disabled = true;
    progressHelp.textContent = "To Read books always start at 0% progress.";
  } else if (bookStatusInput.value === "finished") {
    progressInput.value = "100";
    progressInput.disabled = true;
    progressHelp.textContent = "Finished books always have 100% progress.";
  } else {
    progressInput.disabled = false;
    progressHelp.textContent = "Enter a whole number from 0 to 100 for a book you are reading.";
  }
}

function createBookCard(book) {
  const cardFragment = bookCardTemplate.content.cloneNode(true);
  const card = cardFragment.querySelector("article");
  const bookTitle = book.title || "Untitled book";
  const editButton = card.querySelector('[data-action="edit-book"]');
  const deleteButton = card.querySelector('[data-action="delete-book"]');

  card.dataset.bookId = String(book.id);
  card.querySelector("[data-book-title]").textContent = bookTitle;
  card.querySelector("[data-book-author]").textContent = book.author || "Author not provided";
  card.querySelector("[data-book-status]").textContent = getStatusLabel(book.status);

  const coverImage = card.querySelector("[data-book-cover-image]");
  const coverPlaceholder = card.querySelector("[data-book-cover-placeholder]");
  const safeCoverUrl = getSafeCoverUrl(book.coverUrl);

  coverImage.addEventListener("error", function () {
    coverImage.hidden = true;
    coverPlaceholder.hidden = false;
  });

  if (safeCoverUrl !== "") {
    coverImage.src = safeCoverUrl;
    coverImage.hidden = false;
    coverPlaceholder.hidden = true;
  }

  const ratingOutput = card.querySelector("[data-book-rating]");
  if (Number.isInteger(book.rating) && book.rating >= 1 && book.rating <= 5) {
    ratingOutput.textContent = String(book.rating);
  } else {
    ratingOutput.textContent = "—";
  }

  const yearElement = card.querySelector("[data-book-year]");
  const publicationYear = Number(book.publicationYear);
  if (Number.isInteger(publicationYear) && publicationYear > 0) {
    yearElement.textContent = String(publicationYear);
    yearElement.dateTime = String(publicationYear);
  } else {
    yearElement.parentElement.textContent = "Publication year not provided";
  }

  if (book.description) {
    card.querySelector("[data-book-description]").textContent = book.description;
  } else {
    card.querySelector("[data-book-description]").textContent = "No description provided.";
  }

  const progress = getBookProgress(book);
  const progressBar = card.querySelector("[data-book-progress]");
  progressBar.value = progress;
  progressBar.setAttribute("aria-label", `Reading progress: ${progress}%`);
  card.querySelector("[data-book-progress-value]").textContent = String(progress);

  editButton.dataset.bookId = String(book.id);
  editButton.setAttribute("aria-label", `Edit ${bookTitle}`);
  deleteButton.dataset.bookId = String(book.id);
  deleteButton.setAttribute("aria-label", `Delete ${bookTitle}`);

  return cardFragment;
}

function updateStatistics() {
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

  totalBooksOutput.textContent = String(bookList.length);
  toReadOutput.textContent = String(toReadCount);
  readingOutput.textContent = String(readingCount);
  finishedOutput.textContent = String(finishedCount);

  if (finishedRatingCount === 0) {
    averageRatingOutput.textContent = "—";
  } else {
    const averageRating = finishedRatingTotal / finishedRatingCount;
    averageRatingOutput.textContent = averageRating.toFixed(1);
  }
}

function getSavedSortOrder() {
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

function saveSortOrder(sortOrder) {
  if (!allowedSortOrders.includes(sortOrder)) {
    return;
  }

  try {
    localStorage.setItem(sortPreferenceKey, sortOrder);
  } catch (error) {
    // Sorting still works for this page even when browser storage is unavailable.
  }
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

function getVisibleBooks() {
  const visibleBooks = [];
  const searchText = bookSearchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilterSelect.value;

  for (let index = 0; index < bookList.length; index += 1) {
    const book = bookList[index];
    const titleMatches = book.title.toLowerCase().includes(searchText);
    const authorMatches = book.author.toLowerCase().includes(searchText);
    const searchMatches = searchText === "" || titleMatches || authorMatches;
    const statusMatches = selectedStatus === "all" || book.status === selectedStatus;

    if (searchMatches && statusMatches) {
      visibleBooks.push(book);
    }
  }

  const sortOrder = sortOrderSelect.value;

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

function renderBooks() {
  if (isLoadingBooks || hasBooksLoadError) {
    return;
  }

  noMatchesState.hidden = true;
  bookshelf.replaceChildren();
  bookshelf.setAttribute("aria-busy", "false");

  loadingState.hidden = true;
  apiErrorState.hidden = true;

  if (bookList.length === 0) {
    emptyState.hidden = false;
    bookshelf.hidden = true;
  } else {
    emptyState.hidden = true;
    const visibleBooks = getVisibleBooks();

    if (visibleBooks.length === 0) {
      noMatchesState.hidden = false;
      bookshelf.hidden = true;
    } else {
      bookshelf.hidden = false;

      for (let index = 0; index < visibleBooks.length; index += 1) {
        const card = createBookCard(visibleBooks[index]);
        bookshelf.append(card);
      }
    }
  }

  updateStatistics();
}

function clearSearchAndStatusFilters() {
  bookSearchInput.value = "";
  statusFilterSelect.value = "all";
  renderBooks();
}

function showApiError(message) {
  isLoadingBooks = false;
  hasBooksLoadError = true;

  loadingState.hidden = true;
  emptyState.hidden = true;
  noMatchesState.hidden = true;
  bookshelf.hidden = true;
  bookshelf.setAttribute("aria-busy", "false");

  apiErrorState.textContent = message;
  apiErrorState.hidden = false;
}

async function loadBooks() {
  isLoadingBooks = true;
  hasBooksLoadError = false;

  loadingState.hidden = false;
  apiErrorState.hidden = true;
  emptyState.hidden = true;
  noMatchesState.hidden = true;
  bookshelf.hidden = true;
  bookshelf.setAttribute("aria-busy", "true");

  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error("The server returned an error.");
    }

    const responseBooks = await response.json();

    if (!Array.isArray(responseBooks)) {
      throw new Error("The server returned invalid book data.");
    }

    for (let index = 0; index < responseBooks.length; index += 1) {
      const book = responseBooks[index];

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

    bookList = responseBooks;
    isLoadingBooks = false;
    hasBooksLoadError = false;
    renderBooks();
    backfillMissingCovers();
    return true;
  } catch (error) {
    let message = "Could not load your books. Make sure json-server is running.";

    if (error.message === "The server returned invalid book data.") {
      message = "The server returned invalid book data. Check the books in db.json.";
    }

    showApiError(message);
    return false;
  }
}

function collectBookFormData() {
  const title = bookTitleInput.value.trim();
  const author = bookAuthorInput.value.trim();

  if (title === "") {
    showToast("Please enter a book title.");
    bookTitleInput.focus();
    return null;
  }

  if (author === "") {
    showToast("Please enter the author's name.");
    bookAuthorInput.focus();
    return null;
  }

  const status = bookStatusInput.value;
  if (!allowedStatuses.includes(status)) {
    showToast("Please choose a valid reading status.");
    bookStatusInput.focus();
    return null;
  }

  const rating = Number(bookRatingInput.value);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    showToast("Choose a rating from 1 to 5.");
    bookRatingInput.focus();
    return null;
  }

  let publicationYear = null;
  if (publicationYearInput.value.trim() !== "") {
    publicationYear = Number(publicationYearInput.value);

    if (!Number.isInteger(publicationYear) || publicationYear <= 0) {
      showToast("Enter a valid positive publication year.");
      publicationYearInput.focus();
      return null;
    }
  }

  let progress = 0;
  if (status === "finished") {
    progress = 100;
  } else if (status === "reading" && progressInput.value.trim() !== "") {
    progress = Number(progressInput.value);

    if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
      showToast("Reading progress must be a whole number from 0 to 100.");
      progressInput.focus();
      return null;
    }
  }

  return {
    title: title,
    author: author,
    status: status,
    rating: rating,
    description: bookDescriptionInput.value.trim(),
    publicationYear: publicationYear,
    progress: progress
  };
}

async function createBook(bookData) {
  const response = await fetch(API_URL, {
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

function normalizeBookMatchText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function authorsMatch(requestedAuthor, resultAuthor) {
  const requestedName = normalizeBookMatchText(requestedAuthor);
  const resultName = normalizeBookMatchText(resultAuthor);

  if (requestedName === "" || resultName === "") {
    return false;
  }

  if (requestedName === resultName) {
    return true;
  }

  const requestedParts = requestedName.split(" ");
  const resultParts = resultName.split(" ");

  if (requestedParts.length < 2 || resultParts.length < 2) {
    return false;
  }

  const requestedFirstName = requestedParts[0];
  const requestedLastName = requestedParts[requestedParts.length - 1];
  const resultFirstName = resultParts[0];
  const resultLastName = resultParts[resultParts.length - 1];
  const firstNamesMatch =
    requestedFirstName === resultFirstName ||
    (requestedFirstName.length === 1 && resultFirstName.startsWith(requestedFirstName)) ||
    (resultFirstName.length === 1 && requestedFirstName.startsWith(resultFirstName));

  return firstNamesMatch && requestedLastName === resultLastName;
}

function titlesMatch(requestedTitle, resultTitle) {
  if (requestedTitle === resultTitle) {
    return true;
  }

  const requestedParts = requestedTitle.split(" ");
  const resultParts = resultTitle.split(" ");

  if (requestedParts.length === 1 && requestedParts[0].length >= 5) {
    return resultParts.includes(requestedParts[0]);
  }

  return false;
}

async function findBookCover(title, author) {
  let timeoutId = null;

  try {
    if (typeof title !== "string" || typeof author !== "string") {
      console.warn("Open Library cover lookup needs a title and author.");
      return null;
    }

    const requestedTitle = normalizeBookMatchText(title);

    const searchUrl = new URL("https://openlibrary.org/search.json");
    searchUrl.searchParams.set("title", title);
    searchUrl.searchParams.set("author", author);
    searchUrl.searchParams.set("fields", "title,author_name,cover_i");
    searchUrl.searchParams.set("limit", "10");

    const requestController = new AbortController();
    timeoutId = setTimeout(function () {
      requestController.abort();
    }, 5000);

    const response = await fetch(searchUrl, {
      signal: requestController.signal
    });

    if (!response.ok) {
      console.warn("Open Library cover lookup returned HTTP status " + response.status + ".");
      return null;
    }

    const searchResults = await response.json();

    if (!searchResults || !Array.isArray(searchResults.docs)) {
      console.warn("Open Library returned an invalid cover search response.");
      return null;
    }

    let matchingBookHadInvalidCoverId = false;

    for (let index = 0; index < searchResults.docs.length; index += 1) {
      const result = searchResults.docs[index];

      if (!result || typeof result !== "object" || typeof result.title !== "string") {
        continue;
      }

      const resultTitle = normalizeBookMatchText(result.title);
      let resultAuthorMatches = false;

      if (Array.isArray(result.author_name)) {
        for (let authorIndex = 0; authorIndex < result.author_name.length; authorIndex += 1) {
          const resultAuthor = result.author_name[authorIndex];

          if (typeof resultAuthor === "string" && authorsMatch(author, resultAuthor)) {
            resultAuthorMatches = true;
            break;
          }
        }
      }

      const resultTitleMatches = resultTitle !== "" && titlesMatch(requestedTitle, resultTitle);
      const resultHasValidCoverId = Number.isInteger(result.cover_i) && result.cover_i > 0;

      if (resultTitleMatches && resultAuthorMatches) {
        if (!resultHasValidCoverId) {
          matchingBookHadInvalidCoverId = true;
          continue;
        }

        const coverUrl = `https://covers.openlibrary.org/b/id/${result.cover_i}-M.jpg?default=false`;
        const safeCoverUrl = getSafeCoverUrl(coverUrl);

        if (safeCoverUrl !== "") {
          return safeCoverUrl;
        }
      }
    }

    if (matchingBookHadInvalidCoverId) {
      console.warn("Open Library matched the book but did not provide a valid cover ID.");
    } else {
      console.warn("Open Library did not return a reliable cover match.");
    }

    return null;
  } catch (error) {
    console.warn("Open Library cover lookup failed:", error.message);
    return null;
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  }
}

async function updateBook(bookId, bookData) {
  const response = await fetch(`${API_URL}/${encodeURIComponent(bookId)}`, {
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

async function backfillMissingCovers() {
  if (isBackfillingCovers) {
    return;
  }

  isBackfillingCovers = true;
  let coversWereSaved = false;

  try {
    for (let index = 0; index < bookList.length; index += 1) {
      const book = bookList[index];
      const bookHasCover = getSafeCoverUrl(book.coverUrl) !== "";

      if (bookHasCover) {
        continue;
      }

      const bookId = book.id;
      const bookTitle = book.title;
      const bookAuthor = book.author;

      try {
        const coverUrl = await findBookCover(bookTitle, bookAuthor);

        const safeCoverUrl = getSafeCoverUrl(coverUrl);

        if (safeCoverUrl === "") {
          continue;
        }

        let currentBook = null;

        for (let currentIndex = 0; currentIndex < bookList.length; currentIndex += 1) {
          if (String(bookList[currentIndex].id) === String(bookId)) {
            currentBook = bookList[currentIndex];
            break;
          }
        }

        if (!currentBook) {
          continue;
        }

        const currentBookHasCover = getSafeCoverUrl(currentBook.coverUrl) !== "";
        const bookDetailsAreUnchanged =
          currentBook.title === bookTitle && currentBook.author === bookAuthor;

        if (currentBookHasCover || !bookDetailsAreUnchanged) {
          continue;
        }

        await updateBook(bookId, { coverUrl: safeCoverUrl });

        for (let currentIndex = 0; currentIndex < bookList.length; currentIndex += 1) {
          const updatedBook = bookList[currentIndex];
          const isSameBook = String(updatedBook.id) === String(bookId);
          const updatedBookHasCover = getSafeCoverUrl(updatedBook.coverUrl) !== "";
          const updatedDetailsAreUnchanged =
            updatedBook.title === bookTitle && updatedBook.author === bookAuthor;

          if (isSameBook && !updatedBookHasCover && updatedDetailsAreUnchanged) {
            updatedBook.coverUrl = safeCoverUrl;
            coversWereSaved = true;
            break;
          }
        }
      } catch (error) {
        console.warn("Cover backfill failed for book ID " + bookId + ".", error.message);
      }
    }
  } finally {
    isBackfillingCovers = false;

    if (coversWereSaved) {
      renderBooks();
    }
  }
}

async function deleteBook(bookId) {
  const response = await fetch(`${API_URL}/${encodeURIComponent(bookId)}`, {
    method: "DELETE"
  });

  if (!response.ok) {
    throw new Error("Could not delete the book. Please try again.");
  }
}

function openAddDialog() {
  editingBookId = null;
  bookForm.reset();

  bookDialogTitle.textContent = "Add a book";
  bookDialogDescription.textContent = "Enter the book details below.";

  updateProgressHelp();
  bookDialog.showModal();
}

function openEditDialog(bookId) {
  let selectedBook = null;

  for (let index = 0; index < bookList.length; index += 1) {
    if (String(bookList[index].id) === String(bookId)) {
      selectedBook = bookList[index];
      break;
    }
  }

  if (!selectedBook) {
    showToast("That book could not be found. Reload the bookshelf and try again.");
    return;
  }

  editingBookId = String(selectedBook.id);
  bookForm.reset();

  bookTitleInput.value = selectedBook.title || "";
  bookAuthorInput.value = selectedBook.author || "";
  if (allowedStatuses.includes(selectedBook.status)) {
    bookStatusInput.value = selectedBook.status;
  } else {
    bookStatusInput.value = "to-read";
  }

  if (Number.isInteger(selectedBook.rating)) {
    bookRatingInput.value = String(selectedBook.rating);
  } else {
    bookRatingInput.value = "";
  }
  bookDescriptionInput.value = selectedBook.description || "";
  if (selectedBook.publicationYear) {
    publicationYearInput.value = String(selectedBook.publicationYear);
  } else {
    publicationYearInput.value = "";
  }
  progressInput.value = String(getBookProgress(selectedBook));

  bookDialogTitle.textContent = "Edit book";
  bookDialogDescription.textContent = "Update the details for this book.";

  updateProgressHelp();
  bookDialog.showModal();
}

async function saveBook(event) {
  event.preventDefault();

  const bookData = collectBookFormData();
  if (bookData === null) {
    return;
  }

  const wasEditing = editingBookId !== null;

  try {
    let existingBook = null;

    if (wasEditing) {
      for (let index = 0; index < bookList.length; index += 1) {
        if (String(bookList[index].id) === String(editingBookId)) {
          existingBook = bookList[index];
          break;
        }
      }
    }

    let shouldLookUpCover = true;

    if (existingBook) {
      const existingCoverUrl = getSafeCoverUrl(existingBook.coverUrl);

      if (existingCoverUrl !== "") {
        bookData.coverUrl = existingCoverUrl;
      }

      const existingTitle = typeof existingBook.title === "string" ? existingBook.title.trim() : "";
      const existingAuthor = typeof existingBook.author === "string" ? existingBook.author.trim() : "";
      const titleIsUnchanged = bookData.title === existingTitle;
      const authorIsUnchanged = bookData.author === existingAuthor;

      if (titleIsUnchanged && authorIsUnchanged && existingCoverUrl !== "") {
        shouldLookUpCover = false;
      }
    }

    if (shouldLookUpCover) {
      try {
        const newCoverUrl = await findBookCover(bookData.title, bookData.author);
        const safeCoverUrl = getSafeCoverUrl(newCoverUrl);

        if (safeCoverUrl !== "") {
          bookData.coverUrl = safeCoverUrl;
        }
      } catch (error) {
        console.warn("Book saved without a new cover because lookup failed.", error.message);
      }
    }

    if (wasEditing) {
      await updateBook(editingBookId, bookData);
    } else {
      await createBook(bookData);
    }

    bookDialog.close();
    bookForm.reset();
    editingBookId = null;

    const booksLoaded = await loadBooks();

    if (booksLoaded) {
      if (wasEditing) {
        showToast("Book updated.");
      } else {
        showToast("Book added.");
      }
    } else {
      showToast("The book was saved, but the bookshelf could not refresh.");
    }
  } catch (error) {
    showToast(error.message);
  }
}

function openDeleteDialog(bookId) {
  bookPendingDeletion = null;

  for (let index = 0; index < bookList.length; index += 1) {
    if (String(bookList[index].id) === String(bookId)) {
      bookPendingDeletion = bookList[index];
      break;
    }
  }

  if (!bookPendingDeletion) {
    showToast("That book could not be found. Reload the bookshelf and try again.");
    return;
  }

  const title = bookPendingDeletion.title || "this book";
  deleteDialogDescription.textContent =
    `Are you sure you want to delete "${title}"? This action cannot be undone.`;

  deleteDialog.showModal();
}

async function confirmDeleteBook() {
  if (!bookPendingDeletion) {
    return;
  }

  const deletedTitle = bookPendingDeletion.title || "Book";

  try {
    await deleteBook(bookPendingDeletion.id);
    deleteDialog.close();
    bookPendingDeletion = null;

    const booksLoaded = await loadBooks();

    if (booksLoaded) {
      showToast(`${deletedTitle} was deleted.`);
    } else {
      showToast("The book was deleted, but the bookshelf could not refresh.");
    }
  } catch (error) {
    showToast(error.message);
  }
}

sortOrderSelect.value = getSavedSortOrder();

bookSearchInput.addEventListener("input", renderBooks);
statusFilterSelect.addEventListener("change", renderBooks);
sortOrderSelect.addEventListener("change", function () {
  saveSortOrder(sortOrderSelect.value);
  renderBooks();
});
clearFiltersButton.addEventListener("click", clearSearchAndStatusFilters);

addBookButton.addEventListener("click", openAddDialog);
themeToggleButton.addEventListener("click", toggleTheme);
bookForm.addEventListener("submit", function (event) {
  if (event.submitter && event.submitter.dataset.action === "cancel-book-dialog") {
    return;
  }

  saveBook(event);
});
bookStatusInput.addEventListener("change", updateProgressHelp);
confirmDeleteButton.addEventListener("click", confirmDeleteBook);

bookshelf.addEventListener("click", function (event) {
  const actionButton = event.target.closest("button[data-action]");

  if (!actionButton) {
    return;
  }

  if (actionButton.dataset.action === "edit-book") {
    openEditDialog(actionButton.dataset.bookId);
  } else if (actionButton.dataset.action === "delete-book") {
    openDeleteDialog(actionButton.dataset.bookId);
  }
});

deleteDialog.addEventListener("close", function () {
  bookPendingDeletion = null;
});

updateProgressHelp();
if (API_URL === "") {
  showApiError("App configuration is missing. Run npm run dev:api to generate it, then reload the page.");
} else {
  loadBooks();
}
