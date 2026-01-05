const FETCH_DELAY_MS = 300; // Debounce delay in milliseconds
const RESULTS_PER_PAGE = 15; // Number of results to display per page

let currentPage = 1;

// Cache DOM elements
const resultsContainer = document.getElementById('results');
const loadingDiv = document.getElementById('loading');
const prevButton = document.getElementById('prev-page');
const nextButton = document.getElementById('next-page');
const pageInfo = document.getElementById('page-info');
const searchInput = document.getElementById('search-query');
const searchYearInput = document.getElementById('search-year');
const searchButton = document.getElementById('search-button');

// Retrieve favorite books from local storage
let favoriteBooks = JSON.parse(localStorage.getItem('favoriteBooks')) || [];

// Store selected books for download
let selectedBooks = [];

// Mock function to get the author's gender based on their name
const genderData = {
    'George Orwell': 'Male',
    'Jane Austen': 'Female',
    'Mark Twain': 'Male',
    'Agatha Christie': 'Female',
    // Add more entries as needed
};

function getAuthorGender(authorName) {
    return genderData[authorName] || 'Unknown';
}

// Clears previous search results from the DOM
function clearPreviousResults() {
    if (resultsContainer) {
        resultsContainer.innerHTML = ''; // Clear the contents
    } else {
        console.warn('Results container not found. Please ensure there is an element with id "results" in your HTML.');
    }
}

// Creates a text file and triggers download for the selected books
function downloadSelectedBooks() {
    if (selectedBooks.length === 0) {
        alert('No books selected for download.');
        return;
    }

    let content = selectedBooks.map((book) => {
        const title = book.title || book.volumeInfo.title || 'Unknown Title';
        const authors = (book.author_name || book.volumeInfo.authors) || ['Unknown Author'];
        const genderInfo = authors.map(getAuthorGender).join(', ');
        const publishedYear = book.first_publish_year || book.volumeInfo.publishedDate || 'Unknown Year';
        const publishPlace = book.publish_place ? book.publish_place.join(', ') : (book.volumeInfo.publisher || 'Unknown Publisher');
        const source = book.source || 'Unknown Source';

        return `Title: ${title}\nAuthor(s): ${authors.join(', ')}\nGender: ${genderInfo}\nPublished: ${publishedYear}\nSource: ${source}\n\n`;
    }).join('---\n');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'selected_books_info.txt';
    a.click();
    URL.revokeObjectURL(url);

    // Clear selected books after download
    selectedBooks = [];
}

// Displays a list of books in the DOM using a grid layout
function displayBooks(books, source = 'OpenLibrary') {
    if (!resultsContainer) {
        console.warn('Results container not found. Please ensure there is an element with id "results" in your HTML.');
        return;
    }

    if (books.length === 0) {
        resultsContainer.innerHTML = `<p>No results found from ${source}.</p>`;
        return;
    }

    const fragment = document.createDocumentFragment();

    books.forEach((book) => {
        const bookElement = document.createElement('div');
        bookElement.className = `book ${source.toLowerCase()}`;

        // Add source label
        const sourceLabel = document.createElement('p');
        sourceLabel.className = 'source-label';
        sourceLabel.textContent = `Source: ${source}`;
        bookElement.appendChild(sourceLabel);

        // Add book cover image if available
        let coverUrl;
        if (source === 'OpenLibrary') {
            const coverId = book.cover_i;
            coverUrl = coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null;
        } else if (source === 'GoogleBooks') {
            coverUrl = book.volumeInfo.imageLinks ? book.volumeInfo.imageLinks.thumbnail : null;
        }

        if (coverUrl) {
            const imageElement = document.createElement('img');
            imageElement.src = coverUrl;
            imageElement.alt = `Cover of ${book.title || book.volumeInfo.title}`;
            imageElement.className = 'book-cover';
            bookElement.appendChild(imageElement);
        } else {
            const placeholderElement = document.createElement('p');
            placeholderElement.textContent = 'No cover image available';
            bookElement.appendChild(placeholderElement);
        }

        // Book information container
        const bookInfoElement = document.createElement('div');
        bookInfoElement.className = 'book-info';

        const titleElement = document.createElement('h3');
        titleElement.textContent = book.title || book.volumeInfo.title || 'No Title Available';
        bookInfoElement.appendChild(titleElement);

        const authors = (book.author_name || book.volumeInfo.authors) || ['Unknown Author'];
        const authorElement = document.createElement('p');
        authorElement.textContent = `Author: ${authors.join(', ')}`;
        bookInfoElement.appendChild(authorElement);

        // Add gender information for each author
        const genders = authors.map((author) => getAuthorGender(author));
        const genderElement = document.createElement('p');
        genderElement.textContent = `Gender: ${genders.join(', ')}`;
        bookInfoElement.appendChild(genderElement);

        const yearElement = document.createElement('p');
        yearElement.textContent = `Published: ${book.first_publish_year || book.volumeInfo.publishedDate || 'Unknown Year'}`;
        bookInfoElement.appendChild(yearElement);


        // Add a favorite button
        const favoriteButton = document.createElement('button');
        favoriteButton.textContent = isFavorite(book, source) ? 'Unfavorite' : 'Favorite';
        favoriteButton.addEventListener('click', () => toggleFavorite(book, favoriteButton, source));
        bookInfoElement.appendChild(favoriteButton);

        // Add a select button to mark books for download
        const selectButton = document.createElement('button');
        selectButton.textContent = 'Select for Download';
        selectButton.addEventListener('click', () => toggleSelectBook(book, selectButton, source));
        bookInfoElement.appendChild(selectButton);

        // Append book info to the book element
        bookElement.appendChild(bookInfoElement);

        fragment.appendChild(bookElement);
    });

    resultsContainer.appendChild(fragment);
}

