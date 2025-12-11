import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Globe, 
  List, 
  PieChart as PieChartIcon, 
  Calendar,
  X,
  Wallet,
  RefreshCw,
  AlertTriangle,
  Coins
} from 'lucide-react';
import { getStoredExpenses, saveExpense, deleteExpenseById, checkRecurringExpenses, getStoredCurrency, saveStoredCurrency } from './services/expenseService';
import { Expense, Category, Language, RecurrenceFrequency, CurrencyCode } from './types';
import { TRANSLATIONS, CATEGORY_COLORS, CURRENCIES } from './constants';
import { SummaryChart } from './components/SummaryChart';

export default function App() {
  // State
  const [language, setLanguage] = useState<Language>('en');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [view, setView] = useState<'list' | 'stats'>('list');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);
  
  // Form State
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>(Category.FOOD);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(RecurrenceFrequency.MONTHLY);

  // Load initial data and check for recurring updates
  useEffect(() => {
    // Load currency preference
    const storedCurrency = getStoredCurrency();
    setCurrency(storedCurrency);

    // Process recurring items first
    const updatedData = checkRecurringExpenses();
    setExpenses(updatedData);
  }, []);

  const t = TRANSLATIONS[language];
  const currencyConfig = CURRENCIES[currency];

  // Derived State
  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => 
      e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      // Search by converted amount string
      (e.amount * currencyConfig.rate).toFixed(2).includes(searchQuery) ||
      t.categories[e.category].toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [expenses, searchQuery, t, currencyConfig]);

  // Handlers
  const handleCurrencyChange = (newCurrency: CurrencyCode) => {
    setCurrency(newCurrency);
    saveStoredCurrency(newCurrency);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description) return;

    // Input amount is in the selected currency.
    // We must convert it back to USD (Base) for storage.
    // Amount (USD) = Input / Rate
    const amountInSelectedCurrency = parseFloat(amount);
    const amountInBaseCurrency = amountInSelectedCurrency / currencyConfig.rate;

    const newExpense: Expense = {
      id: crypto.randomUUID(),
      amount: amountInBaseCurrency,
      description,
      category,
      date: new Date(date).toISOString(),
      isRecurring,
      frequency: isRecurring ? frequency : undefined,
      lastGenerated: isRecurring ? new Date(date).toISOString() : undefined
    };

    const updated = saveExpense(newExpense);
    setExpenses(updated);
    
    // Reset form
    setAmount('');
    setDescription('');
    setCategory(Category.FOOD);
    setIsRecurring(false);
    setFrequency(RecurrenceFrequency.MONTHLY);
    setIsModalOpen(false);
  };

  const confirmDelete = () => {
    if (expenseToDelete) {
      const updated = deleteExpenseById(expenseToDelete);
      setExpenses(updated);
      setExpenseToDelete(null);
    }
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'fr' : 'en');
  };

  // Calculate Total in Selected Currency
  // Sum USD amounts first, then convert result
  const totalAmountUSD = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const totalAmountDisplayed = totalAmountUSD * currencyConfig.rate;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden relative border-x border-gray-200 font-sans">
      
      {/* Header */}
      <header className="bg-blue-600 text-white pt-8 pb-10 px-6 rounded-b-[2rem] shadow-lg relative z-0">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">{t.appTitle}</h1>
          </div>
          
          <div className="flex items-center space-x-2">
             {/* Currency Selector */}
             <div className="relative group">
                <button className="flex items-center space-x-1 bg-blue-700/50 hover:bg-blue-600 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border border-blue-500/30">
                  <Coins className="w-3 h-3" />
                  <span>{currency}</span>
                </button>
                {/* Dropdown */}
                <div className="absolute right-0 top-full mt-2 w-24 bg-white rounded-xl shadow-xl overflow-hidden hidden group-hover:block hover:block z-50 animate-in slide-in-from-top-2">
                  {Object.keys(CURRENCIES).map((c) => (
                    <button
                      key={c}
                      onClick={() => handleCurrencyChange(c as CurrencyCode)}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${currency === c ? 'text-blue-600 font-bold bg-blue-50' : 'text-gray-700'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
             </div>

            {/* Language Toggle */}
            <button 
              onClick={toggleLanguage}
              className="flex items-center space-x-1 bg-blue-700/50 hover:bg-blue-600 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border border-blue-500/30"
            >
              <Globe className="w-3 h-3" />
              <span>{language.toUpperCase()}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center">
            <span className="text-blue-100 text-xs font-medium mb-1 tracking-wider uppercase opacity-80">{t.total}</span>
            <span className="text-4xl font-bold tracking-tight">{currencyConfig.symbol}{totalAmountDisplayed.toFixed(2)}</span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 -mt-6 px-4 pb-24 overflow-y-auto relative z-10 scroll-smooth">
        
        {/* Navigation Tabs */}
        <div className="bg-white p-1 rounded-2xl shadow-lg shadow-gray-200/50 border border-gray-100 flex mb-4 mx-1">
          <button 
            onClick={() => setView('list')}
            className={`flex-1 flex items-center justify-center py-2.5 text-sm font-medium rounded-xl transition-all ${
              view === 'list' 
              ? 'bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100' 
              : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
            }`}
          >
            <List className="w-4 h-4 mr-2" />
            {t.expenses}
          </button>
          <button 
            onClick={() => setView('stats')}
            className={`flex-1 flex items-center justify-center py-2.5 text-sm font-medium rounded-xl transition-all ${
              view === 'stats' 
              ? 'bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100' 
              : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
            }`}
          >
            <PieChartIcon className="w-4 h-4 mr-2" />
            {t.statistics}
          </button>
        </div>

        {view === 'list' ? (
          <div className="space-y-4 animate-in slide-in-from-bottom-2 fade-in duration-500">
            {/* Search Bar */}
            <div className="relative mx-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
              />
            </div>

            {/* Expense List */}
            <div className="space-y-3 pb-4">
              {filteredExpenses.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Search className="w-6 h-6 text-gray-300" />
                  </div>
                  <p className="text-sm font-medium">{t.noExpenses}</p>
                </div>
              ) : (
                filteredExpenses.map((expense) => {
                    // Convert amount for display
                    const displayAmount = expense.amount * currencyConfig.rate;
                    
                    return (
                      <div 
                        key={expense.id}
                        className="group bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center transition-all hover:shadow-md hover:border-blue-100 mx-1"
                      >
                        <div className="flex items-center space-x-3">
                          <div 
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm ring-2 ring-white"
                            style={{ backgroundColor: CATEGORY_COLORS[expense.category] }}
                          >
                            {t.categories[expense.category].charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-semibold text-gray-800 text-sm sm:text-base line-clamp-1">{expense.description}</h3>
                                {expense.isRecurring && (
                                    <RefreshCw className="w-3 h-3 text-blue-500" />
                                )}
                            </div>
                            <div className="flex items-center text-xs text-gray-500 mt-1 space-x-2">
                              <span className="bg-gray-50 px-2 py-0.5 rounded text-gray-600 border border-gray-100">
                                {t.categories[expense.category]}
                              </span>
                              <span className="flex items-center">
                                <Calendar className="w-3 h-3 mr-1 opacity-70" />
                                {new Date(expense.date).toLocaleDateString(language === 'en' ? 'en-US' : 'fr-FR', { month: 'short', day: 'numeric' })}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end space-y-1">
                          <span className="font-bold text-gray-900 tabular-nums">
                            {currencyConfig.symbol}{displayAmount.toFixed(2)}
                          </span>
                          <button 
                            onClick={() => setExpenseToDelete(expense.id)}
                            className="text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full p-1.5 transition-all"
                            aria-label="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="animate-in fade-in zoom-in duration-300 space-y-4 pb-4">
            <SummaryChart expenses={expenses} language={language} currency={currency} />
            
            {/* Quick breakdown below chart */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mx-1">
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">{t.categories.Other} breakdown</h4>
              <div className="space-y-3">
                 {Object.values(Category).map(cat => {
                    const totalUSD = expenses.filter(e => e.category === cat).reduce((a, b) => a + b.amount, 0);
                    if (totalUSD === 0) return null;
                    const totalConverted = totalUSD * currencyConfig.rate;

                    return (
                        <div key={cat} className="flex items-center justify-between text-sm group">
                            <div className="flex items-center">
                                <div className="w-2 h-2 rounded-full mr-3 ring-2 ring-white shadow-sm" style={{backgroundColor: CATEGORY_COLORS[cat]}}></div>
                                <span className="text-gray-700 font-medium">{t.categories[cat]}</span>
                            </div>
                            <span className="font-bold text-gray-900 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">{currencyConfig.symbol}{totalConverted.toFixed(2)}</span>
                        </div>
                    )
                 })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* FAB - Add Button */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="absolute bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white w-14 h-14 rounded-full shadow-lg shadow-blue-600/40 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 z-20 ring-4 ring-white"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Confirmation Dialog for Delete */}
      {expenseToDelete && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-2xl p-6 shadow-2xl max-w-xs w-full animate-in zoom-in-95 duration-200">
              <div className="flex items-center space-x-3 mb-3 text-red-600">
                 <div className="bg-red-100 p-2 rounded-full">
                    <AlertTriangle className="w-6 h-6" />
                 </div>
                 <h3 className="text-lg font-bold text-gray-900 leading-tight">{t.deleteConfirmationTitle}</h3>
              </div>
              
              <p className="text-gray-600 text-sm mb-6 leading-relaxed ml-1">
                 {t.deleteConfirmationMessage}
              </p>
              
              <div className="flex space-x-3">
                 <button
                   onClick={() => setExpenseToDelete(null)}
                   className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
                 >
                   {t.cancel}
                 </button>
                 <button
                   onClick={confirmDelete}
                   className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 shadow-lg shadow-red-500/30 transition-all active:scale-95"
                 >
                   {t.confirmDelete}
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Modal - Add Expense */}
      {isModalOpen && (
        <div className="absolute inset-0 z-50 flex items-end justify-center sm:items-center bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className="bg-white w-full max-w-md p-6 rounded-t-3xl sm:rounded-2xl shadow-2xl animate-in slide-in-from-bottom-10 duration-300 flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">{t.addExpense}</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-5 overflow-y-auto px-1 pb-2">
              {/* Amount */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  {t.amount} ({currency})
                </label>
                <div className="relative group">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-lg group-focus-within:text-blue-500 transition-colors">{currencyConfig.symbol}</span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full pl-9 pr-4 py-4 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl focus:bg-white transition-all outline-none text-2xl font-bold text-gray-900 placeholder-gray-300"
                    placeholder="0.00"
                    autoFocus
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  {t.description}
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-xl focus:bg-white transition-all outline-none font-medium text-gray-900"
                  placeholder="e.g. Lunch with team"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  {t.category}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(Category).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all flex items-center justify-start ${
                        category === cat 
                        ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm' 
                        : 'border-transparent bg-gray-50 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <div 
                        className="w-2.5 h-2.5 rounded-full mr-2.5" 
                        style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                      />
                      {t.categories[cat]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  {t.date}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-xl focus:bg-white transition-all outline-none text-gray-900 font-medium"
                />
              </div>

              {/* Recurring Option */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={isRecurring} 
                      onChange={(e) => setIsRecurring(e.target.checked)}
                      className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm font-semibold text-gray-700">{t.recurring}</span>
                  </label>
                  {isRecurring && <RefreshCw className="w-5 h-5 text-blue-500" />}
                </div>

                {/* Frequency Dropdown */}
                {isRecurring && (
                  <div className="mt-3 animate-in slide-in-from-top-2 duration-200">
                     <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                      {t.frequency}
                    </label>
                    <select
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
                      className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    >
                      {Object.values(RecurrenceFrequency).map(freq => (
                        <option key={freq} value={freq}>{t.frequencies[freq]}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-2 flex space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-3.5 rounded-xl border border-gray-200 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/30 transition-all active:scale-95"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}