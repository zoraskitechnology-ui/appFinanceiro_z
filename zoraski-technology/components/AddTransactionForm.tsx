
import React, { useState, useEffect } from 'react';
import { AddTransactionPayload, TransactionType } from '../types';

interface AddTransactionFormProps {
  onAddTransaction: (data: AddTransactionPayload) => void;
  viewDate: Date;
}

const incomeCategories = ["Freelance", "Investimentos", "Presente", "Vendas", "Outros"];

const AddTransactionForm: React.FC<AddTransactionFormProps> = ({ onAddTransaction, viewDate }) => {
  const [text, setText] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [date, setDate] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringMonths, setRecurringMonths] = useState(2);

  useEffect(() => {
    const localToday = new Date();
    const todayUTC = new Date(Date.UTC(localToday.getFullYear(), localToday.getMonth(), localToday.getDate()));

    const isCurrentMonth = viewDate.getUTCFullYear() === todayUTC.getUTCFullYear() &&
                           viewDate.getUTCMonth() === todayUTC.getUTCMonth();
    
    if (isCurrentMonth) {
        setDate(todayUTC.toISOString().split('T')[0]);
    } else {
        const firstDayOfMonth = new Date(Date.UTC(viewDate.getUTCFullYear(), viewDate.getUTCMonth(), 1));
        setDate(firstDayOfMonth.toISOString().split('T')[0]);
    }
  }, [viewDate]);

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    setText('');
    setAmount('');
    setCategory('');
    if (newType === TransactionType.INCOME) {
        setIsRecurring(false);
    }
  };

  const handleIncomeCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedCategory = e.target.value;
    setCategory(selectedCategory);
    setText(selectedCategory);
    setAmount('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !amount.trim() || !category.trim() || !date.trim()) {
      alert('Por favor, preencha todos os campos.');
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert('Por favor, insira um valor válido.');
      return;
    }
    
    onAddTransaction({ 
      text, 
      amount: parsedAmount, 
      type, 
      category, 
      date, 
      isRecurring: type === TransactionType.EXPENSE && isRecurring,
      recurringMonths: isRecurring ? recurringMonths : 1,
    });

    setText('');
    setAmount('');
    setCategory('');
    setIsRecurring(false);
  };
  
  return (
  <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex space-x-2">
          <button type="button" onClick={() => handleTypeChange(TransactionType.EXPENSE)} className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors ${type === TransactionType.EXPENSE ? 'bg-red-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
              Despesa
          </button>
          <button type="button" onClick={() => handleTypeChange(TransactionType.INCOME)} className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors ${type === TransactionType.INCOME ? 'bg-green-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
              Receita
          </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={type === TransactionType.EXPENSE ? "Descrição (ex: Café)" : "Descrição (ex: Projeto X)"}
          required
          className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        />
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Valor"
          required
          step="0.01"
          className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        />
        
        {type === TransactionType.EXPENSE ? (
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Categoria (ex: Lazer)"
            required
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />
        ) : (
          <select
            value={category}
            onChange={handleIncomeCategoryChange}
            required
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <option value="" disabled>Selecione uma categoria</option>
            {incomeCategories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        )}

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        />
      </div>
      
      {type === TransactionType.EXPENSE && (
        <div className="flex items-center gap-4 bg-gray-700/50 p-3 rounded-lg">
            <label className="flex items-center cursor-pointer">
                <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="form-checkbox h-5 w-5 text-cyan-500 bg-gray-600 border-gray-500 rounded focus:ring-cyan-400"
                />
                <span className="ml-2 text-gray-300">Repetir esta despesa</span>
            </label>
            {isRecurring && (
                <div className="flex items-center gap-2">
                    <span className="text-gray-300">por</span>
                    <input
                        type="number"
                        min="2"
                        max="24"
                        value={recurringMonths}
                        onChange={(e) => setRecurringMonths(parseInt(e.target.value, 10))}
                        className="w-20 bg-gray-600 border border-gray-500 rounded-lg px-2 py-1 text-center focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    />
                    <span className="text-gray-300">meses</span>
                </div>
            )}
        </div>
      )}

      <button type="submit" className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-4 rounded-lg transition-transform transform hover:-translate-y-0.5">
        Adicionar Transação
      </button>
    </form>
  );
};

export default AddTransactionForm;
