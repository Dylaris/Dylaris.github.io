(function () {
  const storageKey = 'dylaris.projects.v1';
  const form = document.querySelector('[data-todo-form]');
  const input = document.querySelector('[data-todo-input]');
  const list = document.querySelector('[data-todo-list]');
  const empty = document.querySelector('[data-todo-empty]');
  const remaining = document.querySelector('[data-todo-remaining]');
  const clearCompleted = document.querySelector('[data-clear-completed]');

  if (!form || !list) return;

  const starterTasks = [
    { id: 'debugger', title: 'Write a small debugger', done: false },
    { id: 'kernel', title: 'Study a minimal operating system', done: false },
    { id: 'firmware', title: 'Build another 8051 experiment', done: false },
  ];

  let tasks = JSON.parse(localStorage.getItem(storageKey)) || starterTasks;

  function save() {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
  }

  function escapeHtml(value) {
    const element = document.createElement('span');
    element.textContent = value;
    return element.innerHTML;
  }

  function render() {
    list.innerHTML = tasks
      .map(
        (task) => `
          <li class="todo-item ${task.done ? 'is-done' : ''}">
            <button class="todo-check" type="button" data-toggle="${task.id}" aria-label="${
              task.done ? 'Mark incomplete' : 'Mark complete'
            }"></button>
            <span>${escapeHtml(task.title)}</span>
            <button class="todo-remove" type="button" data-remove="${task.id}" aria-label="Remove task">
              ×
            </button>
          </li>
        `,
      )
      .join('');

    const remainingCount = tasks.filter((task) => !task.done).length;
    remaining.textContent = remainingCount;
    empty.hidden = tasks.length > 0;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = input.value.trim();
    if (!title) return;

    tasks.push({ id: crypto.randomUUID(), title, done: false });
    input.value = '';
    save();
    render();
  });

  list.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-toggle]');
    const remove = event.target.closest('[data-remove]');
    const id = toggle?.dataset.toggle || remove?.dataset.remove;
    if (!id) return;

    if (toggle) {
      tasks = tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
    } else {
      tasks = tasks.filter((task) => task.id !== id);
    }

    save();
    render();
  });

  clearCompleted.addEventListener('click', () => {
    tasks = tasks.filter((task) => !task.done);
    save();
    render();
  });

  window.addEventListener('DOMContentLoaded', render);
})();
