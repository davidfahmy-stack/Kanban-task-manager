// Define Interfaces & Types
type TaskStatus = 'todo' | 'inprogress' | 'completed';
type Priority = 'Low' | 'Medium' | 'High';

interface Task {
  id: string;
  title: string;
  priority: Priority;
  dueDate: string;
  description: string;
  status: TaskStatus;
}

// Global App State
class KanbanApp {
  private tasks: Task[] = [];
  
  // DOM Elements
  private modal: HTMLElement;
  private form: HTMLFormElement;
  private openModalBtn: HTMLButtonElement;
  private closeModalBtn: HTMLButtonElement;
  private cancelBtn: HTMLButtonElement;
  private modalTitle: HTMLElement;
  private submitBtn: HTMLButtonElement;
  
  // Form Inputs
  private taskIdInput: HTMLInputElement;
  private titleInput: HTMLInputElement;
  private priorityInput: HTMLSelectElement;
  private dateInput: HTMLInputElement;
  private descInput: HTMLTextAreaElement;
  private charNum: HTMLElement;

  // Lists & Counters
  private lists: Record<TaskStatus, HTMLElement>;
  private counts: Record<TaskStatus, HTMLElement>;

  constructor() {
    // Initialize Elements
    this.modal = document.getElementById('task-modal') as HTMLElement;
    this.form = document.getElementById('task-form') as HTMLFormElement;
    this.openModalBtn = document.getElementById('open-modal-btn') as HTMLButtonElement;
    this.closeModalBtn = document.getElementById('close-modal-btn') as HTMLButtonElement;
    this.cancelBtn = document.getElementById('cancel-btn') as HTMLButtonElement;
    this.modalTitle = document.getElementById('modal-title') as HTMLElement;
    this.submitBtn = document.getElementById('submit-btn') as HTMLButtonElement;

    this.taskIdInput = document.getElementById('task-id') as HTMLInputElement;
    this.titleInput = document.getElementById('task-title-input') as HTMLInputElement;
    this.priorityInput = document.getElementById('task-priority-input') as HTMLSelectElement;
    this.dateInput = document.getElementById('task-date-input') as HTMLInputElement;
    this.descInput = document.getElementById('task-desc-input') as HTMLTextAreaElement;
    this.charNum = document.getElementById('char-num') as HTMLElement;

    this.lists = {
      todo: document.getElementById('list-todo') as HTMLElement,
      inprogress: document.getElementById('list-inprogress') as HTMLElement,
      completed: document.getElementById('list-completed') as HTMLElement,
    };

    this.counts = {
      todo: document.getElementById('count-todo') as HTMLElement,
      inprogress: document.getElementById('count-inprogress') as HTMLElement,
      completed: document.getElementById('count-completed') as HTMLElement,
    };

    this.init();
  }

  private init(): void {
    this.loadTasksFromLocalStorage();
    this.attachEventListeners();
    this.render();
  }

  private loadTasksFromLocalStorage(): void {
    const saved = localStorage.getItem('kanban_tasks');
    this.tasks = saved ? JSON.parse(saved) : [];
  }

  private saveTasksToLocalStorage(): void {
    localStorage.setItem('kanban_tasks', JSON.stringify(this.tasks));
  }

