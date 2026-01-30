
import React from 'react';
import { Transaction, TransactionType } from '../types';

interface TransactionListProps {
  transactions: Transaction[];
  onDeleteTransaction: (id: number) => void;
  onEditTransaction: (transaction: Transaction) => void;
  selectedDate: string | null;
  onClearFilter: () => void;
  viewDate: Date;
}

const TransactionItem: React.FC<{ transaction: Transaction; onDelete: (id: number) => void; onEdit: (transaction: Transaction) => void; }> = ({ transaction, onDelete, onEdit }) => {
  const isExpense = transaction.type === TransactionType.EXPENSE;
  const amountColor = isExpense ? 'text-red-400' : 'text-green-400';
  const sign = isExpense ? '-' : '+';
  const isVirtual = transaction.id === -1;

  return (
    <li className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg transition-colors hover:bg-gray-700/50 group">
      <div className="flex items-center space-x-4">
         <div className={`w-2 h-10 rounded-full ${isExpense ? 'bg-red-500' : 'bg-green-500'}`}></div>
         <div>
            <p className="font-semibold text-white">{transaction.text}</p>
            <p className="text-sm text-gray-400">{transaction.category} - {new Date(transaction.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
         </div>
      </div>
      <div className="flex items-center space-x-2 md:space-x-4">
        <span className={`font-mono font-bold text-lg ${amountColor}`}>{sign} {transaction.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
        {!isVirtual && (
          <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => onEdit(transaction)} className="text-gray-500 hover:text-cyan-400 p-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
              </svg>
            </button>
            <button onClick={() => onDelete(transaction.id)} className="text-gray-500 hover:text-red-400 p-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        )}
      </div>
    </li>
  );
};


const TransactionList: React.FC<TransactionListProps> = ({ transactions, onDeleteTransaction, onEditTransaction, selectedDate, onClearFilter, viewDate }) => {
  
  const monthName = viewDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const title = selectedDate
    ? `Transações de ${new Date(selectedDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}`
    : `Histórico de ${monthName}`;
  
  return (
    <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-cyan-400">{title}</h2>
        {selectedDate && (
          <button onClick={onClearFilter} className="text-sm bg-gray-700 hover:bg-gray-600 text-cyan-400 font-semibold py-1 px-3 rounded-lg transition-colors">
            Limpar
          </button>
        )}
      </div>
      {transactions.length > 0 ? (
        <ul className="space-y-3">
          {transactions.map(transaction => (
            <TransactionItem key={transaction.id === -1 ? `virtual-${transaction.date}` : transaction.id} transaction={transaction} onDelete={onDeleteTransaction} onEdit={onEditTransaction} />
          ))}
        </ul>
      ) : (
        <p className="text-center text-gray-400 py-8">Nenhuma transação encontrada para este período.</p>
      )}
    </div>
  );
};

export default TransactionList;
