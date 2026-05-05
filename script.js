// ================== Book Class & Library Array ==================
class Book {
  constructor(id, title, author, pages = 1, read = false, rating = 0, tags = [], isbn = '', dateStarted = '', dateFinished = '', notes = '') {
    this.id = id;
    this.title = title;
    this.author = author;
    this.pages = pages;
    this.read = read;
    this.rating = rating;
    this.tags = tags;
    this.isbn = isbn;
    this.dateStarted = dateStarted;
    this.dateFinished = dateFinished;
    this.notes = notes;
  }

  toggleRead() {
    this.read = !this.read;
  }
}

let myLibrary = [];
let currentFilter = 'all';
let currentSort = 'title-asc';
let searchQuery = '';
let editingBookId = null;
let pendingDeleteId = null;

// ================== DOM Elements ==================
const booksGrid = document.getElementById('books-grid');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const filterButtons = document.querySelectorAll('.btn-filter');
const addBookBtn = document.getElementById('add-book-btn');
const exportBtn = document.getElementById('export-btn');
const importFile = document.getElementById('import-file');
const themeToggle = document.getElementById('theme-toggle');
const bookDialog = document.getElementById('book-dialog');
const confirmDialog = document.getElementById('confirm-dialog');
const bookForm = document.getElementById('book-form');
const cancelDialogBtn = document.getElementById('cancel-dialog-btn');
const confirmCancel = document.getElementById('confirm-cancel');
const confirmOk = document.getElementById('confirm-ok');
const toast = document.getElementById('toast');

// Form fields
const bookIdInput = document.getElementById('book-id');
const titleInput = document.getElementById('title');
const authorInput = document.getElementById('author');
const pagesInput = document.getElementById('pages');
const isbnInput = document.getElementById('isbn');
const dateStartedInput = document.getElementById('date-started');
const dateFinishedInput = document.getElementById('date-finished');
const ratingInput = document.getElementById('rating');
const tagsInput = document.getElementById('tags');
const notesInput = document.getElementById('notes');
const readStatusCheck = document.getElementById('read-status');
const ratingWidget = document.getElementById('rating-widget');

// Stats elements
const statTotal = document.getElementById('stat-total');
const statRead = document.getElementById('stat-read');
const statPages = document.getElementById('stat-pages');
const statAvgRating = document.getElementById('stat-avg-rating');

// ================== Local Storage ==================
function saveToStorage() {
  localStorage.setItem('myLibrary', JSON.stringify(myLibrary));
}
function loadFromStorage() {
  const stored = localStorage.getItem('myLibrary');
  if (stored) {
    const data = JSON.parse(stored);
    myLibrary = data.map(book => new Book(book.id, book.title, book.author, book.pages, book.read, book.rating, book.tags, book.isbn, book.dateStarted, book.dateFinished, book.notes));
  } else {
    // Add a few sample books if empty
    myLibrary = [
      new Book(crypto.randomUUID(), 'The Great Gatsby', 'F. Scott Fitzgerald', 180, true, 4, ['classic', 'fiction'], '', '2026-01-10', '2026-01-25', 'Loved the symbolism.'),
      new Book(crypto.randomUUID(), '1984', 'George Orwell', 328, false, 5, ['dystopian', 'classic'], '978-0451524935', '', '', ''),
      new Book(crypto.randomUUID(), 'To Kill a Mockingbird', 'Harper Lee', 281, true, 5, ['fiction', 'classic'], '', '2025-12-01', '2025-12-20', 'Timeless.'),
    ];
    saveToStorage();
  }
}

// Theme persistence
function loadTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') {
    document.body.classList.add('dark');
    document.body.classList.remove('light');
  } else {
    document.body.classList.add('light');
    document.body.classList.remove('dark');
  }
}
function toggleTheme() {
  if (document.body.classList.contains('light')) {
    document.body.classList.replace('light', 'dark');
    localStorage.setItem('theme', 'dark');
  } else {
    document.body.classList.replace('dark', 'light');
    localStorage.setItem('theme', 'light');
  }
}

