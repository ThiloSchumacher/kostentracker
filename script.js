//App-Logik
const STORAGE_KEY = 'kostentracker_expenses';
let expenses = [];
let selectedPayer = 'jordis';

// Beim Start laden
function loadExpenses() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            expenses = JSON.parse(stored);
        } catch (e) {
            expenses = [];
        }
    }
    renderExpenses();
}

// Speichern
function saveExpenses() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

// Bezahler auswählen
function selectPayer(payer) {
    selectedPayer = payer;
    document.getElementById('payerJordis').className = 'payer-btn' + (payer === 'jordis' ? ' selected jordis' : '');
    document.getElementById('payerThilo').className = 'payer-btn' + (payer === 'thilo' ? ' selected thilo' : '');
}

// Neue Ausgabe hinzufügen
function addExpense() {
    const nameInput = document.getElementById('expenseName');
    const amountInput = document.getElementById('expenseAmount');

    const name = nameInput.value.trim();
    const amount = parseFloat(amountInput.value);

    if (!name) {
        alert('Bitte einen Namen eingeben.');
        return;
    }
    if (isNaN(amount) || amount <= 0) {
        alert('Bitte einen gültigen Betrag eingeben.');
        return;
    }

    const expense = {
        id: Date.now(),
        name: name,
        amount: Math.round(amount * 100) / 100,
        payer: selectedPayer,
        date: new Date().toISOString()
    };

    expenses.unshift(expense);
    saveExpenses();
    renderExpenses();

    // Formular leeren
    nameInput.value = '';
    amountInput.value = '';
    nameInput.focus();
}

// Ausgabe löschen
function deleteExpense(id) {
    expenses = expenses.filter(e => e.id !== id);
    saveExpenses();
    renderExpenses();
}

// Betrag formatieren
function formatAmount(amount) {
    return amount.toFixed(2).replace('.', ',') + ' €';
}

// Datum formatieren
function formatDate(isoString) {
    const d = new Date(isoString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year}, ${hours}:${minutes}`;
}

// Liste neu rendern
function renderExpenses() {
    const list = document.getElementById('expenseList');
    const emptyState = document.getElementById('emptyState');

    // Summen berechnen
    const jordisTotal = expenses
        .filter(e => e.payer === 'jordis')
        .reduce((sum, e) => sum + e.amount, 0);
    const thiloTotal = expenses
        .filter(e => e.payer === 'thilo')
        .reduce((sum, e) => sum + e.amount, 0);

    const total = jordisTotal + thiloTotal;
    const fairShare = total / 2;

    // Zusammenfassung aktualisieren
    document.getElementById('jordisPaid').textContent = formatAmount(jordisTotal);
    document.getElementById('thiloPaid').textContent = formatAmount(thiloTotal);

    const verdict = document.getElementById('verdict');
    if (total === 0) {
        verdict.textContent = 'Noch keine Ausgaben erfasst.';
        verdict.style.background = '#f0f9f4';
    } else {
        let diff;
        let payer, receiver;
        if (jordisTotal > thiloTotal) {
            diff = jordisTotal - fairShare;
            payer = 'Thilo';
            receiver = 'Jordis';
        } else if (thiloTotal > jordisTotal) {
            diff = thiloTotal - fairShare;
            payer = 'Jordis';
            receiver = 'Thilo';
        } else {
            verdict.textContent = '✅ Ihr seid genau quitt!';
            verdict.style.background = '#f0f9f4';
            // Listen-Rendering trotzdem fortsetzen (ohne frühzeitiges return)
        }
        if (jordisTotal !== thiloTotal) {
            verdict.textContent = `💸 ${payer} schuldet ${receiver} noch ${formatAmount(Math.round(diff * 100) / 100)}`;
            verdict.style.background = '#fff8e1';
        }
    }

    // Vorhandene Einträge löschen
    list.querySelectorAll('.expense-item').forEach(el => el.remove());

    if (expenses.length === 0) {
        emptyState.style.display = '';
        return;
    }

    emptyState.style.display = 'none';

    expenses.forEach(expense => {
        const item = document.createElement('div');
        item.className = 'expense-item';
        item.innerHTML = `
            <div class="expense-info">
                <div class="expense-name">${escapeHtml(expense.name)}</div>
                <div class="expense-payer ${expense.payer}">Bezahlt von ${expense.payer === 'jordis' ? 'Jordis' : 'Thilo'} · ${formatDate(expense.date)}</div>
            </div>
            <div class="expense-amount">${formatAmount(expense.amount)}</div>
            <button class="delete-btn" onclick="deleteExpense(${expense.id})" title="Löschen">🗑️</button>
        `;
        list.appendChild(item);
    });
}

// XSS-Schutz
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Enter-Taste im Formular abfangen
document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.target.id === 'expenseName' || e.target.id === 'expenseAmount')) {
        e.preventDefault();
        addExpense();
    }
});

// App starten
loadExpenses();
    
// Service Worker Registrierung (BLEIBT HIER)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js')
            .then(registration => {
                console.log('Service Worker registriert:', registration.scope);
            })
            .catch(error => {
                console.log('Service Worker Fehler:', error);
            });
    });
}