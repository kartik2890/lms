/**
 * Aurora Library System - Application Logic
 * Pure Vanilla JS demonstrating state management via localStorage
 */

// ==========================================
// CONSTANTS & STATE
// ==========================================
const STORAGE_KEY = 'aurora_lib_state';
const MAX_BORROW_LIMIT = 3;
const ADMIN_CRED = { username: 'admin', password: 'admin123' };

let state = {
    users: [], // Array of { id, username, password, borrowedBooks: [{ bookId, dueDate }] }
    books: [], // Array of { id, title, author, status: 'available'|'borrowed', borrowedBy: null|userId, dueDate: null|date }
    currentUser: null // null or { id, username, role: 'admin'|'user' }
};

// ==========================================
// INITIALIZATION & STORAGE
// ==========================================
function init() {
    initTheme();
    loadState();
    
    // Seed data if first time
    if (state.books.length === 0) {
        seedDummyData();
    }
    
    setupEventListeners();
    checkAuthStatus();
}

function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        state = JSON.parse(saved);
        
        // Migrate old user structures if necessary (defensive check)
        state.users = state.users.map(u => ({
            ...u,
            borrowedBooks: u.borrowedBooks || []
        }));
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function seedDummyData() {
    state.books = [
        { id: generateId(), title: "The Great Gatsby", author: "F. Scott Fitzgerald", category: 'Fiction', status: 'available', borrowedBy: null, dueDate: null },
        { id: generateId(), title: "1984", author: "George Orwell", category: 'Science', status: 'available', borrowedBy: null, dueDate: null },
        { id: generateId(), title: "To Kill a Mockingbird", author: "Harper Lee", category: 'Fiction', status: 'available', borrowedBy: null, dueDate: null },
        { id: generateId(), title: "Pride and Prejudice", author: "Jane Austen", category: 'Fiction', status: 'available', borrowedBy: null, dueDate: null },
        { id: generateId(), title: "Moby-Dick", author: "Herman Melville", category: 'Fiction', status: 'available', borrowedBy: null, dueDate: null }
    ];
    saveState();
}

function generateId() {
    return '_' + Math.random().toString(36).substr(2, 9);
}

// ==========================================
// THEME LOGIC
// ==========================================
function initTheme() {
    const savedTheme = localStorage.getItem('aurora_theme');
    if (savedTheme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    if (newTheme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    } else {
        document.documentElement.removeAttribute('data-theme');
    }
    
    localStorage.setItem('aurora_theme', newTheme);
    showToast(`Switched to ${newTheme} mode`, 'info');
}

// ==========================================
// UI UTILITIES
// ==========================================
function switchView(viewId) {
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active');
        v.classList.add('hidden'); // explicitly hide for transition logic if needed
    });
    
    const target = document.getElementById(viewId);
    if (target) {
        target.classList.remove('hidden');
        target.classList.add('active');
    }
}

