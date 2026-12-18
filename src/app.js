import { createBook, deleteBook, getBooks, updateBook } from "./api.js";
import { backfillMissingCovers, findBookCover, getSafeCoverUrl } from "./covers.js";
import {
  validateBookCollection
} from "./books.js";
import {
  collectBookFormData,
  closeBookDialog,
  closeDeleteDialog,
  openAddDialog,
  renderBooks,
  showDeleteConfirmationDialog,
  showEditBookDialog,
  showLoadingState,
  showApiError,
  showToast,
  toggleTheme,
  uiElements,
  updateProgressHelp
} from "./ui.js";
import { getSavedSortOrder, saveSortOrder } from "./storage.js";

const appConfig = window.BOOK_TRACKER_CONFIG;
let API_URL = "";

if (appConfig && typeof appConfig.apiUrl === "string") {
  API_URL = appConfig.apiUrl.trim();
}

const ui = uiElements;

const allowedStatuses = ["to-read", "reading", "finished"];

let bookList = [];
let editingBookId = null;
let bookPendingDeletion = null;
let isLoadingBooks = false;
let hasBooksLoadError = false;

function renderCurrentBooks() {
  renderBooks({
    bookList: bookList,
    isLoadingBooks: isLoadingBooks,
    hasBooksLoadError: hasBooksLoadError,
    searchText: ui.bookSearchInput.value,
    selectedStatus: ui.statusFilterSelect.value,
    sortOrder: ui.sortOrderSelect.value
  });
}

function clearSearchAndStatusFilters() {
  ui.bookSearchInput.value = "";
  ui.statusFilterSelect.value = "all";
  renderCurrentBooks();
}

async function loadBooks() {
  isLoadingBooks = true;
  hasBooksLoadError = false;

  showLoadingState();

  try {
    const responseBooks = validateBookCollection(await getBooks());

    bookList = responseBooks;
    isLoadingBooks = false;
    hasBooksLoadError = false;
    renderCurrentBooks();
    updateBookshelfAfterCoverBackfill();
    return true;
  } catch (error) {
    let message = "Could not load your books. Make sure json-server is running.";

    if (error.message === "The server returned invalid book data.") {
      message = "The server returned invalid book data. Check the books in db.json.";
    }

    isLoadingBooks = false;
    hasBooksLoadError = true;
    showApiError(message);
    return false;
  }
}

async function updateBookshelfAfterCoverBackfill() {
  try {
    const coversWereSaved = await backfillMissingCovers(bookList);

    if (coversWereSaved) {
      renderCurrentBooks();
    }
  } catch (error) {
    console.warn("Automatic cover backfill failed.", error.message);
  }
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
  showEditBookDialog(selectedBook, allowedStatuses);
}

async function saveBook(event) {
  event.preventDefault();

  const bookData = collectBookFormData(allowedStatuses);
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

    closeBookDialog();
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

  showDeleteConfirmationDialog(bookPendingDeletion);
}

async function confirmDeleteBook() {
  if (!bookPendingDeletion) {
    return;
  }

  const deletedTitle = bookPendingDeletion.title || "Book";

  try {
    await deleteBook(bookPendingDeletion.id);
    closeDeleteDialog();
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

ui.sortOrderSelect.value = getSavedSortOrder();

ui.bookSearchInput.addEventListener("input", renderCurrentBooks);
ui.statusFilterSelect.addEventListener("change", renderCurrentBooks);
ui.sortOrderSelect.addEventListener("change", function () {
  saveSortOrder(ui.sortOrderSelect.value);
  renderCurrentBooks();
});
ui.clearFiltersButton.addEventListener("click", clearSearchAndStatusFilters);

ui.addBookButton.addEventListener("click", function () {
  editingBookId = null;
  openAddDialog();
});
ui.themeToggleButton.addEventListener("click", toggleTheme);
ui.bookForm.addEventListener("submit", function (event) {
  if (event.submitter && event.submitter.dataset.action === "cancel-book-dialog") {
    return;
  }

  saveBook(event);
});
ui.bookStatusInput.addEventListener("change", function () {
  updateProgressHelp(ui.bookStatusInput.value);
});
ui.confirmDeleteButton.addEventListener("click", confirmDeleteBook);

ui.bookshelf.addEventListener("click", function (event) {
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

ui.deleteDialog.addEventListener("close", function () {
  bookPendingDeletion = null;
});

updateProgressHelp(ui.bookStatusInput.value);
if (API_URL === "") {
  isLoadingBooks = false;
  hasBooksLoadError = true;
  showApiError("App configuration is missing. Run npm run dev:api to generate it, then reload the page.");
} else {
  loadBooks();
}
