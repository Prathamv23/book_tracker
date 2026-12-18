import { updateBook } from "./api.js";

let isBackfillingCovers = false;

export function getSafeCoverUrl(coverUrl) {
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

export async function findBookCover(title, author) {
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

export async function backfillMissingCovers(bookList) {
  if (isBackfillingCovers) {
    return false;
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
  }

  return coversWereSaved;
}
