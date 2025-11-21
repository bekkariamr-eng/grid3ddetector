import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { SimulationDataPoint } from '../types';

interface WaveformChartProps {
  data: SimulationDataPoint[];
}

export const WaveformChart: React.FC<WaveformChartProps> = ({ data }) => {
  // Downsample for rendering performance if needed, though <2000 points is usually fine for Recharts
  const displayData = data; 

  return (
    <div className="h-[350px] w-full bg-white rounded-lg">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={displayData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="time" 
            type="number" 
            domain={[0, 'auto']} 
            tickFormatter={(tick) => tick.toFixed(2)} 
            label={{ value: 'Time (s)', position: 'insideBottomRight', offset: -5 }}
          />
          <YAxis domain={[-1.5, 1.5]} />
          <Tooltip 
             labelFormatter={(label) => `Time: ${Number(label).toFixed(3)}s`}
             contentStyle={{ fontSize: '12px' }}
          />
          <Legend verticalAlign="top" height={36}/>
          <Line type="monotone" dataKey="va" stroke="#ef4444" dot={false} strokeWidth={2} name="Phase A" isAnimationActive={false} />
          <Line type="monotone" dataKey="vb" stroke="#22c55e" dot={false} strokeWidth={2} name="Phase B" isAnimationActive={false} />
          <Line type="monotone" dataKey="vc" stroke="#3b82f6" dot={false} strokeWidth={2} name="Phase C" isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};