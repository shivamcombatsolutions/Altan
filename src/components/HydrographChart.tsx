import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { AppData } from '../App';
import { calculateHydrographData } from '../utils/hydrographCalculations';

type HydrographChartProps = {
  data: AppData;
  onNext: () => void;
  onBack: () => void;
};

export function HydrographChart({ data, onNext, onBack }: HydrographChartProps) {
  const chartData = calculateHydrographData(data);

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <h3 className="text-gray-900 mb-6 pb-3 border-b border-gray-200">Volume Over Time</h3>
        
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="minutes"
                label={{ value: 'Time (Minutes)', position: 'insideBottom', offset: -5 }}
                stroke="#6b7280"
              />
              <YAxis
                label={{ value: 'Volume (L)', angle: -90, position: 'insideLeft' }}
                stroke="#6b7280"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                }}
              />
              <Legend
                verticalAlign="top"
                height={36}
                wrapperStyle={{ paddingBottom: '20px' }}
              />
              <Line
                type="monotone"
                dataKey="inflowVolume"
                name="Inflow Volume"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="drainage"
                name="Drainage⁵"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="orificeDischarge"
                name="Orifice Discharge⁶"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="netVolume"
                name="Net Volume"
                stroke="#8b5cf6"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="volumeRequired"
                name="Volume Required"
                stroke="#ef4444"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart Legend Information */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <p className="text-sm text-gray-700">
          This hydrograph shows the volume accumulation over time during the design storm event.
          The Net Volume (purple line) must remain below the Volume Required (red dashed line) for the design to pass.
        </p>
      </div>

      {/* Footer Actions */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="px-6 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
        
        <button
          onClick={onNext}
          className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          View Calculation Table
        </button>
      </div>
    </div>
  );
}