(() => {
  'use strict';

  const STORAGE_KEY = 'taskflow.tasks.v1';
  const list = document.getElementById('task-list');
  const form = document.getElementById('task-form');
  const titleInput = document.getElementById('task-title');
  const descriptionInput = document.getElementById('task-description');
  const dueInput = document.getElementById('task-due');
  const priorityInput = document.getElementById('task-priority');
  const errorMessage = document.getElementById('form-error');
  let tasks = loadTasks();
  let currentFilter = 'all';
  let editingId = null;

  function loadTasks() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(stored)) return [];
      return stored.filter(task => task && typeof task.id === 'string' && typeof task.title === 'string')
        .map(task => ({ id: task.id, title: task.title.slice(0, 100), description: typeof task.description === 'string' ? task.description.slice(0, 500) : '', dueDate: typeof task.dueDate === 'string' ? task.dueDate : '', priority: ['high', 'medium', 'low'].includes(task.priority) ? task.priority : 'medium', completed: Boolean(task.completed), createdAt: Number(task.createdAt) || Date.now() }));
    } catch (error) { return []; }
  }

  function saveTasks() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
    catch (error) { errorMessage.textContent = 'Your browser could not save changes. Check available storage and try again.'; }
  }

  function safeDate(value) {
    if (!value) return null;
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatDate(value) {
    const date = safeDate(value);
    return date ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) : '';
  }

  function isOverdue(task) {
    const due = safeDate(task.dueDate);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return due && due < today && !task.completed;
  }

  function filteredTasks() {
    const result = tasks.filter(task => {
      if (currentFilter === 'active') return !task.completed;
      if (currentFilter === 'completed') return task.completed;
      if (currentFilter === 'high') return task.priority === 'high';
      return true;
    });
    return result.sort((a, b) => b.createdAt - a.createdAt);
  }

  function createTaskCard(task, index) {
    const card = document.createElement('article');
    card.className = `task-card${task.completed ? ' completed' : ''}`;
    card.style.animationDelay = `${Math.min(index, 8) * 35}ms`;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox'; checkbox.className = 'task-check'; checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `${task.completed ? 'Mark' : 'Mark'} ${task.title} ${task.completed ? 'active' : 'completed'}`);
    checkbox.addEventListener('change', () => { task.completed = checkbox.checked; saveTasks(); render(); });
    const main = document.createElement('div'); main.className = 'task-main';
    const heading = document.createElement('h3'); heading.className = 'task-title'; heading.textContent = task.title;
    main.append(heading);
    if (task.description) { const desc = document.createElement('p'); desc.className = 'task-description'; desc.textContent = task.description; main.append(desc); }
    const meta = document.createElement('div'); meta.className = 'task-meta';
    const priority = document.createElement('span'); priority.className = `priority-badge priority-${task.priority}`; priority.textContent = `${task.priority[0].toUpperCase()}${task.priority.slice(1)} priority`; meta.append(priority);
    if (task.dueDate) { const due = document.createElement('span'); due.className = `due-badge${isOverdue(task) ? ' overdue' : ''}`; due.textContent = `${isOverdue(task) ? 'Overdue · ' : 'Due '}${formatDate(task.dueDate)}`; meta.append(due); }
    main.append(meta);
    const actions = document.createElement('div'); actions.className = 'task-actions';
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'icon-button'; edit.textContent = '✎'; edit.setAttribute('aria-label', `Edit ${task.title}`); edit.title = 'Edit task';
    edit.addEventListener('click', () => openForm(task));
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'icon-button delete-button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Delete ${task.title}`); remove.title = 'Delete task';
    remove.addEventListener('click', () => { tasks = tasks.filter(item => item.id !== task.id); saveTasks(); render(); if (editingId === task.id) closeForm(); });
    actions.append(edit, remove); card.append(checkbox, main, actions);
    return card;
  }

  function render() {
    const activeCount = tasks.filter(task => !task.completed).length;
    const completedCount = tasks.length - activeCount;
    const rate = tasks.length ? Math.round(completedCount / tasks.length * 100) : 0;
    document.getElementById('stat-total').textContent = tasks.length;
    document.getElementById('stat-completed').textContent = completedCount;
    document.getElementById('stat-pending').textContent = activeCount;
    document.getElementById('stat-rate').textContent = `${rate}%`;
    document.getElementById('progress-fill').style.width = `${rate}%`;
    document.getElementById('nav-all').textContent = tasks.length;
    document.getElementById('nav-active').textContent = activeCount;
    document.getElementById('nav-completed').textContent = completedCount;
    const visible = filteredTasks();
    document.getElementById('visible-count').textContent = visible.length;
    list.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement('div'); empty.className = 'empty-state';
      const icon = document.createElement('div'); icon.className = 'empty-illustration'; icon.textContent = currentFilter === 'completed' ? '✓' : '✦';
      const heading = document.createElement('h3');
      const copy = document.createElement('p');
      if (currentFilter === 'completed') { heading.textContent = 'Nothing completed yet'; copy.textContent = 'Finished tasks will find a home here.'; }
      else if (currentFilter === 'high') { heading.textContent = 'No high priority tasks'; copy.textContent = 'You’re all clear on the urgent stuff.'; }
      else if (currentFilter === 'active') { heading.textContent = 'All caught up'; copy.textContent = 'You have no active tasks right now.'; }
      else { heading.textContent = 'A fresh start'; copy.textContent = 'Add your first task and make today count.'; }
      empty.append(icon, heading, copy);
      if (currentFilter === 'all' || currentFilter === 'active') { const add = document.createElement('button'); add.type = 'button'; add.className = 'primary-button'; add.textContent = '＋ Add your first task'; add.addEventListener('click', () => openForm()); empty.append(add); }
      list.append(empty);
    } else visible.forEach((task, index) => list.append(createTaskCard(task, index)));
    document.querySelectorAll('[data-filter]').forEach(button => {
      const selected = button.dataset.filter === currentFilter;
      button.classList.toggle(button.classList.contains('nav-item') ? 'active' : 'selected', selected);
      if (selected) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    });
  }

  function openForm(task = null) {
    editingId = task ? task.id : null;
    form.hidden = false; errorMessage.textContent = '';
    document.getElementById('form-kicker').textContent = task ? 'EDIT TASK' : 'NEW TASK';
    document.getElementById('form-title').textContent = task ? 'Make a quick update' : 'What needs to get done?';
    document.getElementById('save-task').innerHTML = task ? 'Save changes <span>→</span>' : 'Create task <span>→</span>';
    titleInput.value = task ? task.title : ''; descriptionInput.value = task ? task.description : '';
    dueInput.value = task ? task.dueDate : ''; priorityInput.value = task ? task.priority : 'medium';
    form.scrollIntoView({ behavior: 'smooth', block: 'center' }); titleInput.focus({ preventScroll: true });
  }

  function closeForm() { form.hidden = true; form.reset(); priorityInput.value = 'medium'; editingId = null; errorMessage.textContent = ''; }

  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => { currentFilter = button.dataset.filter; render(); }));
  document.getElementById('open-form').addEventListener('click', () => openForm());
  document.getElementById('close-form').addEventListener('click', closeForm);
  document.getElementById('cancel-form').addEventListener('click', closeForm);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const title = titleInput.value.trim();
    if (!title) { errorMessage.textContent = 'Please enter a task title.'; titleInput.focus(); return; }
    if (title.length > 100) { errorMessage.textContent = 'Task titles must be 100 characters or fewer.'; titleInput.focus(); return; }
    const values = { title, description: descriptionInput.value.trim(), dueDate: dueInput.value, priority: priorityInput.value };
    if (values.dueDate && !safeDate(values.dueDate)) { errorMessage.textContent = 'Please choose a valid due date.'; dueInput.focus(); return; }
    if (editingId) { const existing = tasks.find(task => task.id === editingId); if (existing) Object.assign(existing, values); }
    else tasks.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, ...values, completed: false, createdAt: Date.now() });
    saveTasks(); closeForm(); render();
  });

  const now = new Date();
  document.getElementById('today-label').textContent = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  document.getElementById('date-chip').textContent = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  render();
})();
