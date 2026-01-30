
import React, { useMemo } from 'react';
import { Transaction, TransactionType } from '../types';

interface CalendarProps {
  transactions: Transaction[];
  selectedDate: string | null;
  onDateSelect: (date: string) => void;
  viewDate: Date;
  onMonthChange: React.Dispatch<React.SetStateAction<Date>>;
}

const Calendar: React.FC<CalendarProps> = ({ transactions, selectedDate, onDateSelect, viewDate, onMonthChange }) => {

  const transactionsByDate = useMemo(() => {
    return transactions.reduce((acc, t) => {
      const date = t.date;
      if (!acc[date]) acc[date] = [];
      acc[date].push(t);
      return acc;
    }, {} as Record<string, Transaction[]>);
  }, [transactions]);
  
  const changeMonth = (offset: number) => {
    onMonthChange(prev => {
      const newDate = new Date(Date.UTC(prev.getUTCFullYear(), prev.getUTCMonth() + offset, 15));
      return newDate;
    });
  };

  const renderHeader = () => (
    <div className="flex justify-between items-center mb-4">
      <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-gray-700 transition-colors">&lt;</button>
      <h3 className="font-bold text-lg">
        {viewDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
      </h3>
      <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-gray-700 transition-colors">&gt;</button>
    </div>
  );

  const renderDays = () => {
    const days = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    return (
      <div className="grid grid-cols-7 text-center text-xs text-gray-400 font-bold mb-2">
        {days.map((day, i) => <div key={`${day}-${i}`}>{day}</div>)}
      </div>
    );
  };
  
  const renderCells = () => {
    const monthStart = new Date(Date.UTC(viewDate.getUTCFullYear(), viewDate.getUTCMonth(), 1));
    const startDate = new Date(monthStart);
    startDate.setUTCDate(startDate.getUTCDate() - startDate.getUTCDay());
    
    const cells = [];
    const localToday = new Date();
    const today = new Date(Date.UTC(localToday.getFullYear(), localToday.getMonth(), localToday.getDate()));

    for (let i = 0; i < 42; i++) {
      const currentDate = new Date(startDate);
      currentDate.setUTCDate(startDate.getUTCDate() + i);
      const dateStr = currentDate.toISOString().split('T')[0];
      
      const isCurrentMonth = currentDate.getUTCMonth() === viewDate.getUTCMonth();
      const isToday = currentDate.getTime() === today.getTime();
      const isSelected = selectedDate === dateStr;
      
      const dayTransactions = transactionsByDate[dateStr];
      const hasIncome = dayTransactions?.some(t => t.type === TransactionType.INCOME);
      const hasExpense = dayTransactions?.some(t => t.type === TransactionType.EXPENSE);

      cells.push(
        <div key={dateStr} className="flex justify-center items-center py-1">
          <button
            onClick={() => onDateSelect(dateStr)}
            className={`
              w-10 h-10 rounded-full flex flex-col justify-center items-center transition-colors
              ${!isCurrentMonth ? 'text-gray-600' : 'text-gray-200'}
              ${isSelected ? 'bg-cyan-500 text-white font-bold' : isToday ? 'bg-gray-700' : 'hover:bg-gray-700/50'}
            `}
          >
            <span>{currentDate.getUTCDate()}</span>
            <div className="flex space-x-0.5 h-1 mt-0.5">
                {hasIncome && <div className="w-1 h-1 bg-green-500 rounded-full"></div>}
                {hasExpense && <div className="w-1 h-1 bg-red-500 rounded-full"></div>}
            </div>
          </button>
        </div>
      );
    }
    return <div className="grid grid-cols-7">{cells}</div>;
  };

  return (
    <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
      <h2 className="text-xl font-bold mb-4 text-cyan-400">Calendário</h2>
      {renderHeader()}
      {renderDays()}
      {renderCells()}
    </div>
  );
};

export default Calendar;
