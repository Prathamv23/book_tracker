import { calculateStatistics, getBookProgress, getVisibleBooks } from "./books.js";
import { getSafeCoverUrl } from "./covers.js";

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

export const uiElements = {
  addBookButton: addBookButton,
  themeToggleButton: themeToggleButton,
  bookForm: bookForm,
  bookDialog: bookDialog,
  bookDialogTitle: bookDialogTitle,
  bookDialogDescription: bookDialogDescription,
  bookTitleInput: bookTitleInput,
  bookAuthorInput: bookAuthorInput,
  bookStatusInput: bookStatusInput,
  bookRatingInput: bookRatingInput,
  bookDescriptionInput: bookDescriptionInput,
  publicationYearInput: publicationYearInput,
  progressInput: progressInput,
  progressHelp: progressHelp,
  bookSearchInput: bookSearchInput,
  statusFilterSelect: statusFilterSelect,
  sortOrderSelect: sortOrderSelect,
  clearFiltersButton: clearFiltersButton,
  bookshelf: bookshelf,
  loadingState: loadingState,
  apiErrorState: apiErrorState,
  emptyState: emptyState,
  noMatchesState: noMatchesState,
  deleteDialog: deleteDialog,
  deleteDialogDescription: deleteDialogDescription,
  confirmDeleteButton: confirmDeleteButton
};

export function showToast(message) {
  toastRegion.textContent = message;
}

export function toggleTheme() {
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

export function updateProgressHelp(status) {
  if (status === "to-read") {
    progressInput.value = "0";
    progressInput.disabled = true;
    progressHelp.textContent = "To Read books always start at 0% progress.";
  } else if (status === "finished") {
    progressInput.value = "100";
    progressInput.disabled = true;
    progressHelp.textContent = "Finished books always have 100% progress.";
  } else {
    progressInput.disabled = false;
    progressHelp.textContent = "Enter a whole number from 0 to 100 for a book you are reading.";
  }
}

export function showLoadingState() {
  loadingState.hidden = false;
  apiErrorState.hidden = true;
  emptyState.hidden = true;
  noMatchesState.hidden = true;
  bookshelf.hidden = true;
  bookshelf.setAttribute("aria-busy", "true");
}

export function showEditBookDialog(book, allowedStatuses) {
  bookForm.reset();

  bookTitleInput.value = book.title || "";
  bookAuthorInput.value = book.author || "";

  if (allowedStatuses.includes(book.status)) {
    bookStatusInput.value = book.status;
  } else {
    bookStatusInput.value = "to-read";
  }

  if (Number.isInteger(book.rating)) {
    bookRatingInput.value = String(book.rating);
  } else {
    bookRatingInput.value = "";
  }

  bookDescriptionInput.value = book.description || "";

  if (book.publicationYear) {
    publicationYearInput.value = String(book.publicationYear);
  } else {
    publicationYearInput.value = "";
  }

  progressInput.value = String(getBookProgress(book));
  bookDialogTitle.textContent = "Edit book";
  bookDialogDescription.textContent = "Update the details for this book.";
  updateProgressHelp(bookStatusInput.value);
  bookDialog.showModal();
}

export function showDeleteConfirmationDialog(book) {
  const title = book.title || "this book";
  deleteDialogDescription.textContent =
    `Are you sure you want to delete "${title}"? This action cannot be undone.`;
  deleteDialog.showModal();
}

export function closeBookDialog() {
  bookDialog.close();
  bookForm.reset();
}

export function closeDeleteDialog() {
  deleteDialog.close();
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

function updateStatistics(bookList) {
  const statistics = calculateStatistics(bookList);

  totalBooksOutput.textContent = String(statistics.totalBooks);
  toReadOutput.textContent = String(statistics.toReadCount);
  readingOutput.textContent = String(statistics.readingCount);
  finishedOutput.textContent = String(statistics.finishedCount);
  averageRatingOutput.textContent = statistics.averageRating;
}

export function renderBooks(renderOptions) {
  if (renderOptions.isLoadingBooks || renderOptions.hasBooksLoadError) {
    return;
  }

  noMatchesState.hidden = true;
  bookshelf.replaceChildren();
  bookshelf.setAttribute("aria-busy", "false");

  loadingState.hidden = true;
  apiErrorState.hidden = true;

  if (renderOptions.bookList.length === 0) {
    emptyState.hidden = false;
    bookshelf.hidden = true;
  } else {
    emptyState.hidden = true;
    const visibleBooks = getVisibleBooks(
      renderOptions.bookList,
      renderOptions.searchText,
      renderOptions.selectedStatus,
      renderOptions.sortOrder
    );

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

  updateStatistics(renderOptions.bookList);
}

export function showApiError(message) {
  loadingState.hidden = true;
  emptyState.hidden = true;
  noMatchesState.hidden = true;
  bookshelf.hidden = true;
  bookshelf.setAttribute("aria-busy", "false");

  apiErrorState.textContent = message;
  apiErrorState.hidden = false;
}

export function collectBookFormData(allowedStatuses) {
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

export function openAddDialog() {
  bookForm.reset();

  bookDialogTitle.textContent = "Add a book";
  bookDialogDescription.textContent = "Enter the book details below.";

  updateProgressHelp(bookStatusInput.value);
  bookDialog.showModal();
}
