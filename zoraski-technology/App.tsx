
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
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'resumo' | 'transacoes' | 'calendario'>('resumo');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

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
      {/* Header with hamburger for mobile drawer */}
      <div className="bg-gray-900 border-b border-gray-800">
        <div className="container mx-auto p-4 lg:p-8 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button aria-label="menu" onClick={() => setIsDrawerOpen(true)} className="p-2 rounded-md hover:bg-gray-800">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-cyan-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <h1 className="text-lg font-bold text-cyan-300">Zoraski</h1>
          </div>
          <div className="hidden md:block">
            <Header />
          </div>
        </div>
      </div>
      <main className="container mx-auto p-4 lg:p-8">
        <div className="space-y-8">
          <ErrorAlert message={error} onDismiss={() => setError(null)} />

          {/* Mobile hero balance (compact) */}
          <div className="block md:hidden">
            <div className="bg-gradient-to-r from-cyan-600 to-indigo-600 p-4 rounded-2xl shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-cyan-100">Saldo</div>
                  <div className="text-2xl font-bold text-white">{balance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                </div>
                <div>
                  <button onClick={() => setIsAddModalOpen(true)} className="bg-white text-cyan-600 px-3 py-2 rounded-lg font-bold">+ Nova</button>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop summary: full width */}
          <div className="hidden md:block">
            <Summary income={income} expense={expense} balance={balance} />
          </div>

          {/* Below: main content with form and transaction list; calendar moved under the form */}
          {/* Mobile tab controls */}
          <div className="md:hidden">
            <div className="bg-gray-800 rounded-2xl p-2 flex justify-around mb-4">
              <button onClick={() => setActiveTab('resumo')} className={`px-3 py-2 rounded-lg ${activeTab === 'resumo' ? 'bg-gray-700 text-cyan-300' : 'text-gray-300'}`}>Resumo</button>
              <button onClick={() => setActiveTab('transacoes')} className={`px-3 py-2 rounded-lg ${activeTab === 'transacoes' ? 'bg-gray-700 text-cyan-300' : 'text-gray-300'}`}>Transações</button>
              <button onClick={() => setActiveTab('calendario')} className={`px-3 py-2 rounded-lg ${activeTab === 'calendario' ? 'bg-gray-700 text-cyan-300' : 'text-gray-300'}`}>Calendário</button>
            </div>
            {activeTab === 'resumo' && (
              <div className="space-y-4">
                <Summary income={income} expense={expense} balance={balance} />
                <SpendingChart transactions={monthlyTransactions} />
                <AIAssistant onGetInsight={handleGetAIInsight} insight={aiInsight} isLoading={isAnalyzing} />
              </div>
            )}
            {activeTab === 'transacoes' && (
              <div className="space-y-4">
                <div className="bg-gray-800 p-4 rounded-2xl">
                  <TransactionList 
                    transactions={displayedTransactions} 
                    onDeleteTransaction={handleDeleteTransaction}
                    onEditTransaction={(transaction) => setEditingTransaction(transaction)}
                    selectedDate={selectedDate}
                    onClearFilter={() => setSelectedDate(null)}
                    viewDate={viewDate}
                  />
                </div>
              </div>
            )}
            {activeTab === 'calendario' && (
              <div className="space-y-4">
                <Calendar 
                  transactions={transactions} 
                  selectedDate={selectedDate}
                  onDateSelect={setSelectedDate} 
                  viewDate={viewDate}
                  onMonthChange={setViewDate}
                />
              </div>
            )}
          </div>

          {/* Desktop layout */}
          <div className="hidden md:grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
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

              <Calendar 
                transactions={transactions} 
                selectedDate={selectedDate}
                onDateSelect={setSelectedDate} 
                viewDate={viewDate}
                onMonthChange={setViewDate}
              />
            </div>

            {/* Sidebar Column: keep assistant and chart */}
            <div className="space-y-8">
              <AIAssistant 
                onGetInsight={handleGetAIInsight}
                insight={aiInsight}
                isLoading={isAnalyzing}
              />
              <SpendingChart transactions={monthlyTransactions} />
            </div>
          </div>
        </div>
      </main>

      {/* Drawer for mobile navigation */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="w-64 bg-gray-800 p-4">
            <button onClick={() => setIsDrawerOpen(false)} className="mb-6 px-2 py-1 text-gray-300">Fechar ×</button>
            <nav className="space-y-3">
              <button onClick={() => { setActiveTab('resumo'); setIsDrawerOpen(false); }} className="block text-left w-full text-cyan-200">🏠 Resumo</button>
              <button onClick={() => { setActiveTab('transacoes'); setIsDrawerOpen(false); }} className="block text-left w-full text-gray-200">📄 Transações</button>
              <button onClick={() => { setActiveTab('calendario'); setIsDrawerOpen(false); }} className="block text-left w-full text-gray-200">📅 Calendário</button>
            </nav>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setIsDrawerOpen(false)} />
        </div>
      )}

      {/* FAB for add on mobile */}
      <div className="fixed bottom-6 right-6 md:hidden">
        <button aria-label="Adicionar" onClick={() => setIsAddModalOpen(true)} className="bg-cyan-500 w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-white text-2xl hover:shadow-2xl transform transition-transform duration-150 active:scale-95">+</button>
      </div>

      {/* Add Transaction Modal (mobile) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setIsAddModalOpen(false)} />
          <div className="bg-gray-800 p-6 rounded-t-2xl md:rounded-2xl w-full md:w-2/3 max-w-2xl z-10">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-cyan-300">Adicionar Nova Transação</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-gray-300">Fechar</button>
            </div>
            <AddTransactionForm onAddTransaction={(data) => { handleAddTransaction(data); setIsAddModalOpen(false); }} viewDate={viewDate} />
          </div>
        </div>
      )}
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
