// TODOアプリケーション
class TodoApp {
    constructor() {
        this.todos = this.loadFromLocalStorage();
        this.currentFilter = 'all';
        this.editingId = null;
        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.render();
    }

    cacheElements() {
        this.todoInput = document.getElementById('todoInput');
        this.prioritySelect = document.getElementById('prioritySelect');
        this.deadlineInput = document.getElementById('deadlineInput');
        this.addBtn = document.getElementById('addBtn');
        this.todoList = document.getElementById('todoList');
        this.filterBtns = document.querySelectorAll('.filter-btn');

        // 編集モーダル
        this.editModal = document.getElementById('editModal');
        this.editInput = document.getElementById('editInput');
        this.editPrioritySelect = document.getElementById('editPrioritySelect');
        this.editDeadlineInput = document.getElementById('editDeadlineInput');
        this.saveEditBtn = document.getElementById('saveEditBtn');
        this.cancelEditBtn = document.getElementById('cancelEditBtn');
    }

    bindEvents() {
        this.addBtn.addEventListener('click', () => this.addTodo());
        this.todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });

        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });

        this.saveEditBtn.addEventListener('click', () => this.saveEdit());
        this.cancelEditBtn.addEventListener('click', () => this.closeEditModal());

        this.editModal.addEventListener('click', (e) => {
            if (e.target === this.editModal) this.closeEditModal();
        });
    }

    addTodo() {
        const text = this.todoInput.value.trim();
        if (!text) return;

        const todo = {
            id: Date.now(),
            text: text,
            completed: false,
            priority: this.prioritySelect.value,
            deadline: this.deadlineInput.value || null,
            createdAt: new Date().toISOString()
        };

        this.todos.push(todo);
        this.saveToLocalStorage();
        this.render();

        // フォームをリセット
        this.todoInput.value = '';
        this.prioritySelect.value = 'medium';
        this.deadlineInput.value = '';
        this.todoInput.focus();
    }

    deleteTodo(id) {
        if (confirm('このTODOを削除しますか？')) {
            this.todos = this.todos.filter(todo => todo.id !== id);
            this.saveToLocalStorage();
            this.render();
        }
    }

    toggleComplete(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveToLocalStorage();
            this.render();
        }
    }

    openEditModal(id) {
        const todo = this.todos.find(t => t.id === id);
        if (!todo) return;

        this.editingId = id;
        this.editInput.value = todo.text;
        this.editPrioritySelect.value = todo.priority;
        this.editDeadlineInput.value = todo.deadline || '';
        this.editModal.classList.add('active');
        this.editInput.focus();
    }

    closeEditModal() {
        this.editModal.classList.remove('active');
        this.editingId = null;
    }

    saveEdit() {
        const text = this.editInput.value.trim();
        if (!text) {
            alert('TODO内容を入力してください');
            return;
        }

        const todo = this.todos.find(t => t.id === this.editingId);
        if (todo) {
            todo.text = text;
            todo.priority = this.editPrioritySelect.value;
            todo.deadline = this.editDeadlineInput.value || null;
            this.saveToLocalStorage();
            this.render();
            this.closeEditModal();
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        this.filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        this.render();
    }

    getFilteredTodos() {
        switch (this.currentFilter) {
            case 'active':
                return this.todos.filter(todo => !todo.completed);
            case 'completed':
                return this.todos.filter(todo => todo.completed);
            default:
                return this.todos;
        }
    }

    isOverdue(deadline) {
        if (!deadline) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const deadlineDate = new Date(deadline);
        return deadlineDate < today;
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}/${month}/${day}`;
    }

    render() {
        const filteredTodos = this.getFilteredTodos();

        if (filteredTodos.length === 0) {
            this.todoList.innerHTML = '<li style="text-align: center; padding: 20px; color: #999;">TODOがありません</li>';
            return;
        }

        this.todoList.innerHTML = filteredTodos.map(todo => {
            const overdue = this.isOverdue(todo.deadline) && !todo.completed;
            const deadlineClass = overdue ? 'overdue' : '';

            return `
                <li class="todo-item priority-${todo.priority} ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                    <div class="todo-content">
                        <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''}>
                        <div class="todo-info">
                            <div class="todo-text">${this.escapeHtml(todo.text)}</div>
                            <div class="todo-meta">
                                <span class="priority-badge ${todo.priority}">
                                    ${this.getPriorityText(todo.priority)}
                                </span>
                                ${todo.deadline ? `
                                    <span class="todo-deadline ${deadlineClass}">
                                        期限: ${this.formatDate(todo.deadline)}
                                        ${overdue ? '（期限切れ）' : ''}
                                    </span>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                    <div class="todo-actions">
                        <button class="btn-edit">編集</button>
                        <button class="btn-delete">削除</button>
                    </div>
                </li>
            `;
        }).join('');

        // イベントリスナーを追加
        this.todoList.querySelectorAll('.todo-item').forEach(item => {
            const id = parseInt(item.dataset.id);

            item.querySelector('.todo-checkbox').addEventListener('change', () => {
                this.toggleComplete(id);
            });

            item.querySelector('.btn-edit').addEventListener('click', () => {
                this.openEditModal(id);
            });

            item.querySelector('.btn-delete').addEventListener('click', () => {
                this.deleteTodo(id);
            });
        });
    }

    getPriorityText(priority) {
        const priorityMap = {
            'high': '高',
            'medium': '中',
            'low': '低'
        };
        return priorityMap[priority] || priority;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveToLocalStorage() {
        localStorage.setItem('todos', JSON.stringify(this.todos));
    }

    loadFromLocalStorage() {
        const stored = localStorage.getItem('todos');
        return stored ? JSON.parse(stored) : [];
    }
}

// アプリケーション起動
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});