function switchTab(containerClass, tabId) {
    const container = document.querySelector(`.${containerClass}`) || document.body;
    container.querySelectorAll('.tab-pane').forEach(t => t.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
}

let toastTimeout;
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==========================================
// DOM ELEMENTS & EVENT LISTENERS
// ==========================================
function setupEventListeners() {
    // Navigations
    document.getElementById('btn-goto-admin').addEventListener('click', () => switchView('admin-login-view'));
    document.getElementById('btn-goto-user').addEventListener('click', () => switchView('user-auth-view'));
    
    document.querySelectorAll('.back-btn').forEach(btn => {
        btn.addEventListener('click', (e) => switchView(e.target.dataset.target));
    });
    
    // Auth Toggles
    document.getElementById('toggle-user-login').addEventListener('click', (e) => {
        e.target.classList.add('active');
        document.getElementById('toggle-user-signup').classList.remove('active');
        document.getElementById('user-login-form').classList.remove('hidden');
        document.getElementById('user-signup-form').classList.add('hidden');
    });
    
    document.getElementById('toggle-user-signup').addEventListener('click', (e) => {
        e.target.classList.add('active');
        document.getElementById('toggle-user-login').classList.remove('active');
        document.getElementById('user-signup-form').classList.remove('hidden');
        document.getElementById('user-login-form').classList.add('hidden');
    });

    // Forms
    document.getElementById('admin-login-form').addEventListener('submit', handleAdminLogin);
    document.getElementById('user-login-form').addEventListener('submit', handleUserLogin);
    document.getElementById('user-signup-form').addEventListener('submit', handleUserSignup);
    
    // Logout
    document.querySelectorAll('.logout-btn').forEach(btn => {
        btn.addEventListener('click', handleLogout);
    });

    // Theme Toggle
    document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);

    // Dashboard Tabs
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const target = e.target;
            target.closest('.sidebar-nav').querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            target.classList.add('active');
            
            // Re-render specific tab contents before switching
            const tabId = target.dataset.tab;
            if (tabId === 'admin-tab-overview') renderAdminDashboard();
            if (tabId === 'admin-tab-books') renderAdminBooks();
            if (tabId === 'admin-tab-borrowed') renderAdminBorrowed();
            if (tabId === 'user-tab-available') renderUserAvailableBooks();
            if (tabId === 'user-tab-mybooks') renderUserMyBooks();
            
            // Switch DOM display
            const allPanes = target.closest('.dashboard-view').querySelectorAll('.tab-pane');
            allPanes.forEach(p => p.classList.remove('active', 'hidden'));
            allPanes.forEach(p => {
                if (p.id !== tabId) p.classList.add('hidden');
            });
            document.getElementById(tabId).classList.add('active');
            document.getElementById(tabId).classList.remove('hidden');
        });
    });

    // Admin Modals & Search
    document.getElementById('btn-add-book-modal').addEventListener('click', () => openBookModal());
    document.getElementById('close-book-modal').addEventListener('click', closeBookModal);
    document.getElementById('cancel-book-btn').addEventListener('click', closeBookModal);
    document.getElementById('book-form').addEventListener('submit', handleSaveBook);
    
    const renderAdminFiltered = () => renderAdminBooks(
        document.getElementById('admin-search-books').value, 
        document.getElementById('admin-category-filter').value
    );
    document.getElementById('admin-search-books').addEventListener('input', renderAdminFiltered);
    document.getElementById('admin-category-filter').addEventListener('change', renderAdminFiltered);

    // User Modals & Search
    const renderUserFiltered = () => renderUserAvailableBooks(
        document.getElementById('user-search-books').value,
        document.getElementById('user-category-filter').value
    );
    document.getElementById('user-search-books').addEventListener('input', renderUserFiltered);
    document.getElementById('user-category-filter').addEventListener('change', renderUserFiltered);
    
    document.getElementById('close-borrow-modal').addEventListener('click', closeBorrowModal);
    document.getElementById('cancel-borrow-btn').addEventListener('click', closeBorrowModal);
    document.getElementById('borrow-form').addEventListener('submit', handleBorrowConfirm);
}

// ==========================================
// AUTHENTICATION LOGIC
// ==========================================
function checkAuthStatus() {
    if (state.currentUser) {
        if (state.currentUser.role === 'admin') {
            switchView('admin-dashboard-view');
            renderAdminDashboard();
        } else {
            switchView('user-dashboard-view');
            renderUserDashboard();
        }
    } else {
        switchView('landing-view');
    }
}

function handleAdminLogin(e) {
    e.preventDefault();
    const u = document.getElementById('admin-username').value;
    const p = document.getElementById('admin-password').value;
    
    if (u === ADMIN_CRED.username && p === ADMIN_CRED.password) {
        state.currentUser = { id: 'admin', username: 'Admin', role: 'admin' };
        saveState();
        showToast('Admin logged in success', 'success');
        document.getElementById('admin-login-form').reset();
        checkAuthStatus();
    } else {
        showToast('Invalid admin credentials', 'error');
    }
}

