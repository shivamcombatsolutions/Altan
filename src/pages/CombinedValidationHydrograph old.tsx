import React, { useMemo, useEffect, useState } from 'react';
import { useAppData } from '../context/DataContext';
import { Card } from '../components/ui/card';
import { ScrollArea } from '../components/ui/scroll-area';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle, XCircle } from 'lucide-react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router';
import { Button } from '../components/ui/button';

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export function CombinedValidationHydrograph() {
   const navigate = useNavigate()
  const { data } = useAppData();
const { projectId } = useParams();
  const [graphData, setGraphData] = useState<any[]>([]);
  const [volumeRequired, setVolumeRequired] = useState(0);
  const [volumeProvided, setVolumeProvided] = useState(0);
  const [loading, setLoading] = useState(true);

  // ✅ FETCH API DATA (ONLY CHANGE YOU WANTED)
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(
          `${BASE_URL}/stormwater/${projectId}`
        );

        const tank = res.data.data.tank_outputs;

        // ✅ volumes from API
        setVolumeRequired(tank.volume_required || 0);
        setVolumeProvided(tank.volume_provided || 0);

        const graph = tank.graph;

        // ✅ graph mapping (IMPORTANT)
        const formatted = graph.minutes.map(
          (min: number, i: number) => ({
            minutes: min,
            inflowVolume: graph.inflow_volume[i] ?? 0,
            drainage: graph.drainage[i] ?? 0,
            netVolume: graph.net_volume[i] ?? 0,
            orifice: graph.orifice_discharge[i] ?? 0,
            id: `point-${i}`
          })
        );

        setGraphData(formatted);
      } catch (err) {
        console.error('API Error:', err);
      } finally {
        setLoading(false);
      }
    };

    if (data.projectId) fetchData();
  }, [data.projectId]);
 localStorage.setItem("volumeRequired", String(volumeRequired))
  // ✅ PEAK CALCULATIONS (FROM API DATA)
  const peakVolume = useMemo(() => {
    return Math.max(...graphData.map(d => d.netVolume || 0), 0);
  }, [graphData]);

  const peakTime = useMemo(() => {
    return graphData.find(d => d.netVolume === peakVolume)?.minutes || 0;
  }, [graphData, peakVolume]);

  // ✅ DESIGN LOGIC SAME
  const designPasses = volumeProvided >= volumeRequired;
  const utilizationRatio =
    volumeProvided > 0 ? (volumeRequired / volumeProvided) * 100 : 0;
  const surplus =volumeRequired;

  const checks = [
    {
      id: 'project',
      label: 'Project Setup Complete',
      pass: data.projectName && data.projectLocation,
      message: data.projectName
        ? 'Project details configured'
        : 'Missing project information'
    },
    {
      id: 'catchment',
      label: 'Catchment Areas Defined',
      pass: data.catchmentAreas.some(a => a.area > 0),
      message: data.catchmentAreas.some(a => a.area > 0)
        ? 'Catchment configured'
        : 'No catchment areas defined'
    },
    {
      id: 'volume',
      label: 'Storage Volume Check',
      pass: designPasses,
      message: designPasses
        ? `Provided: ${(volumeProvided)}m³ ≥ Required: ${(volumeRequired)}m³`
        : `FAIL: Provided ${(volumeProvided)}m³ < Required ${(volumeRequired)}m³`
    },
    {
      id: 'product',
      label: 'Product Configuration',
      pass: data.moduleType && data.stackConfiguration,
      message: data.moduleType
        ? `${data.moduleType} ${data.stackConfiguration}`
        : 'Product not selected'
    }
  ];

  const allChecksPassed = checks.every(c => c.pass);
const handleSubmit = async () => {
   navigate(`/project/product/${projectId}`)
}
// const handleNext = async () => {
//   console.log('Tank Inputs Next clicked', data.projectId)

//   if (!data.projectId) {
//     setApiError('Project ID missing. Go back and select project.')
//     navigate('/dashboard')
//     return
//   }

//   const ok = await submitTankInputs()