// ================== Toast Notification ==================
function showToast(message, duration = 2500) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}

// ================== Form Validation ==================
function validateForm() {
  let valid = true;
  // Clear previous errors
  document.querySelectorAll('.error-msg').forEach(el => el.textContent = '');

  if (!titleInput.value.trim()) {
    document.querySelector('#title + .error-msg').textContent = 'Title is required.';
    valid = false;
  }
  if (!authorInput.value.trim()) {
    document.querySelector('#author + .error-msg').textContent = 'Author is required.';
    valid = false;
  }
  if (pagesInput.value && (isNaN(pagesInput.value) || Number(pagesInput.value) < 1)) {
    document.querySelector('#pages').parentNode.querySelector('.error-msg').textContent = 'Must be a positive number.';
    valid = false;
  }
  return valid;
}

// ================== Rating Widget ==================
function initRatingWidget(initialRating = 0) {
  const stars = ratingWidget.querySelectorAll('span');
  stars.forEach((star, index) => {
    star.classList.toggle('active', index < initialRating);
  });
  ratingInput.value = initialRating;
}

ratingWidget.addEventListener('click', (e) => {
  if (e.target.tagName === 'SPAN') {
    const value = parseInt(e.target.dataset.value, 10);
    ratingInput.value = value;
    const stars = ratingWidget.querySelectorAll('span');
    stars.forEach((star, index) => {
      star.classList.toggle('active', index < value);
    });
  }
});
// Keyboard accessibility
ratingWidget.addEventListener('keydown', (e) => {
  const stars = Array.from(ratingWidget.querySelectorAll('span'));
  const current = stars.indexOf(document.activeElement);
  if (e.key === 'ArrowRight' && current < stars.length - 1) {
    stars[current + 1].focus();
    e.preventDefault();
  } else if (e.key === 'ArrowLeft' && current > 0) {
    stars[current - 1].focus();
    e.preventDefault();
  } else if (e.key === 'Enter' || e.key === ' ') {
    if (document.activeElement && document.activeElement.dataset.value) {
      const value = parseInt(document.activeElement.dataset.value, 10);
      ratingInput.value = value;
      stars.forEach((star, index) => star.classList.toggle('active', index < value));
      e.preventDefault();
    }
  }
});

// ================== Dialog Management ==================
function openBookDialog(book = null) {
  // Reset form
  bookForm.reset();
  document.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
  if (book) {
    // Edit mode
    document.getElementById('dialog-title').textContent = 'Edit Book';
    bookIdInput.value = book.id;
    titleInput.value = book.title;
    authorInput.value = book.author;
    pagesInput.value = book.pages;
    isbnInput.value = book.isbn || '';
    dateStartedInput.value = book.dateStarted || '';
    dateFinishedInput.value = book.dateFinished || '';
    tagsInput.value = book.tags.join(', ');
    notesInput.value = book.notes || '';
    readStatusCheck.checked = book.read;
    editingBookId = book.id;
    initRatingWidget(book.rating);
  } else {
    // Add mode
    document.getElementById('dialog-title').textContent = 'Add New Book';
    bookIdInput.value = '';
    editingBookId = null;
    initRatingWidget(0);
  }
  bookDialog.showModal();
}

function closeBookDialog() {
  bookDialog.close();
  editingBookId = null;
}

function openConfirmDialog(id) {
  pendingDeleteId = id;
  confirmDialog.showModal();
}
function closeConfirmDialog() {
  confirmDialog.close();
  pendingDeleteId = null;
}

