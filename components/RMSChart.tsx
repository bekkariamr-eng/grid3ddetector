import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Cell } from 'recharts';

interface RMSChartProps {
  data: number[];
}

export const RMSChart: React.FC<RMSChartProps> = ({ data }) => {
  const chartData = [
    { name: 'Va', value: data[0], color: '#ef4444' },
    { name: 'Vb', value: data[1], color: '#22c55e' },
    { name: 'Vc', value: data[2], color: '#3b82f6' },
  ];

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" />
          <YAxis domain={[0, 1.2]} />
          <Tooltip 
            cursor={{fill: 'transparent'}}
            contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <ReferenceLine y={0.9} stroke="orange" strokeDasharray="3 3" label="Sag Threshold (0.9)" />
          <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={60}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};