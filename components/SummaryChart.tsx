import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Expense, Category, Language, CurrencyCode } from '../types';
import { CATEGORY_COLORS, TRANSLATIONS, CURRENCIES } from '../constants';

interface SummaryChartProps {
  expenses: Expense[];
  language: Language;
  currency: CurrencyCode;
}

export const SummaryChart: React.FC<SummaryChartProps> = ({ expenses, language, currency }) => {
  const t = TRANSLATIONS[language];
  const { symbol, rate } = CURRENCIES[currency];

  const data = useMemo(() => {
    const map = new Map<Category, number>();

    expenses.forEach((e) => {
      // Convert stored USD to selected currency
      const convertedAmount = e.amount * rate;
      const current = map.get(e.category) || 0;
      map.set(e.category, current + convertedAmount);
    });

    return Array.from(map.entries()).map(([key, value]) => ({
      name: t.categories[key],
      originalKey: key, // For color mapping
      value: value,
    })).filter(item => item.value > 0);
  }, [expenses, t, rate]);

  const total = expenses.reduce((acc, curr) => acc + (curr.amount * rate), 0);

  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-400">
        <p>{t.noExpenses}</p>
      </div>
    );
  }

  return (
    <div className="w-full bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">{t.statistics}</h3>
      
      <div className="mb-6 text-center">
        <span className="text-sm text-gray-500 uppercase tracking-wide">{t.total}</span>
        <div className="text-3xl font-bold text-gray-900">{symbol}{total.toFixed(2)}</div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={CATEGORY_COLORS[entry.originalKey as Category]} 
                  stroke="none"
                />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: number) => `${symbol}${value.toFixed(2)}`}
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Legend iconType="circle" verticalAlign="bottom" height={36}/>
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};