
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, AIInsight } from '../types';

if (!process.env.API_KEY) {
  console.error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "Um resumo breve de 2-3 frases sobre os padrões de gastos e receitas do usuário."
    },
    topCategories: {
      type: Type.ARRAY,
      description: "Uma matriz das 3 principais categorias de despesas, cada uma com o nome da categoria e o valor total gasto.",
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          amount: { type: Type.NUMBER }
        },
        required: ["category", "amount"]
      }
    },
    savingsSuggestion: {
      type: Type.STRING,
      description: "Uma sugestão específica e acionável de como o usuário poderia economizar dinheiro, com base em seus gastos."
    },
    healthScore: {
      type: Type.INTEGER,
      description: "Uma pontuação inteira de 1 a 10 (1 sendo ruim, 10 sendo excelente) representando a saúde financeira com base nos dados fornecidos."
    }
  },
  required: ["summary", "topCategories", "savingsSuggestion", "healthScore"]
};

export const analyzeSpending = async (transactions: Transaction[]): Promise<AIInsight> => {
  const simplifiedTransactions = transactions.map(({ text, amount, type, category, date }) => ({ text, amount, type, category, date }));

  const prompt = `
    Você é um analista financeiro especialista. Sua tarefa é analisar a seguinte lista de transações financeiras e fornecer insights em um formato JSON estruturado. O usuário está procurando um resumo claro, conciso e acionável de sua atividade financeira.

    Transações:
    ${JSON.stringify(simplifiedTransactions, null, 2)}

    Com base nessas transações, forneça o seguinte:
    1. **summary**: Um resumo breve de 2-3 frases sobre os padrões de gastos e receitas do usuário.
    2. **topCategories**: Uma matriz das 3 principais categorias de despesas, cada uma com o nome da categoria e o valor total gasto.
    3. **savingsSuggestion**: Uma sugestão específica e acionável de como o usuário poderia economizar dinheiro, com base em seus gastos.
    4. **healthScore**: Uma pontuação inteira de 1 a 10 (1 sendo ruim, 10 sendo excelente) representando a saúde financeira com base nos dados fornecidos, considerando a proporção entre receitas e despesas.

    Não inclua quaisquer observações introdutórias ou conclusivas fora da estrutura JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
      },
    });

    const jsonText = response.text.trim();
    const parsedInsight: AIInsight = JSON.parse(jsonText);
    return parsedInsight;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to get insights from AI. Check API key and network.");
  }
};
