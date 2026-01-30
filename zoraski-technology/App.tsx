
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Session } from '@supabase/supabase-js';
import { Transaction, TransactionType, AIInsight, AddTransactionPayload } from './types';
import Header from './components/Header';
import Summary from './components/Summary';
import TransactionList from './components/TransactionList';
import AddTransactionForm from './components/AddTransactionForm';
import SpendingChart from './components/SpendingChart';
import AIAssistant from './components/AIAssistant';
import Calendar from './components/Calendar';
import Login from './components/Login';
import ErrorAlert from './components/ErrorAlert';
import EditTransactionModal from './components/EditTransactionModal';
import SalaryModal from './components/SalaryModal';
import { analyzeSpending } from './services/geminiService';
import { supabase } from './services/supabaseClient';

const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [aiInsight, setAiInsight] = useState<AIInsight | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [viewDate, setViewDate] = useState(new Date());
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [monthlySalary, setMonthlySalary] = useState<number>(0);
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);

  useEffect(() => {
    const getSessionAndSalary = async (session: Session) => {
      setSession(session);
      setMonthlySalary(session?.user?.user_metadata?.monthly_salary || 0);
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        getSessionAndSalary(session);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        getSessionAndSalary(session);
      } else {
        setSession(null);
        setMonthlySalary(0);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleError = (error: Error, context: 'carregar' | 'adicionar' | 'deletar' | 'atualizar' | 'salário') => {
      console.error(`Error ${context} transaction(s):`, error);
      if (error.message.includes('column') && error.message.includes('does not exist')) {
         setError(`Erro de banco de dados: Uma coluna necessária não foi encontrada na tabela "transactions". Verifique o esquema da sua tabela no Supabase. Detalhe: ${error.message}`);
      } else if (error.message.includes('violates row-level security policy')) {
         setError(`Erro de permissão: Você não tem autorização para ${context} esta transação. Verifique as políticas de segurança (RLS) do banco de dados.`);
      } else {
        setError(`Falha ao ${context} transação: ${error.message}`);
      }
  }

  const fetchTransactions = useCallback(async () => {
    if (!session) return;
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false });

    if (error) {
      handleError(error as unknown as Error, 'carregar');
    } else {
      setError(null);
      setTransactions(data || []);
    }
  }, [session]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const monthlyTransactions = useMemo(() => {
    const realTransactions = transactions.filter(t => {
      const transactionDate = new Date(t.date + 'T00:00:00Z');
      return transactionDate.getUTCFullYear() === viewDate.getUTCFullYear() &&
             transactionDate.getUTCMonth() === viewDate.getUTCMonth();
    });

    if (monthlySalary > 0 && session?.user) {
      const virtualSalaryTransaction: Transaction = {
        id: -1, 
        user_id: session.user.id,
        text: 'Salário Fixo Mensal',
        amount: monthlySalary,
        type: TransactionType.INCOME,
        category: 'Salário',
        date: new Date(Date.UTC(viewDate.getUTCFullYear(), viewDate.getUTCMonth(), 1)).toISOString().split('T')[0]
      };
      return [virtualSalaryTransaction, ...realTransactions];
    }

    return realTransactions;
  }, [transactions, viewDate, monthlySalary, session]);

  const { income, expense, balance } = useMemo(() => {
    const income = monthlyTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((acc, t) => acc + t.amount, 0);
    const expense = monthlyTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((acc, t) => acc + t.amount, 0);
    return { income, expense, balance: income - expense };
  }, [monthlyTransactions]);
  
  const displayedTransactions = useMemo(() => {
    const sortedMonthly = [...monthlyTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    if (!selectedDate) {
      return sortedMonthly;
    }
    return sortedMonthly.filter(t => t.date === selectedDate);
  }, [monthlyTransactions, selectedDate]);

  const handleAddTransaction = async (data: AddTransactionPayload) => {
    if (!session) {
        setError('Você precisa estar logado para adicionar uma transação.');
        return;
    }
    const { user } = session;

    const { date, recurringMonths, isRecurring, ...rest } = data;
    const newTransactionsPayload: Omit<Transaction, 'id' | 'user_id'>[] = [];
    
    const [year, month, day] = data.date.split('-').map(Number);
    const originalUtcDate = new Date(Date.UTC(year, month - 1, day));
    const originalUtcDay = originalUtcDate.getUTCDate();

    for (let i = 0; i < recurringMonths; i++) {
        const targetMonth = originalUtcDate.getUTCMonth() + i;
        const targetYear = originalUtcDate.getUTCFullYear() + Math.floor(targetMonth / 12);
        const finalMonth = targetMonth % 12;

        const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, finalMonth + 1, 0)).getUTCDate();
        
        const finalDay = Math.min(originalUtcDay, lastDayOfTargetMonth);

        const transactionDate = new Date(Date.UTC(targetYear, finalMonth, finalDay));

        const newTransaction = {
            ...rest,
            date: transactionDate.toISOString().split('T')[0],
        };
        newTransactionsPayload.push(newTransaction);
    }
    
    const payloadForSupabase = newTransactionsPayload.map(t => ({
      ...t,
      user_id: user.id,
    }));

    const { error } = await supabase.from('transactions').insert(payloadForSupabase);

    if (error) {
      handleError(error as unknown as Error, 'adicionar');
    } else {
      setError(null);
      await fetchTransactions();
    }
  };
  
  const handleDeleteTransaction = async (id: number) => {
    if (id === -1) return;
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) {
      handleError(error as unknown as Error, 'deletar');
    } else {
      setError(null);
      await fetchTransactions();
    }
  };
  
  const handleUpdateTransaction = async (id: number, updatedData: Omit<Transaction, 'id'>) => {
    const { error } = await supabase
      .from('transactions')
      .update(updatedData)
      .eq('id', id);

    if (error) {
      handleError(error as unknown as Error, 'atualizar');
    } else {
      setError(null);
      await fetchTransactions();
      setEditingTransaction(null);
    }
  };

  const handleUpdateSalary = async (newSalary: number) => {
    const { data, error } = await supabase.auth.updateUser({
      data: { monthly_salary: newSalary }
    });

    if (error) {
      handleError(error as unknown as Error, 'salário');
    } else {
      setMonthlySalary(data.user?.user_metadata?.monthly_salary || 0);
      setIsSalaryModalOpen(false);
    }
  };
  
  const handleGetAIInsight = useCallback(async () => {
    if (transactions.length === 0) {
      setError("Adicione algumas transações primeiro para obter uma análise.");
      return;
    }
    setIsAnalyzing(true);
    setError(null);
    setAiInsight(null);
    try {
      const insight = await analyzeSpending(transactions);
      setAiInsight(insight);
    } catch (err) {
      console.error(err);
      setError("Falha ao obter insights da IA. Verifique sua chave de API e tente novamente.");
    } finally {
      setIsAnalyzing(false);
    }
  }, [transactions]);

  if (loading) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-400"></div>
        </div>
    );
  }

  if (!session) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <Header />
      <main className="container mx-auto p-4 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-8">
            <ErrorAlert message={error} onDismiss={() => setError(null)} />
            <div className="flex justify-end">
              <button
                onClick={() => setIsSalaryModalOpen(true)}
                className="bg-gray-700 hover:bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center space-x-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8.433 7.418c.158-.103.346-.196.567-.267v1.698a2.5 2.5 0 00-1.168-.217c-.32.006-.63.043-.928.121.29-.734.756-1.392 1.35-1.879zM10 2.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM10 15a7.5 7.5 0 110-15 7.5 7.5 0 010 15z" />
                  <path d="M10 8.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM8.832 7.184a2.5 2.5 0 001.168.217V5.533a3.501 3.501 0 01-1.35 1.879c.298-.078.608-.115.928-.121z" />
                </svg>
                <span>Gerenciar Salário</span>
              </button>
            </div>
            <Summary income={income} expense={expense} balance={balance} />
            <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
              <h2 className="text-xl font-bold mb-4 text-cyan-400">Adicionar Nova Transação</h2>
              <AddTransactionForm onAddTransaction={handleAddTransaction} viewDate={viewDate} />
            </div>
            <TransactionList 
              transactions={displayedTransactions} 
              onDeleteTransaction={handleDeleteTransaction}
              onEditTransaction={(transaction) => setEditingTransaction(transaction)}
              selectedDate={selectedDate}
              onClearFilter={() => setSelectedDate(null)}
              viewDate={viewDate}
            />
          </div>
          
          {/* Sidebar Column */}
          <div className="space-y-8">
            <AIAssistant 
              onGetInsight={handleGetAIInsight}
              insight={aiInsight}
              isLoading={isAnalyzing}
            />
            <Calendar 
              transactions={transactions} 
              selectedDate={selectedDate}
              onDateSelect={setSelectedDate} 
              viewDate={viewDate}
              onMonthChange={setViewDate}
            />
            <SpendingChart transactions={monthlyTransactions} />
          </div>
        </div>
      </main>
      {editingTransaction && (
        <EditTransactionModal 
          transaction={editingTransaction}
          onUpdate={handleUpdateTransaction}
          onClose={() => setEditingTransaction(null)}
        />
      )}
      <SalaryModal
        isOpen={isSalaryModalOpen}
        onClose={() => setIsSalaryModalOpen(false)}
        onSave={handleUpdateSalary}
        currentSalary={monthlySalary}
      />
    </div>
  );
};

export default App;
