import React, { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useAppData } from '../context/DataContext';
import { Card } from '../components/ui/card';
import { ScrollArea } from '../components/ui/scroll-area';
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { calculateHydrographData } from '../utils/hydrographCalculations';

export function DesignCheck() {
  const navigate = useNavigate();
  const { data } = useAppData();

  const getDimensions = () => {
    const widths: any = { Half: 0.6, Single: 1.2, Double: 2.4, Triple: 3.6 };
    const multiplier = data.moduleType === 'MegaVault' ? 1.25 : 1;
    return {
      width: widths[data.stackConfiguration] * multiplier || 1.2,
      depth: widths[data.stackConfiguration] * multiplier || 1.2
    };
  };

  const volumeProvided = useMemo(() => {
    const dims = getDimensions();
    const length = data.lengthConstraint > 0 ? data.lengthConstraint : 2.4;
    const voidRatio = data.moduleType === 'AtlanCube' ? 95 : 92;
    
    const atlanVolume = length * dims.width * dims.depth * (voidRatio / 100) * 1000;
    
    const pondingVolume = data.catchmentAreas.reduce((sum, area) => {
      const depth = area.surfaceType === 'Roof' ? data.pondingDepths.roof :
                    area.surfaceType === 'Carpark' ? data.pondingDepths.carpark :
                    data.pondingDepths.landscaping;
      return sum + (area.area * depth / 1000) * 1000;
    }, 0);
    
    const soakwellVolume = data.soakwells.reduce((sum, soakwell) => {
      const match = soakwell.size.match(/Ø?(\d+)x(\d+)/);
      if (!match) return sum;
      const diameterMm = parseFloat(match[1]);
      const heightMm = parseFloat(match[2]);
      const radiusM = diameterMm / 2000;
      const heightM = heightMm / 1000;
      return sum + (Math.PI * radiusM * radiusM * heightM * soakwell.quantity * 1000);
    }, 0);
    
    const pipeVolume = data.pipes.reduce((sum, pipe) => {
      const match = pipe.diameter.match(/Ø?(\d+)mm/);
      if (!match) return sum;
      const d = parseFloat(match[1]);
      const radiusM = d / 2000;
      return sum + (Math.PI * radiusM * radiusM * pipe.quantity * 1000);
    }, 0);
    
    return atlanVolume + pondingVolume + soakwellVolume + pipeVolume + (data.otherStorage * 1000);
  }, [data]);

  const volumeRequired = useMemo(() => {
    const hydrographData = calculateHydrographData(data);
    return Math.max(...hydrographData.map(d => d.netVolume || 0));
  }, [data]);

  const designPasses = volumeProvided >= volumeRequired;
  const utilizationRatio = (volumeRequired / volumeProvided) * 100;
  const surplus = volumeProvided - volumeRequired;

  // Validation checks
  const checks = [
    {
      id: 'project',
      label: 'Project Setup Complete',
      pass: data.projectName && data.projectLocation,
      message: data.projectName ? 'Project details configured' : 'Missing project information'
    },
    {
      id: 'catchment',
      label: 'Catchment Areas Defined',
      pass: data.catchmentAreas.some(a => a.area > 0),
      message: data.catchmentAreas.some(a => a.area > 0) ? 'Catchment configured' : 'No catchment areas defined'
    },
    {
      id: 'volume',
      label: 'Storage Volume Check',
      pass: designPasses,
      message: designPasses ? 
        `Provided: ${(volumeProvided/1000).toFixed(2)}m³ ≥ Required: ${(volumeRequired/1000).toFixed(2)}m³` :
        `FAIL: Provided ${(volumeProvided/1000).toFixed(2)}m³ < Required ${(volumeRequired/1000).toFixed(2)}m³`
    },
    {
      id: 'product',
      label: 'Product Configuration',
      pass: data.moduleType && data.stackConfiguration,
      message: data.moduleType ? `${data.moduleType} ${data.stackConfiguration}` : 'Product not selected'
    }
  ];

  const allChecksPassed = checks.every(c => c.pass);

  return (
    <div className="flex h-full">
      {/* Center Panel */}
      <div className="flex-1 bg-[#F5F7FA] p-6 overflow-y-auto">
        <ScrollArea className="h-full">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Overall Status */}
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
                    {(volumeRequired / 1000).toFixed(2)} m³
                  </div>
                  <div className="text-xs text-[#4A5568] mt-1">{volumeRequired.toFixed(0)} L</div>
                </div>

                <div className="p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">Volume Provided</div>
                  <div className="text-2xl font-semibold text-[#003A8F]">
                    {(volumeProvided / 1000).toFixed(2)} m³
                  </div>
                  <div className="text-xs text-[#4A5568] mt-1">{volumeProvided.toFixed(0)} L</div>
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
                    {Math.abs(surplus / 1000).toFixed(2)} m³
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
            {!designPasses && (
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
            )}

            {/* Engineering Certification */}
            <Card className="p-6 bg-[#E6F2FF] border-[#4DA6FF]">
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
            </Card>
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel */}
      <aside className="w-80 bg-white border-l border-[#E0E4E8] p-6 overflow-y-auto hidden xl:block">
        <div className="space-y-6">
          <div>
            <h3 className="font-semibold text-[#003A8F] mb-3">Design Summary</h3>
            {/* <div className="space-y-3"> */}
              {/* <div className={`p-3 rounded border ${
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
              </div> */}

              {/* <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Checks Passed</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {checks.filter(c => c.pass).length} / {checks.length}
                </div>
              </div> */}
{/* 
              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Utilization</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {utilizationRatio.toFixed(1)}%
                </div>
              </div> */}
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
      </aside>

      <div className="fixed bottom-0 inset-x-0 z-50 flex justify-center bg-transparent px-4 py-3" style={{ pointerEvents: 'none' }}>
        <div className="w-full max-w-[944px] flex items-center justify-between" style={{ pointerEvents: 'auto' }}>
          <button
            onClick={() => navigate('/project/tank-inputs')}
            className="px-5 py-2 text-[#333] bg-[#F8FAFC] border border-[#CBD5E1] rounded-md font-semibold hover:bg-[#E2E8F0]"
          >
            ← Tank Input
          </button>
          <button
            onClick={() => navigate('/project/product')}
            className="px-5 py-2 text-white bg-[#0B5CFF] rounded-md font-semibold hover:bg-[#0047FF]"
          >
            Product Selection →
          </button>
        </div>
      </div>
    </div>
  );
}