function handleUserSignup(e) {
    e.preventDefault();
    const u = document.getElementById('user-signup-username').value;
    const p = document.getElementById('user-signup-password').value;
    
    if (state.users.some(user => user.username === u)) {
        showToast('Username already exists', 'error');
        return;
    }
    
    const newUser = {
        id: generateId(),
        username: u,
        password: p,
        borrowedBooks: []
    };
    
    state.users.push(newUser);
    saveState();
    showToast('Account created! Please sign in.', 'success');
    document.getElementById('toggle-user-login').click(); // Switch to login
}

function handleUserLogin(e) {
    e.preventDefault();
    const u = document.getElementById('user-login-username').value;
    const p = document.getElementById('user-login-password').value;
    
    const user = state.users.find(user => user.username === u && user.password === p);
    
    if (user) {
        state.currentUser = { id: user.id, username: user.username, role: 'user' };
        saveState();
        showToast(`Welcome back, ${user.username}`, 'success');
        document.getElementById('user-login-form').reset();
        checkAuthStatus();
    } else {
        showToast('Invalid username or password', 'error');
    }
}

function handleLogout() {
    state.currentUser = null;
    saveState();
    showToast('Logged out successfully', 'info');
    checkAuthStatus();
}

// ==========================================
// ADMIN DASHBOARD LOGIC
// ==========================================
function renderAdminDashboard() {
    const total = state.books.length;
    const borrowed = state.books.filter(b => b.status === 'borrowed').length;
    const available = total - borrowed;
    
    document.getElementById('stat-total-books').textContent = total;
    document.getElementById('stat-available-books').textContent = available;
    document.getElementById('stat-borrowed-books').textContent = borrowed;
}

function renderAdminBooks(filterText = '', filterCategory = '') {
    const tbody = document.getElementById('admin-books-tbody');
    tbody.innerHTML = '';
    
    const filtered = state.books.filter(b => {
        const matchesText = b.title.toLowerCase().includes(filterText.toLowerCase()) || 
                            b.author.toLowerCase().includes(filterText.toLowerCase());
        const matchesCategory = filterCategory === '' || b.category === filterCategory;
        return matchesText && matchesCategory;
    });
    
    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No books found.</td></tr>`;
        return;
    }
    
    filtered.forEach(book => {
        const tr = document.createElement('tr');
        const isBorrowed = book.status === 'borrowed';
        
        tr.innerHTML = `
            <td><strong>${book.title}</strong></td>
            <td>${book.author}</td>
            <td><span class="badge" style="background:rgba(255,255,255,0.1);color:var(--text-main);">${book.category || 'Fiction'}</span></td>
            <td><span class="book-status ${isBorrowed ? 'status-borrowed' : 'status-available'}">${isBorrowed ? 'Borrowed' : 'Available'}</span></td>
            <td>
                <div class="flex gap-2">
                    <button class="btn btn-outline edit-book-btn" data-id="${book.id}">Edit</button>
                    ${!isBorrowed ? `<button class="btn btn-danger delete-book-btn" data-id="${book.id}">Del</button>` : `<span class="text-xs text-muted">In use</span>`}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    // Attach dynamically created listeners
    document.querySelectorAll('.edit-book-btn').forEach(btn => {
        btn.addEventListener('click', (e) => openBookModal(e.target.dataset.id));
    });
    
    document.querySelectorAll('.delete-book-btn').forEach(btn => {
        btn.addEventListener('click', (e) => confirmDeleteBook(e.target.dataset.id));
    });
}

