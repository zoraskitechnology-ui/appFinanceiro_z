
import React from 'react';

interface SummaryProps {
  income: number;
  expense: number;
  balance: number;
}

// FIX: Replaced JSX.Element with React.ReactElement to resolve "Cannot find namespace 'JSX'" error.
const SummaryCard: React.FC<{ title: string; amount: number; colorClass: string; icon: React.ReactElement }> = ({ title, amount, colorClass, icon }) => (
  <div className="bg-gray-800 p-6 rounded-2xl flex items-center space-x-4 shadow-lg transition-transform hover:scale-105">
    <div className={`p-3 rounded-full ${colorClass.replace('text-', 'bg-').replace('400', '400/20')}`}>
      {icon}
    </div>
    <div>
      <h3 className="text-sm font-medium text-gray-400">{title}</h3>
      <p className={`text-2xl font-bold ${colorClass}`}>
        {amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
      </p>
    </div>
  </div>
);


const Summary: React.FC<SummaryProps> = ({ income, expense, balance }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
       <SummaryCard 
        title="Receita Total" 
        amount={income} 
        colorClass="text-green-400"
        icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>}
      />
      <SummaryCard 
        title="Despesa Total" 
        amount={expense} 
        colorClass="text-red-400"
        icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 12H6" /></svg>}
      />
      <SummaryCard 
        title="Saldo" 
        amount={balance} 
        colorClass={balance >= 0 ? 'text-cyan-400' : 'text-orange-400'}
        icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 6v10a2 2 0 002 2h8a2 2 0 002-2V12l3-6H3z" /></svg>}
      />
    </div>
  );
};

export default Summary;
