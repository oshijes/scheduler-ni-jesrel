// ======================
// Firebase Initialization
// ======================
const firebaseConfig = {
  apiKey: "AIzaSyChgOkhJEP9iVi-PvLoBcGzyfUiyKNfQaw",
  authDomain: "scheduler-ni-jesrel.firebaseapp.com",
  projectId: "scheduler-ni-jesrel",
  storageBucket: "scheduler-ni-jesrel.firebasestorage.app",
  messagingSenderId: "865543576450",
  appId: "1:865543576450:web:8969dd822f833f05d24d9b",
  measurementId: "G-CGNJ4J6WT3"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ======================
// DOM Elements
// ======================
const currentDateElement = document.getElementById('current-date');
const navItems = document.querySelectorAll('.nav-item');
const tabContents = document.querySelectorAll('.tab-content');
const calendarDates = document.getElementById('calendar-dates');
const currentMonthYear = document.getElementById('current-month-year');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const itemForm = document.getElementById('item-form');
const closeModal = document.querySelector('.close');
const cancelBtn = document.querySelector('.cancel-btn');
const addButtons = document.querySelectorAll('.add-btn');

// Current date and calendar state
let currentDate = new Date();
let currentViewDate = new Date();
let currentActiveTab = 'calendar';

// All items will come from Firestore
let items = [];

// Initialize the application
function init() {
    displayCurrentDate();
    setupEventListeners();
    subscribeToItems(); // start real-time sync
    renderCalendar();   // initial render (empty; will refresh when Firestore updates)
}

// Display current date in header
function displayCurrentDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDateElement.textContent = currentDate.toLocaleDateString('en-US', options);
}

// Set up event listeners
function setupEventListeners() {
    // Navigation
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const tabId = item.getAttribute('data-tab');
            switchTab(tabId);
        });
    });

    // Calendar controls
    prevMonthBtn.addEventListener('click', () => {
        currentViewDate.setMonth(currentViewDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentViewDate.setMonth(currentViewDate.getMonth() + 1);
        renderCalendar();
    });

    // Modal controls
    closeModal.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    cancelBtn.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    // Add buttons
    addButtons.forEach(button => {
        button.addEventListener('click', () => {
            const category = button.id.replace('add-', '').replace('-btn', '');
            openAddModal(category);
        });
    });

    // Form submission (for adding NEW items)
    itemForm.addEventListener('submit', handleFormSubmit);

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
}

// Switch between tabs
function switchTab(tabId) {
    // Update active nav item
    navItems.forEach(item => {
        if (item.getAttribute('data-tab') === tabId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Update active tab content
    tabContents.forEach(tab => {
        if (tab.id === tabId) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });

    currentActiveTab = tabId;

    // Re-render calendar when switching back
    if (tabId === 'calendar') {
        renderCalendar();
    }
}

// Real-time subscription to Firestore
function subscribeToItems() {
    db.collection('items')
        .orderBy('createdAt', 'asc')
        .onSnapshot(
            (snapshot) => {
                items = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                renderAllLists();
                if (currentActiveTab === 'calendar') {
                    renderCalendar();
                }
            },
            (error) => {
                console.error('Error listening to Firestore items:', error);
            }
        );
}

// Render calendar
function renderCalendar() {
    const year = currentViewDate.getFullYear();
    const month = currentViewDate.getMonth();

    // Update month and year display
    currentMonthYear.textContent = currentViewDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long'
    });

    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();

    // Clear previous calendar
    calendarDates.innerHTML = '';

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.classList.add('calendar-date', 'other-month');
        calendarDates.appendChild(emptyCell);
    }

    // Add cells for each day of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dateCell = document.createElement('div');
        dateCell.classList.add('calendar-date');

        // Check if this is today
        const today = new Date();
        if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            dateCell.classList.add('today');
        }

        const dateNumber = document.createElement('div');
        dateNumber.classList.add('date-number');
        dateNumber.textContent = day;
        dateCell.appendChild(dateNumber);

        const eventsContainer = document.createElement('div');
        eventsContainer.classList.add('calendar-events');

        // Add events for this date
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayItems = items.filter(item => item.date === dateStr);

        dayItems.forEach(item => {
            const event = document.createElement('div');
            event.classList.add('calendar-event', `category-${item.category}`);
            event.textContent = item.title;
            eventsContainer.appendChild(event);
        });

        dateCell.appendChild(eventsContainer);
        calendarDates.appendChild(dateCell);
    }
}

// Open add item modal
function openAddModal(category) {
    modalTitle.textContent = `Add ${formatCategoryName(category)}`;
    document.getElementById('item-category').value = category;

    // Set default date to today
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    document.getElementById('item-date').value = dateStr;

    // Clear form
    document.getElementById('item-title').value = '';
    document.getElementById('item-description').value = '';
    document.getElementById('item-time').value = '';
    document.getElementById('item-priority').value = 'medium';

    modal.classList.add('active');
}

// Format category name for display
function formatCategoryName(category) {
    return category.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
}

