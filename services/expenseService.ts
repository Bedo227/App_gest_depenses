import { Expense, RecurrenceFrequency, CurrencyCode } from '../types';

const STORAGE_KEY = 'expensify_data_v1';
const CURRENCY_KEY = 'expensify_currency_v1';

export const getStoredExpenses = (): Expense[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load expenses', error);
    return [];
  }
};

const storeExpenses = (expenses: Expense[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
};

export const getStoredCurrency = (): CurrencyCode => {
  try {
    const data = localStorage.getItem(CURRENCY_KEY);
    return (data as CurrencyCode) || 'USD';
  } catch {
    return 'USD';
  }
};

export const saveStoredCurrency = (currency: CurrencyCode) => {
  localStorage.setItem(CURRENCY_KEY, currency);
};

export const saveExpense = (expense: Expense): Expense[] => {
  const current = getStoredExpenses();
  const updated = [expense, ...current];
  storeExpenses(updated);
  return updated;
};

export const deleteExpenseById = (id: string): Expense[] => {
  const current = getStoredExpenses();
  const updated = current.filter((e) => e.id !== id);
  storeExpenses(updated);
  return updated;
};

// Helper to add days/months to a date
const addFrequency = (dateStr: string, frequency: RecurrenceFrequency): Date => {
  const date = new Date(dateStr);
  if (frequency === RecurrenceFrequency.DAILY) {
    date.setDate(date.getDate() + 1);
  } else if (frequency === RecurrenceFrequency.WEEKLY) {
    date.setDate(date.getDate() + 7);
  } else if (frequency === RecurrenceFrequency.MONTHLY) {
    date.setMonth(date.getMonth() + 1);
  }
  return date;
};

// Checks for recurring expenses and generates new entries if due
export const checkRecurringExpenses = (): Expense[] => {
  const expenses = getStoredExpenses();
  let hasChanges = false;
  const today = new Date();
  today.setHours(23, 59, 59, 999); // End of today

  const newEntries: Expense[] = [];
  
  const updatedExpenses = expenses.map(expense => {
    // Only process recurring items
    if (!expense.isRecurring || !expense.frequency) return expense;

    // Determine the baseline date for the next occurrence
    // If it was generated before, use lastGenerated. If brand new, use the creation date.
    let nextDueDate = addFrequency(
      expense.lastGenerated || expense.date, 
      expense.frequency
    );

    let expenseModified = false;
    
    // While the next due date is in the past or today
    while (nextDueDate <= today) {
      hasChanges = true;
      expenseModified = true;

      // Create the child expense
      const newExpense: Expense = {
        ...expense,
        id: crypto.randomUUID(),
        date: nextDueDate.toISOString(),
        isRecurring: false, // Child is not recurring
        frequency: undefined,
        lastGenerated: undefined
      };
      
      newEntries.push(newExpense);

      // Increment for the loop
      const currentDue = nextDueDate.toISOString();
      expense.lastGenerated = currentDue; // Update parent's tracker
      nextDueDate = addFrequency(currentDue, expense.frequency);
    }

    return expense;
  });

  if (hasChanges) {
    const finalList = [...newEntries, ...updatedExpenses];
    // Sort by date descending
    finalList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    storeExpenses(finalList);
    return finalList;
  }

  return expenses;
};