const STORAGE_KEY = 'my_budget_transactions_v1';

const form = document.getElementById('transaction-form');
const titleInput = document.getElementById('title');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const filterSelect = document.getElementById('filter-type');
const listEl = document.getElementById('transaction-list');
const balanceEl = document.getElementById('total-balance');
const incomeEl = document.getElementById('total-income');
const expenseEl = document.getElementById('total-expense');
const clearAllBtn = document.getElementById('clear-all');
const exportBtn = document.getElementById('export-btn');
const importInput = document.getElementById('import-input');

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

let transactions = loadTransactions();

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatMoney(value) {
  return `${value.toLocaleString('ru-RU')} ₽`;
}

function updateSummary() {
  const income = transactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);

  const expense = transactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  const balance = income - expense;

  balanceEl.textContent = formatMoney(balance);
  incomeEl.textContent = `+${formatMoney(income)}`;
  expenseEl.textContent = `-${formatMoney(expense)}`;
}

function renderList() {
  const currentFilter = filterSelect.value;
  const visibleItems = currentFilter === 'all'
    ? transactions
    : transactions.filter((item) => item.type === currentFilter);

  listEl.innerHTML = '';

  if (visibleItems.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'empty-msg';
    emptyItem.textContent = 'Операций по выбранному фильтру пока нет';
    listEl.appendChild(emptyItem);
    return;
  }

  visibleItems.forEach((item) => {
    const li = document.createElement('li');
    li.className = `item ${item.type}`;

    const infoDiv = document.createElement('div');
    infoDiv.className = 'item-info';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'item-title';
    titleSpan.textContent = item.title;

    const metaSpan = document.createElement('span');
    metaSpan.className = 'item-meta';
    metaSpan.textContent = `${item.category} • ${item.date}`;

    infoDiv.append(titleSpan, metaSpan);

    const rightDiv = document.createElement('div');
    rightDiv.className = 'item-right';

    const amountSpan = document.createElement('span');
    amountSpan.className = 'item-amount';
    const prefix = item.type === 'income' ? '+' : '-';
    amountSpan.textContent = `${prefix}${formatMoney(item.amount)}`;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'del-btn';
    deleteBtn.textContent = '✕';
    deleteBtn.dataset.id = String(item.id);
    deleteBtn.setAttribute('aria-label', 'Удалить операцию');

    rightDiv.append(amountSpan, deleteBtn);
    li.append(infoDiv, rightDiv);
    listEl.appendChild(li);
  });
}

function renderApp() {
  updateSummary();
  renderList();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const amount = Number(amountInput.value);
  const selectedTypeInput = document.querySelector('input[name="type"]:checked');
  const type = selectedTypeInput ? selectedTypeInput.value : 'expense';

  if (!title || Number.isNaN(amount) || amount <= 0) {
    return;
  }

  const newTransaction = {
    id: Date.now(),
    title,
    amount,
    type,
    category: categorySelect.value,
    date: new Date().toLocaleDateString('ru-RU')
  };

  transactions.unshift(newTransaction);
  saveTransactions();
  renderApp();

  titleInput.value = '';
  amountInput.value = '';
  titleInput.focus();
});

listEl.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (target.classList.contains('del-btn')) {
    const idToRemove = Number(target.dataset.id);
    transactions = transactions.filter((item) => item.id !== idToRemove);
    saveTransactions();
    renderApp();
  }
});

filterSelect.addEventListener('change', renderList);

clearAllBtn.addEventListener('click', () => {
  if (transactions.length === 0) {
    return;
  }

  if (window.confirm('Удалить всю историю операций? Это действие нельзя отменить.')) {
    transactions = [];
    saveTransactions();
    renderApp();
  }
});

exportBtn.addEventListener('click', () => {
  if (transactions.length === 0) {
    window.alert('Нет данных для экспорта.');
    return;
  }

  const dataStr = JSON.stringify(transactions, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `budget-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();

  URL.revokeObjectURL(url);
});

importInput.addEventListener('change', (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.files || input.files.length === 0) {
    return;
  }

  const file = input.files[0];
  const reader = new FileReader();

  reader.onload = () => {
    try {
      const imported = JSON.parse(String(reader.result));
      if (!Array.isArray(imported)) {
        throw new Error('Неверный формат файла');
      }

      const isValid = imported.every(
        (item) =>
          item &&
          typeof item.title === 'string' &&
          typeof item.amount === 'number' &&
          (item.type === 'income' || item.type === 'expense')
      );

      if (!isValid) {
        throw new Error('Повреждённая структура записей');
      }

      transactions = imported;
      saveTransactions();
      renderApp();
      window.alert('Данные успешно загружены!');
    } catch (error) {
      window.alert('Ошибка: выберите корректный JSON-файл резервной копии.');
    } finally {
      input.value = '';
    }
  };

  reader.readAsText(file);
});

renderApp();