// Handle form submission (ADD new item to Firestore)
function handleFormSubmit(e) {
    e.preventDefault();

    const title = document.getElementById('item-title').value;
    const description = document.getElementById('item-description').value;
    const date = document.getElementById('item-date').value;
    const time = document.getElementById('item-time').value;
    const category = document.getElementById('item-category').value;
    const priority = document.getElementById('item-priority').value;

    const newItem = {
        title,
        description,
        date,
        time,
        category,
        priority,
        completed: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    db.collection('items')
        .add(newItem)
        .then(() => {
            // UI will update via onSnapshot
            modal.classList.remove('active');
            itemForm.reset();
        })
        .catch(err => {
            console.error('Error adding item to Firestore:', err);
        });
}

// Render all lists
function renderAllLists() {
    renderList('schedule', items.filter(item => item.category === 'schedule'));
    renderList('todo', items.filter(item => item.category === 'todo'));
    renderList('calls', items.filter(item => item.category === 'calls'));
    renderList('followup', items.filter(item => item.category === 'followup'));
    renderList('emails', items.filter(item => item.category === 'emails'));
    renderList('meetings', items.filter(item => item.category === 'meetings'));
    renderList('reminders', items.filter(item => item.category === 'reminders'));
    renderList('notes', items.filter(item => item.category === 'notes'));
}

// Render a specific list
function renderList(listId, listItems) {
    const listElement = document.getElementById(`${listId}-list`);

    if (!listElement) return;

    listElement.innerHTML = '';

    if (listItems.length === 0) {
        const emptyMessage = document.createElement('div');
        emptyMessage.classList.add('empty-message');
        emptyMessage.textContent = `No ${formatCategoryName(listId)} items yet.`;
        listElement.appendChild(emptyMessage);
        return;
    }

    listItems.forEach(item => {
        const listItem = document.createElement('div');
        listItem.classList.add('list-item', `priority-${item.priority}`);
        if (item.completed) {
            listItem.classList.add('completed');
        }

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.classList.add('item-checkbox');
        checkbox.checked = !!item.completed;
        checkbox.addEventListener('change', () => toggleItemCompleted(item.id));

        const itemContent = document.createElement('div');
        itemContent.classList.add('item-content');

        const itemTitle = document.createElement('div');
        itemTitle.classList.add('item-title');
        itemTitle.textContent = item.title;

        const itemMeta = document.createElement('div');
        itemMeta.classList.add('item-meta');

        if (item.date) {
            const dateElement = document.createElement('span');
            dateElement.classList.add('item-date');
            dateElement.textContent = formatDate(item.date);
            itemMeta.appendChild(dateElement);
        }

        if (item.time) {
            const timeElement = document.createElement('span');
            timeElement.classList.add('item-time');
            timeElement.textContent = formatTime(item.time);
            itemMeta.appendChild(timeElement);
        }

        const priorityElement = document.createElement('span');
        priorityElement.classList.add('item-priority');
        priorityElement.textContent = `Priority: ${item.priority}`;
        itemMeta.appendChild(priorityElement);

        const itemDescription = document.createElement('div');
        itemDescription.classList.add('item-description');
        itemDescription.textContent = item.description;

        const itemActions = document.createElement('div');
        itemActions.classList.add('item-actions');

        const editButton = document.createElement('button');
        editButton.innerHTML = '<i class="fas fa-edit"></i>';
        editButton.title = 'Edit';
        editButton.addEventListener('click', () => editItem(item.id));

        const deleteButton = document.createElement('button');
        deleteButton.innerHTML = '<i class="fas fa-trash"></i>';
        deleteButton.title = 'Delete';
        deleteButton.addEventListener('click', () => deleteItem(item.id));

        itemActions.appendChild(editButton);
        itemActions.appendChild(deleteButton);

        itemContent.appendChild(itemTitle);
        itemContent.appendChild(itemMeta);
        itemContent.appendChild(itemDescription);

        listItem.appendChild(checkbox);
        listItem.appendChild(itemContent);
        listItem.appendChild(itemActions);

        listElement.appendChild(listItem);
    });
}

// Toggle item completed status (Firestore)
function toggleItemCompleted(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;

    db.collection('items')
        .doc(itemId)
        .update({ completed: !item.completed })
        .catch(err => {
            console.error('Error updating completed status:', err);
        });
}

// Edit item (Firestore)
function editItem(itemId) {
    const item = items.find(item => item.id === itemId);
    if (!item) return;

    modalTitle.textContent = `Edit ${formatCategoryName(item.category)}`;

    document.getElementById('item-title').value = item.title || '';
    document.getElementById('item-description').value = item.description || '';
    document.getElementById('item-date').value = item.date || '';
    document.getElementById('item-time').value = item.time || '';
    document.getElementById('item-category').value = item.category || 'schedule';
    document.getElementById('item-priority').value = item.priority || 'medium';

    modal.classList.add('active');

    // Temporarily override submit handler for editing this specific item
    const originalSubmitHandler = itemForm.onsubmit;

    itemForm.onsubmit = function (e) {
        e.preventDefault();

        const title = document.getElementById('item-title').value;
        const description = document.getElementById('item-description').value;
        const date = document.getElementById('item-date').value;
        const time = document.getElementById('item-time').value;
        const category = document.getElementById('item-category').value;
        const priority = document.getElementById('item-priority').value;

        db.collection('items')
            .doc(itemId)
            .update({
                title,
                description,
                date,
                time,
                category,
                priority
            })
            .then(() => {
                modal.classList.remove('active');
                itemForm.reset();
                itemForm.onsubmit = originalSubmitHandler || handleFormSubmit;
            })
            .catch(err => {
                console.error('Error updating item:', err);
            });
    };
}

// Delete item (Firestore)
function deleteItem(itemId) {
    if (confirm('Are you sure you want to delete this item?')) {
        db.collection('items')
            .doc(itemId)
            .delete()
            .catch(err => {
                console.error('Error deleting item:', err);
            });
    }
}

// Format date for display
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Format time for display
function formatTime(timeStr) {
    if (!timeStr) return '';

    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;

    return `${displayHour}:${minutes} ${ampm}`;
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', init);
