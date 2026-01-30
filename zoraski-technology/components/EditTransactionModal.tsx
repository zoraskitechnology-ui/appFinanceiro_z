
import React, { useState, useEffect } from 'react';
import { Transaction, TransactionType } from '../types';

interface EditTransactionModalProps {
  transaction: Transaction;
  onUpdate: (id: number, data: Omit<Transaction, 'id'>) => void;
  onClose: () => void;
}

const incomeCategories = ["Salário", "Freelance", "Investimentos", "Presente", "Vendas", "Outros"];

const EditTransactionModal: React.FC<EditTransactionModalProps> = ({ transaction, onUpdate, onClose }) => {
  const [text, setText] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [date, setDate] = useState('');

  useEffect(() => {
    if (transaction) {
      setText(transaction.text);
      setAmount(String(transaction.amount));
      setCategory(transaction.category);
      setType(transaction.type);
      setDate(transaction.date);
    }
  }, [transaction]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert('Por favor, insira um valor válido.');
      return;
    }
    
    onUpdate(transaction.id, {
      user_id: transaction.user_id,
      text,
      amount: parsedAmount,
      type,
      category,
      date,
    });
  };

  const handleIncomeCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedCategory = e.target.value;
    setCategory(selectedCategory);
    if (!text || incomeCategories.includes(text)) {
      setText(selectedCategory);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-gray-800 p-8 rounded-2xl shadow-lg w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold mb-6 text-cyan-400">Editar Transação</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
           <div className="flex space-x-2">
              <button type="button" onClick={() => setType(TransactionType.EXPENSE)} className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors ${type === TransactionType.EXPENSE ? 'bg-red-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
                  Despesa
              </button>
              <button type="button" onClick={() => setType(TransactionType.INCOME)} className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors ${type === TransactionType.INCOME ? 'bg-green-500 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
                  Receita
              </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Descrição"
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
                placeholder="Categoria"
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
                {incomeCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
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
          <div className="flex justify-end space-x-4 pt-4">
            <button type="button" onClick={onClose} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded-lg transition-colors">
              Cancelar
            </button>
            <button type="submit" className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-6 rounded-lg transition-colors">
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTransactionModal;
