
import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Transaction, TransactionType } from '../types';

interface SpendingChartProps {
  transactions: Transaction[];
}

const COLORS = ['#06b6d4', '#8b5cf6', '#ec4899', '#f97316', '#10b981', '#3b82f6', '#f59e0b'];

const SpendingChart: React.FC<SpendingChartProps> = ({ transactions }) => {
  const chartData = useMemo(() => {
    const expenseData = transactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {} as { [key: string]: number });
    
    return Object.entries(expenseData).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  if (chartData.length === 0) {
    return (
      <div className="bg-gray-800 p-6 rounded-2xl shadow-lg text-center">
        <h2 className="text-xl font-bold mb-4 text-cyan-400">Análise de Despesas</h2>
        <p className="text-gray-400 py-16">Adicione algumas despesas para ver o gráfico.</p>
      </div>
    )
  }

  return (
    <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
      <h2 className="text-xl font-bold mb-4 text-cyan-400">Análise de Despesas</h2>
      <div style={{ width: '100%', height: 300 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
              nameKey="name"
              stroke="none"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#1f2937',
                border: '1px solid #4b5563',
                borderRadius: '0.75rem'
              }}
              itemStyle={{ color: '#d1d5db' }}
              formatter={(value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            />
            <Legend iconType="circle" />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default SpendingChart;
