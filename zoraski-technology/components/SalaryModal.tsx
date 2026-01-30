
import React, { useState, useEffect } from 'react';

interface SalaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newSalary: number) => void;
  currentSalary: number;
}

const SalaryModal: React.FC<SalaryModalProps> = ({ isOpen, onClose, onSave, currentSalary }) => {
  const [amount, setAmount] = useState(String(currentSalary));

  useEffect(() => {
    setAmount(String(currentSalary));
  }, [currentSalary, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount < 0) {
      alert('Por favor, insira um valor de salário válido.');
      return;
    }
    onSave(parsedAmount);
  };
  
  if (!isOpen) {
    return null;
  }

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-gray-800 p-8 rounded-2xl shadow-lg w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold mb-6 text-cyan-400">Gerenciar Salário Fixo Mensal</h2>
        <p className="text-gray-400 mb-6">
          Defina seu salário aqui. Este valor será automaticamente adicionado como receita no primeiro dia de cada mês.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="salary" className="block text-sm font-medium text-gray-400 mb-1">Valor do Salário (BRL)</label>
              <input
                id="salary"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Ex: 5000"
                required
                step="0.01"
                min="0"
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
          <div className="flex justify-end space-x-4 pt-4">
            <button type="button" onClick={onClose} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded-lg transition-colors">
              Cancelar
            </button>
            <button type="submit" className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-6 rounded-lg transition-colors">
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SalaryModal;