function renderAdminBorrowed() {
    const tbody = document.getElementById('admin-borrowed-tbody');
    tbody.innerHTML = '';
    
    const borrowedBooks = state.books.filter(b => b.status === 'borrowed');
    
    if (borrowedBooks.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No books currently borrowed.</td></tr>`;
        return;
    }
    
    borrowedBooks.forEach(book => {
        const user = state.users.find(u => u.id === book.borrowedBy);
        const username = user ? user.username : 'Unknown';
        
        // Calculate status dynamically (Overdue vs Normal)
        const due = new Date(book.dueDate);
        const now = new Date();
        const isOverdue = now > due;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${book.title}</strong><br><span class="text-xs text-muted">ID: ${book.id}</span></td>
            <td>${username}</td>
            <td>${new Date(book.dueDate).toLocaleDateString()}</td>
            <td>
                ${isOverdue ? '<span class="badge" style="background:var(--danger);color:white;">Overdue</span>' : '<span class="book-status status-borrowed">Active</span>'}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openBookModal(bookId = null) {
    const form = document.getElementById('book-form');
    form.reset();
    document.getElementById('book-form-id').value = '';
    
    if (bookId) {
        const book = state.books.find(b => b.id === bookId);
        if (book) {
            document.getElementById('book-modal-title').textContent = 'Edit Book';
            document.getElementById('book-form-id').value = book.id;
            document.getElementById('book-title').value = book.title;
            document.getElementById('book-author').value = book.author;
            document.getElementById('book-category').value = book.category || 'Fiction';
        }
    } else {
        document.getElementById('book-modal-title').textContent = 'Add New Book';
    }
    
    document.getElementById('book-modal').classList.remove('hidden');
}

function closeBookModal() {
    document.getElementById('book-modal').classList.add('hidden');
}

function handleSaveBook(e) {
    e.preventDefault();
    const id = document.getElementById('book-form-id').value;
    const title = document.getElementById('book-title').value.trim();
    const author = document.getElementById('book-author').value.trim();
    const category = document.getElementById('book-category').value;
    
    if (id) {
        // Edit existing
        const bookIndex = state.books.findIndex(b => b.id === id);
        if (bookIndex > -1) {
            state.books[bookIndex].title = title;
            state.books[bookIndex].author = author;
            state.books[bookIndex].category = category;
            showToast('Book updated', 'success');
        }
    } else {
        // Add new
        state.books.push({
            id: generateId(),
            title,
            author,
            category,
            status: 'available',
            borrowedBy: null,
            dueDate: null
        });
        showToast('Book added successfully', 'success');
    }
    
    saveState();
    closeBookModal();
    renderAdminBooks(
        document.getElementById('admin-search-books').value,
        document.getElementById('admin-category-filter').value
    );
    renderAdminDashboard(); // Update stats
}

function confirmDeleteBook(bookId) {
    if(confirm('Are you sure you want to delete this book?')) {
        state.books = state.books.filter(b => b.id !== bookId);
        saveState();
        showToast('Book deleted', 'info');
        renderAdminBooks(
            document.getElementById('admin-search-books').value,
            document.getElementById('admin-category-filter').value
        );
        renderAdminDashboard();
    }
}

// ==========================================
// USER DASHBOARD LOGIC
// ==========================================
function renderUserDashboard() {
    document.getElementById('current-username-display').textContent = state.currentUser.username;
    updateUserBorrowCount();
    renderUserAvailableBooks();
    
    // Clear tabs context
    document.querySelector('#user-search-books').value = '';
    document.querySelector('#user-category-filter').value = '';
    renderUserAvailableBooks();
}

function updateUserBorrowCount() {
    const activeUser = state.users.find(u => u.id === state.currentUser.id);
    if (!activeUser) return;
    
    const count = activeUser.borrowedBooks.length;
    const badge = document.getElementById('user-borrow-count');
    badge.textContent = `${count} / ${MAX_BORROW_LIMIT} Borrowed`;
    
    if (count >= MAX_BORROW_LIMIT) {
        badge.style.color = "var(--danger)";
        badge.style.background = "rgba(239, 68, 68, 0.2)";
    } else {
        badge.style.color = "var(--primary)";
        badge.style.background = "rgba(139, 92, 246, 0.2)";
    }
}

function renderUserAvailableBooks(filterText = '', filterCategory = '') {
    const grid = document.getElementById('user-books-grid');
    grid.innerHTML = '';
    
    const availableBooks = state.books.filter(b => b.status === 'available');
    const filtered = availableBooks.filter(b => {
        const matchesText = b.title.toLowerCase().includes(filterText.toLowerCase()) || 
                            b.author.toLowerCase().includes(filterText.toLowerCase());
        const matchesCategory = filterCategory === '' || b.category === filterCategory;
        return matchesText && matchesCategory;
    });
    
    if (filtered.length === 0) {
        grid.innerHTML = `<p class="text-muted col-span-full">No available books match your search.</p>`;
        return;
    }
    
    filtered.forEach(book => {
        const div = document.createElement('div');
        div.className = 'book-card';
        div.innerHTML = `
            <div class="book-cover-placeholder">📚</div>
            <div class="book-info">
                <h4 class="book-title">${book.title}</h4>
                <p class="book-author">by ${book.author}</p>
                <div style="margin-bottom: 8px;">
                    <span class="badge text-xs" style="background:rgba(255,255,255,0.1);color:var(--text-main);">${book.category || 'N/A'}</span>
                </div>
                <span class="book-status status-available">Available</span>
            </div>
            <button class="btn btn-primary btn-full mt-2 borrow-intent-btn" data-id="${book.id}">Borrow Book</button>
        `;
        grid.appendChild(div);
    });
    
    document.querySelectorAll('.borrow-intent-btn').forEach(btn => {
        btn.addEventListener('click', (e) => initiateBorrow(e.target.dataset.id));
    });
}

function initiateBorrow(bookId) {
    const activeUser = state.users.find(u => u.id === state.currentUser.id);
    
    if (activeUser.borrowedBooks.length >= MAX_BORROW_LIMIT) {
        showToast(`You have reached the maximum limit of ${MAX_BORROW_LIMIT} books.`, 'error');
        return;
    }
    
    const book = state.books.find(b => b.id === bookId);
    if (!book || book.status !== 'available') {
        showToast('This book is no longer available.', 'error');
        return;
    }
    
    document.getElementById('borrow-book-id').value = bookId;
    document.getElementById('borrow-book-title-display').textContent = book.title;
    
    // Set min date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('borrow-due-date').min = tomorrow.toISOString().split('T')[0];
    document.getElementById('borrow-due-date').value = '';
    
    document.getElementById('borrow-modal').classList.remove('hidden');
}

function closeBorrowModal() {
    document.getElementById('borrow-modal').classList.add('hidden');
}

function handleBorrowConfirm(e) {
    e.preventDefault();
    
    const bookId = document.getElementById('borrow-book-id').value;
    const dueDateStr = document.getElementById('borrow-due-date').value;
    
    if (!dueDateStr) {
        showToast('Please select a due date', 'error');
        return;
    }
    
    const bookIndex = state.books.findIndex(b => b.id === bookId);
    if (bookIndex === -1 || state.books[bookIndex].status !== 'available') {
        showToast('Book unaivalable', 'error');
        closeBorrowModal();
        return;
    }
    
    // Update global book state
    state.books[bookIndex].status = 'borrowed';
    state.books[bookIndex].borrowedBy = state.currentUser.id;
    state.books[bookIndex].dueDate = dueDateStr;
    
    // Update user state
    const userIndex = state.users.findIndex(u => u.id === state.currentUser.id);
    state.users[userIndex].borrowedBooks.push({
        bookId: bookId,
        dueDate: dueDateStr
    });
    
    saveState();
    closeBorrowModal();
    showToast('Book borrowed successfully!', 'success');
    
    updateUserBorrowCount();
    
    // If we are currently on the 'My Books' tab, re-render it, otherwise re-render available
    renderUserAvailableBooks(
        document.getElementById('user-search-books').value,
        document.getElementById('user-category-filter').value
    );
    renderUserMyBooks(); // keep sync
}

function renderUserMyBooks() {
    const grid = document.getElementById('user-mybooks-grid');
    grid.innerHTML = '';
    
    const alertsContainer = document.getElementById('deadline-alerts');
    alertsContainer.innerHTML = '';
    
    const activeUser = state.users.find(u => u.id === state.currentUser.id);
    const borrowed = activeUser.borrowedBooks;
    
    if (borrowed.length === 0) {
        grid.innerHTML = `<p class="text-muted col-span-full">You haven't borrowed any books yet.</p>`;
        return;
    }
    
    const today = new Date();
    today.setHours(0,0,0,0);
    
    borrowed.forEach(record => {
        const book = state.books.find(b => b.id === record.bookId);
        if (!book) return; // defensive against deleted books while borrowed (should not happen in ideal system but good practice)
        
        const dueDate = new Date(record.dueDate);
        const timeDiff = dueDate.getTime() - today.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
        
        // Notification Alert logic (due in 2 days or overdue)
        if (daysDiff < 0) {
            alertsContainer.innerHTML += `
                <div class="alert mb-2">
                    <span class="alert-icon">⚠️</span>
                    <div>
                        <strong>Overdue!</strong> "${book.title}" was due on ${dueDate.toLocaleDateString()}. Please return it ASAP.
                    </div>
                </div>
            `;
        } else if (daysDiff <= 2) {
            alertsContainer.innerHTML += `
                <div class="alert mb-2" style="background:rgba(245, 158, 11, 0.1); border-left-color: #f59e0b;">
                    <span class="alert-icon">⏳</span>
                    <div>
                        <strong>Reminder:</strong> "${book.title}" is due in ${daysDiff === 0 ? 'today' : daysDiff + ' days'}.
                    </div>
                </div>
            `;
        }
        
        const div = document.createElement('div');
        div.className = 'book-card';
        div.innerHTML = `
            <div class="book-info">
                <h4 class="book-title">${book.title}</h4>
                <p class="book-author">by ${book.author}</p>
                <div style="margin-bottom: 8px;">
                    <span class="badge text-xs" style="background:rgba(255,255,255,0.1);color:var(--text-main);">${book.category || 'N/A'}</span>
                </div>
                <div class="mt-4 mb-4">
                    <p class="text-xs text-muted mb-1">Due Date</p>
                    <p class="font-semibold ${daysDiff < 0 ? 'text-danger' : ''}">${dueDate.toLocaleDateString()}</p>
                </div>
            </div>
            <button class="btn btn-outline btn-full mt-2 return-book-btn" data-id="${book.id}">Return Book</button>
        `;
        grid.appendChild(div);
    });
    
    document.querySelectorAll('.return-book-btn').forEach(btn => {
        btn.addEventListener('click', (e) => returnBook(e.target.dataset.id));
    });
}

function returnBook(bookId) {
    if(!confirm("Are you sure you want to return this book?")) return;
    
    // Update global book state
    const bookIndex = state.books.findIndex(b => b.id === bookId);
    if(bookIndex > -1){
        state.books[bookIndex].status = 'available';
        state.books[bookIndex].borrowedBy = null;
        state.books[bookIndex].dueDate = null;
    }
    
    // Update user state
    const userIndex = state.users.findIndex(u => u.id === state.currentUser.id);
    if(userIndex > -1){
        state.users[userIndex].borrowedBooks = state.users[userIndex].borrowedBooks.filter(r => r.bookId !== bookId);
    }
    
    saveState();
    showToast('Book returned successfully!', 'success');
    
    updateUserBorrowCount();
    renderUserMyBooks();
    renderUserAvailableBooks(
        document.getElementById('user-search-books').value,
        document.getElementById('user-category-filter').value
    ); // keep sync
}

// Bootstrap
document.addEventListener('DOMContentLoaded', init);