//   if (ok) {
//     navigate(`/project/validation/${projectId}`)
//   }
// }
  return (
    <>
    
    <div className="flex h-full">
      {/* Center Panel */}
      <div className="flex-1 bg-[#F5F7FA] p-6 overflow-y-auto">
        <ScrollArea className="h-full">
          <div className="max-w-6xl mx-auto space-y-6">

              <Card className={`p-6 ${
              allChecksPassed && designPasses
                ? 'bg-gradient-to-r from-[#2BB673] to-[#22c55e]'
                : !designPasses
                ? 'bg-gradient-to-r from-[#DC2626] to-[#ef4444]'
                : 'bg-gradient-to-r from-[#F59E0B] to-[#f59e0b]'
            } text-white`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-white/80 mb-1">Design Status</div>
                  <div className="text-3xl font-semibold flex items-center gap-3">
                    {allChecksPassed && designPasses ? (
                      <>
                        <CheckCircle className="w-8 h-8" />
                        PASS
                      </>
                    ) : !designPasses ? (
                      <>
                        <XCircle className="w-8 h-8" />
                        FAIL
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-8 h-8" />
                        WARNING
                      </>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-white/80 mb-1">Utilization</div>
                  <div className="text-3xl font-semibold">
                    {utilizationRatio.toFixed(1)}%
                  </div>
                </div>
              </div>
            </Card>

              {/* Volume Comparison */}
                        <Card className="p-6">
                          <h3 className="text-lg font-semibold text-[#003A8F] mb-4">Storage Volume Analysis</h3>
                          
                          <div className="grid grid-cols-3 gap-6 mb-6">
                            <div className="p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                              <div className="text-xs text-[#4A5568] mb-1">Volume Required</div>
                              <div className="text-2xl font-semibold text-[#003A8F]">
                                {(volumeRequired)} m³
                              </div>
                              <div className="text-xs text-[#4A5568] mt-1">{volumeRequired} L</div>
                            </div>
            
                            <div className="p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                              <div className="text-xs text-[#4A5568] mb-1">Volume Provided</div>
                              <div className="text-2xl font-semibold text-[#003A8F]">
                                {(volumeProvided)} m³
                              </div>
                              <div className="text-xs text-[#4A5568] mt-1">{volumeProvided} L</div>
                            </div>
            
                            <div className={`p-4 rounded border ${
                              surplus >= 0 
                                ? 'bg-green-50 border-green-200' 
                                : 'bg-red-50 border-red-200'
                            }`}>
                              <div className="text-xs text-[#4A5568] mb-1">
                                {surplus >= 0 ? 'Surplus' : 'Deficit'}
                              </div>
                              <div className={`text-2xl font-semibold ${
                                surplus >= 0 ? 'text-[#2BB673]' : 'text-[#DC2626]'
                              }`}>
                                {Math.abs(surplus )} m³
                              </div>
                              <div className="text-xs text-[#4A5568] mt-1">
                                {Math.abs(surplus).toFixed(0)} L
                              </div>
                            </div>
                          </div>
            
                          {/* Visual Bar */}
                          <div className="relative h-12 bg-[#E0E4E8] rounded-lg overflow-hidden">
                            <div 
                              className="absolute inset-y-0 left-0 bg-[#DC2626] flex items-center justify-center text-white text-sm font-medium"
                              style={{ width: `${Math.min(utilizationRatio, 100)}%` }}
                            >
                              {utilizationRatio > 20 && `${utilizationRatio.toFixed(1)}% Required`}
                            </div>
                            {volumeProvided > volumeRequired && (
                              <div 
                                className="absolute inset-y-0 left-0 bg-[#2BB673] flex items-center justify-end pr-3 text-white text-sm font-medium"
                                style={{ width: '100%' }}
                              >
                                {utilizationRatio <= 20 && `${utilizationRatio.toFixed(1)}% Required`}
                              </div>
                            )}
                          </div>
                          <div className="flex justify-between text-xs text-[#4A5568] mt-2">
                            <span>0 L</span>
                            <span>{volumeProvided.toFixed(0)} L Provided</span>
                          </div>
                        </Card>

                         {/* Validation Checks */}
                                    {/* <Card className="p-6">
                                      <h3 className="text-lg font-semibold text-[#003A8F] mb-4">Design Validation Checks</h3>
                                      
                                      <div className="space-y-3">
                                        {checks.map((check) => (
                                          <div 
                                            key={check.id}
                                            className={`p-4 rounded border-2 flex items-start gap-3 ${
                                              check.pass 
                                                ? 'bg-green-50 border-green-200' 
                                                : 'bg-red-50 border-red-200'
                                            }`}
                                          >
                                            <div className="mt-0.5">
                                              {check.pass ? (
                                                <CheckCircle className="w-5 h-5 text-[#2BB673]" />
                                              ) : (
                                                <XCircle className="w-5 h-5 text-[#DC2626]" />
                                              )}
                                            </div>
                                            <div className="flex-1">
                                              <div className="font-semibold text-[#1A202C]">{check.label}</div>
                                              <div className="text-sm text-[#4A5568] mt-1">{check.message}</div>
                                            </div>
                                            <div className={`px-3 py-1 rounded text-xs font-medium ${
                                              check.pass 
                                                ? 'bg-[#2BB673] text-white' 
                                                : 'bg-[#DC2626] text-white'
                                            }`}>
                                              {check.pass ? 'PASS' : 'FAIL'}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </Card> */}

                                    {/* Recommendations */}
                                                {/* {!designPasses && (
                                                  <Card className="p-6 bg-red-50 border-2 border-red-200">
                                                    <h3 className="text-lg font-semibold text-[#DC2626] mb-4 flex items-center gap-2">
                                                      <AlertTriangle className="w-5 h-5" />
                                                      Design Recommendations
                                                    </h3>
                                                    <ul className="space-y-2 text-sm text-[#4A5568]">
                                                      <li>• <strong>Increase system size:</strong> Upgrade stack configuration or length constraint</li>
                                                      <li>• <strong>Add storage:</strong> Include soakwells, pipes, or ponding areas</li>
                                                      <li>• <strong>Reduce catchment:</strong> Consider permeable surfaces or staged development</li>
                                                      <li>• <strong>Increase discharge:</strong> If permitted, increase discharge allowance</li>
                                                    </ul>
                                                  </Card>
                                                )} */}
                                    
                                                {/* Engineering Certification */}
                                                {/* <Card className="p-6 bg-[#E6F2FF] border-[#4DA6FF]">
                                                  <h4 className="font-semibold text-[#003A8F] mb-2 flex items-center gap-2">
                                                    <span className="w-2 h-2 bg-[#4DA6FF] rounded-full"></span>
                                                    Engineering Certification
                                                  </h4>
                                                  <p className="text-sm text-[#4A5568] mb-4">
                                                    This design check validates storage capacity only. Complete engineering certification requires:
                                                  </p>
                                                  <ul className="space-y-2 text-sm text-[#4A5568]">
                                                    <li>• Structural adequacy and load bearing capacity</li>
                                                    <li>• Hydraulic calculations and pipe sizing</li>
                                                    <li>• Geotechnical assessment and soil suitability</li>
                                                    <li>• Local authority approval and compliance</li>
                                                    <li>• Professional engineer review and certification</li>
                                                  </ul>
                                                </Card> */}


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
                  <LineChart data={graphData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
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
            {/* <Card className="p-6">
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
            </Card> */}

            {/* Engineering Notes */}
            {/* <Card className="p-6 bg-[#E6F2FF] border-[#4DA6FF]">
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
            </Card> */}
                <div className="flex items-center justify-between pb-4">
              <Button
                // onClick={handleBack}
                variant="outline"
                className="border-[#E0E4E8] h-9 px-5 hover:bg-[#F5F7FA]"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>

              <Button
                onClick={handleSubmit}
                // disabled={!isComplete}
                className="bg-[#0B5CFF] hover:bg-[#0047FF] text-white h-9 px-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Product config 
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </ScrollArea>
      </div>
 

      {/* Right Panel */}
      <aside className="w-80 bg-white border-l border-[#E0E4E8] p-6 overflow-y-auto hidden xl:block">
         <div className="space-y-6">
          <div>
            <h3 className="font-semibold text-[#003A8F] mb-3">Design Summary</h3>
            <div className="space-y-3">
              <div className={`p-3 rounded border ${
                designPasses 
                  ? 'bg-green-50 border-green-200' 
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="text-xs text-[#4A5568] mb-1">Overall Result</div>
                <div className={`text-lg font-semibold ${
                  designPasses ? 'text-[#2BB673]' : 'text-[#DC2626]'
                }`}>
                  {designPasses ? 'PASS' : 'FAIL'}
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Checks Passed</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {checks.filter(c => c.pass).length} / {checks.length}
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Utilization</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {utilizationRatio.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E0E4E8] pt-6">
            <h3 className="font-semibold text-[#003A8F] mb-3">Next Actions</h3>
            <div className="space-y-2">
              {designPasses ? (
                <>
                  <div className="p-3 bg-green-50 rounded border border-green-200 text-sm text-[#2BB673]">
                    ✓ Design validated - proceed to documentation
                  </div>
                  <button className="w-full p-2 text-sm bg-[#003A8F] hover:bg-[#002b6b] text-white rounded transition-colors">
                    Generate Report
                  </button>
                </>
              ) : (
                <>
                  <div className="p-3 bg-red-50 rounded border border-red-200 text-sm text-[#DC2626]">
                    ✗ Design requires modification
                  </div>
                  <button className="w-full p-2 text-sm bg-[#F5F7FA] hover:bg-[#E6F2FF] rounded border border-[#E0E4E8] text-[#003A8F] transition-colors">
                    Modify Configuration
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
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
    {/* <DesignCheck /> */}
    </>


  );
}