// ================== Book Operations ==================
function addBook(bookData) {
  const book = new Book(
    bookData.id || crypto.randomUUID(),
    bookData.title.trim(),
    bookData.author.trim(),
    parseInt(bookData.pages, 10) || 1,
    bookData.read,
    parseInt(bookData.rating, 10) || 0,
    bookData.tags.filter(t => t), // remove empty strings
    bookData.isbn || '',
    bookData.dateStarted || '',
    bookData.dateFinished || '',
    bookData.notes || ''
  );
  myLibrary.push(book);
  saveToStorage();
  render();
  showToast('Book added!');
}

function updateBook(id, bookData) {
  const index = myLibrary.findIndex(b => b.id === id);
  if (index !== -1) {
    const book = myLibrary[index];
    book.title = bookData.title.trim();
    book.author = bookData.author.trim();
    book.pages = parseInt(bookData.pages, 10) || 1;
    book.read = bookData.read;
    book.rating = parseInt(bookData.rating, 10) || 0;
    book.tags = bookData.tags.filter(t => t);
    book.isbn = bookData.isbn || '';
    book.dateStarted = bookData.dateStarted || '';
    book.dateFinished = bookData.dateFinished || '';
    book.notes = bookData.notes || '';
    saveToStorage();
    render();
    showToast('Book updated!');
  }
}

function deleteBook(id) {
  myLibrary = myLibrary.filter(b => b.id !== id);
  saveToStorage();
  render();
  showToast('Book removed.');
}

function toggleReadStatus(id) {
  const book = myLibrary.find(b => b.id === id);
  if (book) {
    book.toggleRead();
    saveToStorage();
    render();
  }
}

// ================== Form Submission ==================
bookForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const bookData = {
    title: titleInput.value,
    author: authorInput.value,
    pages: pagesInput.value,
    read: readStatusCheck.checked,
    rating: ratingInput.value,
    tags: tagsInput.value.split(',').map(t => t.trim()).filter(Boolean),
    isbn: isbnInput.value,
    dateStarted: dateStartedInput.value,
    dateFinished: dateFinishedInput.value,
    notes: notesInput.value,
  };

  if (editingBookId) {
    updateBook(editingBookId, bookData);
  } else {
    bookData.id = crypto.randomUUID();
    addBook(bookData);
  }
  closeBookDialog();
});

cancelDialogBtn.addEventListener('click', closeBookDialog);
bookDialog.addEventListener('cancel', closeBookDialog); // ESC key

// Confirm dialog actions
confirmCancel.addEventListener('click', closeConfirmDialog);
confirmOk.addEventListener('click', () => {
  if (pendingDeleteId) {
    deleteBook(pendingDeleteId);
  }
  closeConfirmDialog();
});
confirmDialog.addEventListener('cancel', closeConfirmDialog);

// ================== Rendering with Filters & Sorting ==================
function getFilteredAndSortedBooks() {
  let books = [...myLibrary];

  // Filter by read status
  if (currentFilter === 'read') {
    books = books.filter(b => b.read);
  } else if (currentFilter === 'unread') {
    books = books.filter(b => !b.read);
  }

  // Search by title or author
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    books = books.filter(b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
  }

  // Sort
  const [field, direction] = currentSort.split('-');
  books.sort((a, b) => {
    let valA, valB;
    if (field === 'title') {
      valA = a.title.toLowerCase();
      valB = b.title.toLowerCase();
    } else if (field === 'author') {
      valA = a.author.toLowerCase();
      valB = b.author.toLowerCase();
    } else if (field === 'pages') {
      valA = a.pages;
      valB = b.pages;
    } else if (field === 'rating') {
      valA = a.rating;
      valB = b.rating;
    }
    if (valA < valB) return direction === 'asc' ? -1 : 1;
    if (valA > valB) return direction === 'asc' ? 1 : -1;
    return 0;
  });
  return books;
}

