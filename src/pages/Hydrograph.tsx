import React, { useMemo } from 'react';
import { useAppData } from '../context/DataContext';
import { Card } from '../components/ui/card';
import { ScrollArea } from '../components/ui/scroll-area';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { calculateHydrographData } from '../utils/hydrographCalculations';

export function Hydrograph() {
  const { data } = useAppData();

  const hydrographData = useMemo(() => {
    const rawData = calculateHydrographData(data);
    // Ensure each data point has a unique identifier
    return rawData.map((point, index) => ({
      ...point,
      id: `point-${index}`, // Add unique ID for React keys
    }));
  }, [data]);

  const peakVolume = useMemo(() => {
    return Math.max(...hydrographData.map(d => d.netVolume || 0));
  }, [hydrographData]);
  
  const peakTime = useMemo(() => {
    return hydrographData.find(d => d.netVolume === peakVolume)?.minutes || 0;
  }, [hydrographData, peakVolume]);

  return (
    <div className="flex h-full">
      {/* Center Panel */}
      <div className="flex-1 bg-[#F5F7FA] p-6 overflow-y-auto">
        <ScrollArea className="h-full">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Peak Summary */}
            <Card className="p-6 bg-gradient-to-r from-[#003A8F] to-[#4DA6FF] text-white">
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">Peak Storage Required</div>
                  <div className="text-2xl font-semibold">{(peakVolume / 1000).toFixed(2)} m³</div>
                  <div className="text-xs text-[#E6F2FF] mt-1">{peakVolume.toFixed(0)} L</div>
                </div>
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">Time to Peak</div>
                  <div className="text-2xl font-semibold">{peakTime} min</div>
                </div>
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">Storm Duration</div>
                  <div className="text-2xl font-semibold">{data.maxStormDuration} min</div>
                </div>
              </div>
            </Card>

            {/* Hydrograph Chart */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-[#003A8F] mb-4">Storage Volume Hydrograph</h3>
              
              <div className="w-full h-[500px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hydrographData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E0E4E8" />
                    <XAxis 
                      dataKey="minutes" 
                      label={{ value: 'Time (minutes)', position: 'insideBottom', offset: -5 }}
                      stroke="#4A5568"
                    />
                    <YAxis 
                      label={{ value: 'Volume (L)', angle: -90, position: 'insideLeft' }}
                      stroke="#4A5568"
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #E0E4E8',
                        borderRadius: '6px'
                      }}
                    />
                    <Legend />
                    <ReferenceLine 
                      key="peak-line"
                      y={peakVolume} 
                      stroke="#DC2626" 
                      strokeDasharray="5 5"
                      label={{ value: `Peak: ${peakVolume.toFixed(0)}L`, fill: '#DC2626', fontSize: 12 }}
                    />
                    <Line 
                      key="net-volume-line"
                      type="monotone" 
                      dataKey="netVolume" 
                      stroke="#003A8F" 
                      strokeWidth={3}
                      name="Net Storage"
                      dot={false}
                    />
                    <Line 
                      key="inflow-line"
                      type="monotone" 
                      dataKey="inflowVolume" 
                      stroke="#4DA6FF" 
                      strokeWidth={2}
                      name="Inflow"
                      dot={false}
                    />
                    <Line 
                      key="drainage-line"
                      type="monotone" 
                      dataKey="drainage" 
                      stroke="#2BB673" 
                      strokeWidth={2}
                      name="Drainage"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-sm text-[#4A5568]">
                  The hydrograph shows cumulative storage volume required over time. Peak storage occurs at {peakTime} minutes 
                  when inflow exceeds drainage capacity.
                </div>
              </div>
            </Card>

            {/* Flow Analysis */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-[#003A8F] mb-4">Flow Analysis</h3>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">Max Inflow Rate</div>
                  <div className="text-lg font-semibold text-[#003A8F]">
                    {Math.max(...hydrographData.map(d => d.inflowVolume / 60)).toFixed(2)} L/s
                  </div>
                </div>
                
                <div className="p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">Avg Drainage</div>
                  <div className="text-lg font-semibold text-[#003A8F]">
                    {(data.dischargeAllowance + (data.soilPermeability * 10 / 3600)).toFixed(2)} L/s
                  </div>
                </div>
                
                <div className="p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">Total Inflow</div>
                  <div className="text-lg font-semibold text-[#003A8F]">
                    {(hydrographData[hydrographData.length - 1]?.inflowVolume / 1000 || 0).toFixed(2)} m³
                  </div>
                </div>
                
                <div className="p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">Design AEP</div>
                  <div className="text-lg font-semibold text-[#003A8F]">
                    {data.annualExceedanceProbability}
                  </div>
                </div>
              </div>
            </Card>

            {/* Engineering Notes */}
            <Card className="p-6 bg-[#E6F2FF] border-[#4DA6FF]">
              <h4 className="font-semibold text-[#003A8F] mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-[#4DA6FF] rounded-full"></span>
                Hydrograph Analysis Notes
              </h4>
              <ul className="space-y-2 text-sm text-[#4A5568]">
                <li>• Calculations based on Rational Method and IFD curve analysis</li>
                <li>• Peak storage requirement determines minimum system capacity</li>
                <li>• Drainage includes both infiltration and discharge allowances</li>
                <li>• Time to peak influenced by catchment size and rainfall intensity</li>
                <li>• Design must accommodate full peak volume for compliance</li>
              </ul>
            </Card>
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel */}
      <aside className="w-80 bg-white border-l border-[#E0E4E8] p-6 overflow-y-auto hidden xl:block">
        <div className="space-y-6">
          <div>
            <h3 className="font-semibold text-[#003A8F] mb-3">Peak Analysis</h3>
            <div className="space-y-3">
              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Peak Volume</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {peakVolume.toFixed(0)} L
                </div>
                <div className="text-xs text-[#4A5568] mt-1">
                  {(peakVolume / 1000).toFixed(3)} m³
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Time to Peak</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {peakTime} minutes
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Critical Duration</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {data.maxStormDuration} minutes
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E0E4E8] pt-6">
            <h3 className="font-semibold text-[#003A8F] mb-3">Calculation Method</h3>
            <div className="text-xs text-[#4A5568] space-y-2">
              <div className="p-2 bg-[#F5F7FA] rounded">
                <div className="font-medium text-[#1A202C]">Rainfall Intensity</div>
                <div>IFD formula with climate allowance</div>
              </div>
              <div className="p-2 bg-[#F5F7FA] rounded">
                <div className="font-medium text-[#1A202C]">Runoff Calculation</div>
                <div>Rational method Q = CIA</div>
              </div>
              <div className="p-2 bg-[#F5F7FA] rounded">
                <div className="font-medium text-[#1A202C]">Storage Analysis</div>
                <div>Time-series volume balance</div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E0E4E8] pt-6">
            <h3 className="font-semibold text-[#003A8F] mb-3">Data Export</h3>
            <div className="space-y-2">
              <button className="w-full p-2 text-sm bg-[#F5F7FA] hover:bg-[#E6F2FF] rounded border border-[#E0E4E8] text-[#003A8F] transition-colors">
                Export Chart (PNG)
              </button>
              <button className="w-full p-2 text-sm bg-[#F5F7FA] hover:bg-[#E6F2FF] rounded border border-[#E0E4E8] text-[#003A8F] transition-colors">
                Export Data (CSV)
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}