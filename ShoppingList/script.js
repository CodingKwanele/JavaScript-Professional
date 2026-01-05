'use strict';

// Select page elements
const input = document.getElementById('new-item');
const addButton = document.getElementById('add-item');
const output = document.getElementById('output');
const taskCount = document.getElementById('task-count');
const notesButton = document.getElementById('notes-button');
const notesSection = document.getElementById('notes-section');
const downloadNotesButton = document.getElementById('download-notes');

// Create tasks array from localStorage or initialize to empty array
let tasks = JSON.parse(localStorage.getItem('tasklist')) || [];

// Function to build task items and display them
function buildTaskItem(task, index) {
  const li = document.createElement('li');
  li.setAttribute('draggable', true);
  li.setAttribute('data-index', index);

  const textInput = document.createElement('input');
  textInput.type = 'text';
  textInput.value = task.name;
  textInput.readOnly = true;
  if (task.completed) {
    li.classList.add('ready');
  }

  const editButton = document.createElement('button');
  editButton.innerHTML = '<i class="fas fa-edit"></i>';
  editButton.addEventListener('click', (e) => {
    e.stopPropagation();
    textInput.readOnly = !textInput.readOnly;
    if (textInput.readOnly) {
      task.name = textInput.value;
      saveTasks();
      editButton.innerHTML = '<i class="fas fa-edit"></i>';
    } else {
      editButton.innerHTML = '<i class="fas fa-save"></i>';
    }
  });

  const removeButton = document.createElement('button');
  removeButton.innerHTML = '<i class="fas fa-times"></i>';
  removeButton.addEventListener('click', (e) => {
    e.stopPropagation();
    removeTask(index);
  });

  li.appendChild(textInput);
  li.appendChild(editButton);
  li.appendChild(removeButton);

  li.addEventListener('click', () => {
    if (textInput.readOnly) {
      li.classList.toggle('ready');
      task.completed = !task.completed;
      saveTasks();
      updateTaskCount();
    }
  });

  output.appendChild(li);

  // Add drag and drop event listeners
  li.addEventListener('dragstart', handleDragStart);
  li.addEventListener('dragover', handleDragOver);
  li.addEventListener('drop', handleDrop);
  li.addEventListener('dragend', handleDragEnd);
}

// Function to save tasks to localStorage
function saveTasks() {
  localStorage.setItem('tasklist', JSON.stringify(tasks));
}

// Function to remove task
function removeTask(index) {
  tasks.splice(index, 1);
  saveTasks();
  renderTasks();
  updateTaskCount();
}

// Function to render tasks
function renderTasks() {
  output.innerHTML = '';
  tasks.forEach((task, index) => buildTaskItem(task, index));
  updateTaskCount();
}

// Function to update task count
function updateTaskCount() {
  const remainingTasks = tasks.filter(task => !task.completed).length;
  taskCount.textContent = `${remainingTasks} ${remainingTasks === 1 ? 'task' : 'tasks'} remaining`;
}

// Initial population of the list from localStorage
renderTasks();

// Add event listener to the Add button
addButton.addEventListener('click', () => {
  const taskName = input.value.trim();
  if (taskName) {
    const task = { name: taskName, completed: false };
    tasks.push(task);
    buildTaskItem(task, tasks.length - 1);
    saveTasks();
    input.value = '';
    updateTaskCount();
  } else {
    alert("Please enter a task.");
  }
});

// Toggle notes section visibility
notesButton.addEventListener('click', () => {
  notesSection.style.display = notesSection.style.display === 'none' ? 'block' : 'none';
});

// Download notes as PDF
downloadNotesButton.addEventListener('click', () => {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  doc.text("Local Storage Notes", 10, 10);
  doc.text("Local storage allows web applications to store data locally within the user's browser. It provides a way to store key-value pairs that persist even after the browser is closed. This is different from cookies, which need to be sent with every HTTP request.", 10, 20, { maxWidth: 180 });
  doc.text("Key methods of the localStorage object include:", 10, 60);
  doc.text("- setItem(key, value): Stores a value associated with a key.", 10, 70);
  doc.text("- getItem(key): Retrieves the value associated with a key.", 10, 80);
  doc.text("- removeItem(key): Removes the key-value pair associated with the key.", 10, 90);
  doc.text("- clear(): Clears all key-value pairs from local storage.", 10, 100);
  doc.text("- key(index): Retrieves the key at the specified index.", 10, 110);

  doc.save("Local_Storage_Notes.pdf");
});

// Drag and Drop Functions
let dragSrcEl = null;

function handleDragStart(e) {
  dragSrcEl = this;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/html', this.innerHTML);
  this.classList.add('dragging');
}

function handleDragOver(e) {
  if (e.preventDefault) {
    e.preventDefault();
  }
  e.dataTransfer.dropEffect = 'move';
  return false;
}

function handleDrop(e) {
  if (e.stopPropagation) {
    e.stopPropagation();
  }
  if (dragSrcEl !== this) {
    dragSrcEl.innerHTML = this.innerHTML;
    this.innerHTML = e.dataTransfer.getData('text/html');

    // Update tasks array based on new order
    const dragSrcIndex = dragSrcEl.getAttribute('data-index');
    const dropTargetIndex = this.getAttribute('data-index');
    [tasks[dragSrcIndex], tasks[dropTargetIndex]] = [tasks[dropTargetIndex], tasks[dragSrcIndex]];
    saveTasks();
    renderTasks();
  }
  return false;
}

function handleDragEnd() {
  this.classList.remove('dragging');
  Array.from(output.children).forEach((item) => {
    item.classList.remove('over');
  });
}

output.addEventListener('dragenter', (e) => {
  if (e.target.classList.contains('dragging')) return;
  e.target.classList.add('over');
});

output.addEventListener('dragleave', (e) => {
  e.target.classList.remove('over');
});