function render() {
  const filteredBooks = getFilteredAndSortedBooks();

  // Update stats
  const totalBooks = myLibrary.length;
  const readBooks = myLibrary.filter(b => b.read).length;
  const totalPages = myLibrary.reduce((sum, b) => sum + b.pages, 0);
  const ratedBooks = myLibrary.filter(b => b.rating > 0);
  const avgRating = ratedBooks.length ? (ratedBooks.reduce((sum, b) => sum + b.rating, 0) / ratedBooks.length).toFixed(1) : '—';

  statTotal.textContent = totalBooks;
  statRead.textContent = readBooks;
  statPages.textContent = totalPages;
  statAvgRating.textContent = avgRating;

  // Render grid
  booksGrid.innerHTML = '';

  if (filteredBooks.length === 0) {
    booksGrid.innerHTML = `
      <div class="empty-state">
        <span class="icon">📖</span>
        <p>Your shelf is empty</p>
        <small>Click "+ New Book" to start your collection.</small>
      </div>
    `;
    return;
  }

  filteredBooks.forEach(book => {
    const card = document.createElement('div');
    card.className = 'book-card';
    card.setAttribute('data-id', book.id);

    // Book cover placeholder
    const cover = document.createElement('div');
    cover.className = 'book-cover';
    cover.textContent = '📕';

    const info = document.createElement('div');
    info.className = 'book-info';
    info.innerHTML = `
      <div class="book-title">${escapeHtml(book.title)}</div>
      <div class="book-author">by ${escapeHtml(book.author)}</div>
      <div class="book-meta">
        <span>📄 ${book.pages} p.</span>
        ${book.dateFinished ? `<span>📅 ${book.dateFinished}</span>` : ''}
      </div>
      ${book.tags.length ? `<div class="tags-container">${book.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      <div class="rating-display">${'★'.repeat(book.rating)}${'☆'.repeat(5 - book.rating)}</div>
      <div class="read-status ${book.read ? 'read' : 'unread'}">${book.read ? '✅ Read' : '📌 Unread'}</div>
      ${book.notes ? `<p style="font-size:0.8rem; color: var(--text-muted);">${escapeHtml(book.notes.substring(0, 60))}${book.notes.length > 60 ? '…' : ''}</p>` : ''}
    `;

    const actions = document.createElement('div');
    actions.className = 'card-actions';
    actions.innerHTML = `
      <button class="btn-secondary toggle-read-btn">${book.read ? 'Mark Unread' : 'Mark Read'}</button>
      <button class="btn-secondary edit-btn">✏️ Edit</button>
      <button class="btn-danger delete-btn">🗑️ Delete</button>
    `;

    card.appendChild(cover);
    card.appendChild(info);
    card.appendChild(actions);
    booksGrid.appendChild(card);

    // Event listeners
    card.querySelector('.toggle-read-btn').addEventListener('click', () => toggleReadStatus(book.id));
    card.querySelector('.edit-btn').addEventListener('click', () => openBookDialog(book));
    card.querySelector('.delete-btn').addEventListener('click', () => openConfirmDialog(book.id));
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ================== Event Listeners for Controls ==================
addBookBtn.addEventListener('click', () => openBookDialog(null));

exportBtn.addEventListener('click', () => {
  const dataStr = JSON.stringify(myLibrary, null, 2);
  const blob = new Blob([dataStr], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'my-library-backup.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Library exported!');
});

importFile.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target.result);
      if (!Array.isArray(data)) throw new Error('Invalid format');
      myLibrary = data.map(book => new Book(book.id, book.title, book.author, book.pages, book.read, book.rating, book.tags, book.isbn, book.dateStarted, book.dateFinished, book.notes));
      saveToStorage();
      render();
      showToast('Library imported successfully!');
    } catch (err) {
      showToast('Failed to import: invalid file.');
    }
  };
  reader.readAsText(file);
  importFile.value = ''; // allow re-import of same file
});

// Theme toggle
themeToggle.addEventListener('click', toggleTheme);

// Search
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  render();
});

// Sort
sortSelect.addEventListener('change', (e) => {
  currentSort = e.target.value;
  render();
});

// Filter buttons
filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

// ================== Initialisation ==================
loadTheme();
loadFromStorage();
render();