  private attachEventListeners(): void {
    // Modal controls
    this.openModalBtn.addEventListener('click', () => this.openModal());
    this.closeModalBtn.addEventListener('click', () => this.closeModal());
    this.cancelBtn.addEventListener('click', () => this.closeModal());
    
    // Character counter for description
    this.descInput.addEventListener('input', () => {
      this.charNum.textContent = this.descInput.value.length.toString();
    });

    // Form submission
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleFormSubmit();
    });
  }

  private openModal(taskToEdit?: Task): void {
    if (taskToEdit) {
      this.modalTitle.textContent = 'Edit Task';
      this.submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Changes';
      
      this.taskIdInput.value = taskToEdit.id;
      this.titleInput.value = taskToEdit.title;
      this.priorityInput.value = taskToEdit.priority;
      this.dateInput.value = taskToEdit.dueDate;
      this.descInput.value = taskToEdit.description;
      this.charNum.textContent = taskToEdit.description.length.toString();
    } else {
      this.modalTitle.textContent = 'Create New Task';
      this.submitBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add Task';
      this.form.reset();
      this.taskIdInput.value = '';
      this.charNum.textContent = '0';
    }

    this.modal.classList.remove('hidden');
  }

  private closeModal(): void {
    this.modal.classList.add('hidden');
    this.form.reset();
  }

  private handleFormSubmit(): void {
    const id = this.taskIdInput.value;
    const title = this.titleInput.value.trim();
    const priority = this.priorityInput.value as Priority;
    const dueDate = this.dateInput.value;
    const description = this.descInput.value.trim();

    if (!title) return;

    if (id) {
      // Edit existing task
      this.tasks = this.tasks.map((task) =>
        task.id === id ? { ...task, title, priority, dueDate, description } : task
      );
    } else {
      // Add new task
      const newTask: Task = {
        id: Date.now().toString(),
        title,
        priority,
        dueDate,
        description,
        status: 'todo', // New tasks default to 'To Do'
      };
      this.tasks.push(newTask);
    }

    this.saveTasksToLocalStorage();
    this.render();
    this.closeModal();
  }

  private deleteTask(id: string): void {
    this.tasks = this.tasks.filter((t) => t.id !== id);
    this.saveTasksToLocalStorage();
    this.render();
  }

  private updateStatus(id: string, newStatus: TaskStatus): void {
    this.tasks = this.tasks.map((t) =>
      t.id === id ? { ...t, status: newStatus } : t
    );
    this.saveTasksToLocalStorage();
    this.render();
  }

  private render(): void {
    const statuses: TaskStatus[] = ['todo', 'inprogress', 'completed'];

    statuses.forEach((status) => {
      const filteredTasks = this.tasks.filter((t) => t.status === status);
      const listElem = this.lists[status];
      const countElem = this.counts[status];

      // Update task counter
      countElem.textContent = `${filteredTasks.length} task${filteredTasks.length === 1 ? '' : 's'}`;

      // Clear list content
      listElem.innerHTML = '';

      if (filteredTasks.length === 0) {
        listElem.innerHTML = `
          <div class="empty-state">
            <i class="fa-regular fa-folder-open"></i>
            <p class="empty-title">No tasks yet</p>
            <p class="empty-sub">Click + to add one</p>
          </div>
        `;
      } else {
        filteredTasks.forEach((task) => {
          const card = this.createTaskCardElement(task);
          listElem.appendChild(card);
        });
      }
    });
  }

  private createTaskCardElement(task: Task): HTMLElement {
    const card = document.createElement('div');
    card.className = 'task-card';

    const formattedDate = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '';

    card.innerHTML = `
      <div class="card-header">
        <span class="task-card-title">${task.title}</span>
        <div class="task-actions">
          <button class="action-btn edit-btn" title="Edit"><i class="fa-regular fa-pen-to-square"></i></button>
          <button class="action-btn delete delete-btn" title="Delete"><i class="fa-regular fa-trash-can"></i></button>
        </div>
      </div>
      ${task.description ? `<p class="task-card-desc">${task.description}</p>` : ''}
      <div class="task-card-footer">
        <span class="badge ${task.priority}">${task.priority}</span>
        ${formattedDate ? `<span class="due-date"><i class="fa-regular fa-calendar"></i> ${formattedDate}</span>` : ''}
        <select class="status-select">
          <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To Do</option>
          <option value="inprogress" ${task.status === 'inprogress' ? 'selected' : ''}>In Progress</option>
          <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Completed</option>
        </select>
      </div>
    `;

    // Add card dynamic events
    const editBtn = card.querySelector('.edit-btn') as HTMLButtonElement;
    const deleteBtn = card.querySelector('.delete-btn') as HTMLButtonElement;
    const statusSelect = card.querySelector('.status-select') as HTMLSelectElement;

    editBtn.addEventListener('click', () => this.openModal(task));
    deleteBtn.addEventListener('click', () => this.deleteTask(task.id));
    statusSelect.addEventListener('change', (e) => {
      const target = e.target as HTMLSelectElement;
      this.updateStatus(task.id, target.value as TaskStatus);
    });

    return card;
  }
}

// Instantiate App
document.addEventListener('DOMContentLoaded', () => {
  new KanbanApp();
});