// Checks if a book is marked as favorite
function isFavorite(book, source = 'OpenLibrary') {
    const bookKey = source === 'OpenLibrary' ? book.key : book.id;
    return favoriteBooks.some((favBook) => favBook.key === bookKey);
}

// Toggles the favorite status of a book
function toggleFavorite(book, button, source = 'OpenLibrary') {
    const bookKey = source === 'OpenLibrary' ? book.key : book.id;
    if (isFavorite(book, source)) {
        favoriteBooks = favoriteBooks.filter((favBook) => favBook.key !== bookKey);
        button.textContent = 'Favorite';
    } else {
        favoriteBooks.push({ key: bookKey, source });
        button.textContent = 'Unfavorite';
    }
    localStorage.setItem('favoriteBooks', JSON.stringify(favoriteBooks));
}

// Toggles the selection status of a book for download
function toggleSelectBook(book, button, source = 'OpenLibrary') {
    const isSelected = selectedBooks.some((selectedBook) => selectedBook.id === book.id);
    if (isSelected) {
        selectedBooks = selectedBooks.filter((selectedBook) => selectedBook.id !== book.id);
        button.textContent = 'Select for Download';
    } else {
        selectedBooks.push({ ...book, source });
        button.textContent = 'Deselect';
    }
}

// Displays an error message in the DOM
function displayError(message) {
    if (resultsContainer) {
        resultsContainer.innerHTML = `<p class="error">${message}</p>`;
    } else {
        console.warn('Results container not found. Please ensure there is an element with id "results" in your HTML.');
    }
}

// Fetches book data from Open Library API based on search query and page
async function fetchOpenLibraryData(searchQuery, page = 1) {
    clearPreviousResults();

    if (loadingDiv) {
        loadingDiv.style.display = 'block';
    }

    try {
        const startIndex = (page - 1) * RESULTS_PER_PAGE;
        const lowerCaseQuery = searchQuery.toLowerCase();
        const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(lowerCaseQuery)}&offset=${startIndex}&limit=${RESULTS_PER_PAGE}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const booksData = await response.json();
        displayBooks(booksData.docs || [], 'OpenLibrary');
        updatePagination(page, booksData.numFound);

    } catch (error) {
        console.error('Error fetching Open Library data:', error);
        displayError(`Fetching Open Library data failed: ${error.message}`);
    } finally {
        if (loadingDiv) {
            loadingDiv.style.display = 'none';
        }
    }
}

// Fetches book data from Google Books API based on search query and page
async function fetchGoogleBooksData(searchQuery, page = 1) {
    if (loadingDiv) {
        loadingDiv.style.display = 'block';
    }

    try {
        const startIndex = (page - 1) * RESULTS_PER_PAGE;
        const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(searchQuery)}&startIndex=${startIndex}&maxResults=${RESULTS_PER_PAGE}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const booksData = await response.json();
        displayBooks(booksData.items || [], 'GoogleBooks');
        updatePagination(page, booksData.totalItems);

    } catch (error) {
        console.error('Error fetching Google Books data:', error);
        displayError(`Fetching Google Books data failed: ${error.message}`);
    } finally {
        if (loadingDiv) {
            loadingDiv.style.display = 'none';
        }
    }
}

// Updates pagination controls based on the current page and total results
function updatePagination(page, totalResults) {
    if (pageInfo) {
        pageInfo.textContent = `Page ${page}`;
    }

    if (prevButton) {
        prevButton.disabled = page <= 1;
    }

    if (nextButton) {
        nextButton.disabled = page >= Math.ceil(totalResults / RESULTS_PER_PAGE);
    }
}

// Handles search actions by fetching data for the current query
function handleSearch() {
    currentPage = 1;
    const searchQuery = searchInput.value;
    fetchOpenLibraryData(searchQuery, currentPage);
    fetchGoogleBooksData(searchQuery, currentPage);
}

// Event listener for the search button
searchButton.addEventListener('click', handleSearch);

// Pagination button event listeners
prevButton.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        const searchQuery = searchInput.value;
        fetchOpenLibraryData(searchQuery, currentPage);
        fetchGoogleBooksData(searchQuery, currentPage);
    }
});

nextButton.addEventListener('click', () => {
    const searchQuery = searchInput.value;
    currentPage++;
    fetchOpenLibraryData(searchQuery, currentPage);
    fetchGoogleBooksData(searchQuery, currentPage);
});

// Creates a debounced function that delays invoking the provided function
function debounce(func, wait) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
}

// Add debounce to search input for real-time search
searchInput.addEventListener('input', debounce(() => {
    const searchQuery = searchInput.value;
    if (searchQuery.trim().length > 0) {
        currentPage = 1; // Reset to first page on new search
        fetchOpenLibraryData(searchQuery, currentPage);
        fetchGoogleBooksData(searchQuery, currentPage);
    } else {
        clearPreviousResults(); // Clear results if search query is empty
    }
}, FETCH_DELAY_MS));

// Add a button to download selected books
const downloadButton = document.createElement('button');
downloadButton.textContent = 'Download Selected Books';
downloadButton.addEventListener('click', downloadSelectedBooks);
document.body.appendChild(downloadButton);
