
import React from 'react';
import { AIInsight } from '../types';

interface AIAssistantProps {
  onGetInsight: () => void;
  insight: AIInsight | null;
  isLoading: boolean;
}

const LoadingSpinner: React.FC = () => (
    <div className="flex justify-center items-center py-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
    </div>
);

const InsightDisplay: React.FC<{ insight: AIInsight }> = ({ insight }) => (
    <div className="space-y-6 animate-fade-in">
        <div>
            <h4 className="font-semibold text-cyan-400">Pontuação Financeira</h4>
            <div className="flex items-center space-x-2">
                <p className="text-4xl font-bold text-white">{insight.healthScore}<span className="text-2xl text-gray-400">/10</span></p>
            </div>
        </div>
        <div>
            <h4 className="font-semibold text-cyan-400 mb-1">Resumo</h4>
            <p className="text-gray-300">{insight.summary}</p>
        </div>
        <div>
            <h4 className="font-semibold text-cyan-400 mb-2">Principais Despesas</h4>
            <ul className="space-y-1">
                {insight.topCategories.map(cat => (
                    <li key={cat.category} className="flex justify-between text-gray-300">
                        <span>{cat.category}</span>
                        <span className="font-mono">{cat.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                    </li>
                ))}
            </ul>
        </div>
        <div>
            <h4 className="font-semibold text-cyan-400 mb-1">Sugestão de Economia</h4>
            <p className="text-gray-300 bg-gray-700/50 p-3 rounded-lg">{insight.savingsSuggestion}</p>
        </div>
    </div>
);


const AIAssistant: React.FC<AIAssistantProps> = ({ onGetInsight, insight, isLoading }) => {
  return (
    <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
      <h2 className="text-xl font-bold mb-4 text-cyan-400">Assistente AI Financeiro</h2>
      
      <button 
        onClick={onGetInsight}
        disabled={isLoading}
        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:bg-indigo-800 disabled:cursor-not-allowed flex items-center justify-center"
      >
        {isLoading ? 'Analisando...' : 'Analisar Minhas Finanças'}
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
      </button>

      <div className="mt-6 min-h-[200px]">
        {isLoading && <LoadingSpinner />}
        {insight && <InsightDisplay insight={insight} />}
        {!isLoading && !insight && (
            <div className="text-center text-gray-400 py-10">
                <p>Clique no botão acima para obter uma análise detalhada de suas finanças pela IA.</p>
            </div>
        )}
      </div>
    </div>
  );
};

export default AIAssistant;
