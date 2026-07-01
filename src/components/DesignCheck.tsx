import React, { useState } from 'react';
import { CheckCircle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { AppData } from '../App';

type DesignCheckProps = {
  data: AppData;
  onNext: () => void;
  onBack: () => void;
};

export function DesignCheck({ data, onNext, onBack }: DesignCheckProps) {
  const [showCalculationTrace, setShowCalculationTrace] = useState(false);

  // Calculate required volume
  const calculateRequiredVolume = () => {
    // Total equivalent area from catchment
    const equivalentArea =
      data.catchmentAreas.roof * 0.9 +
      data.catchmentAreas.carpark * 0.85 +
      data.catchmentAreas.landscaping * 0.3;

    // Rainfall intensity
    const duration = data.maxStormDuration;
    const baseIntensity = 150 / Math.pow(duration / 60, 0.5);
    const rainfallIntensity = baseIntensity * (1 + data.rainfallIntensityAllowance / 100);

    // Required volume calculation (simplified)
    // Volume (m³) = Area (m²) × Intensity (mm/hr) × Duration (hr) / 1000
    const requiredVolume = (equivalentArea * rainfallIntensity * (duration / 60)) / 1000;

    return requiredVolume.toFixed(2);
  };

  // Calculate provided volume
  const calculateProvidedVolume = () => {
    // Additional storage volumes
    const pondingVolume =
      (data.catchmentAreas.roof * data.pondingDepths.roof +
        data.catchmentAreas.carpark * data.pondingDepths.carpark +
        data.catchmentAreas.landscaping * data.pondingDepths.landscaping) /
      1000;

    const soakwellVolume = data.soakwells.reduce((sum, soakwell) => {
      const match = soakwell.size.match(/Ø?(\d+)x(\d+)/);
      if (!match) return sum;
      const diameterMm = parseFloat(match[1]);
      const heightMm = parseFloat(match[2]);
      const radiusM = diameterMm / 2000;
      const heightM = heightMm / 1000;
      return sum + (Math.PI * radiusM * radiusM * heightM * soakwell.quantity);
    }, 0);

    const pipeVolume = data.pipes.reduce((sum, pipe) => {
      const match = pipe.diameter.match(/Ø?(\d+)mm/);
      if (!match) return sum;
      const d = parseFloat(match[1]);
      const radiusM = d / 2000;
      return sum + (Math.PI * radiusM * radiusM * pipe.quantity);
    }, 0);

    const otherVolume = data.otherStorage;

    // Atlan product net volume
    const dims = (() => {
      const moduleType = data.moduleType;
      const stackConfig = data.stackConfiguration;

      const baseDimensions = {
        AtlanCube: {
          length: 2.4,
          width: { Half: 0.6, Single: 1.2, Double: 2.4, Triple: 3.6 },
          depth: { Half: 0.6, Single: 1.2, Double: 2.4, Triple: 3.6 },
        },
        MegaVault: {
          length: 3.0,
          width: { Half: 0.75, Single: 1.5, Double: 3.0, Triple: 4.5 },
          depth: { Half: 0.75, Single: 1.5, Double: 3.0, Triple: 4.5 },
        },
      };

      const dims = baseDimensions[moduleType as keyof typeof baseDimensions] || baseDimensions.AtlanCube;
      const width = dims.width[stackConfig as keyof typeof dims.width] || dims.width.Single;
      const depth = dims.depth[stackConfig as keyof typeof dims.depth] || dims.depth.Single;

      return {
        length: dims.length,
        width,
        depth,
      };
    })();

    const length = data.lengthConstraint > 0 ? data.lengthConstraint : dims.length;
    const grossVolume = length * dims.width * dims.depth;
    const voidRatio = data.moduleType === 'AtlanCube' ? 95 : 92;
    const atlanNetVolume = grossVolume * (voidRatio / 100);

    const totalProvidedVolume = pondingVolume + soakwellVolume + pipeVolume + otherVolume + atlanNetVolume;

    return totalProvidedVolume.toFixed(2);
  };

  // Calculate infiltrative area (simplified)
  const calculateInfiltrativeArea = () => {
    if (data.systemType === 'Detention') return '0.00';
    
    const dims = (() => {
      const moduleType = data.moduleType;
      const stackConfig = data.stackConfiguration;

      const baseDimensions = {
        AtlanCube: {
          length: 2.4,
          width: { Half: 0.6, Single: 1.2, Double: 2.4, Triple: 3.6 },
        },
        MegaVault: {
          length: 3.0,
          width: { Half: 0.75, Single: 1.5, Double: 3.0, Triple: 4.5 },
        },
      };

      const dims = baseDimensions[moduleType as keyof typeof baseDimensions] || baseDimensions.AtlanCube;
      const width = dims.width[stackConfig as keyof typeof dims.width] || dims.width.Single;

      return {
        length: dims.length,
        width,
      };
    })();

    const length = data.lengthConstraint > 0 ? data.lengthConstraint : dims.length;
    const area = length * dims.width;

    return area.toFixed(2);
  };

  // Calculate discharge allowance (simplified)
  const calculateDischargeAllowance = () => {
    // Simplified calculation: 10 L/s per 100m² of catchment
    const totalCatchment =
      data.catchmentAreas.roof + data.catchmentAreas.carpark + data.catchmentAreas.landscaping;
    return ((totalCatchment / 100) * 10).toFixed(2);
  };

  const requiredVolume = parseFloat(calculateRequiredVolume());
  const providedVolume = parseFloat(calculateProvidedVolume());
  const isVolumeSufficient = providedVolume >= requiredVolume;

  return (
    <div className="max-w-4xl mx-auto p-8">
      {/* Status Banner */}
      <div
        className={`border rounded-lg p-8 mb-6 flex items-center justify-center gap-6 ${
          isVolumeSufficient
            ? 'bg-green-50 border-green-300'
            : 'bg-red-50 border-red-300'
        }`}
      >
        {isVolumeSufficient ? (
          <CheckCircle size={48} className="text-green-600" />
        ) : (
          <XCircle size={48} className="text-red-600" />
        )}
        <div className="text-center">
          <h2
            className={`text-3xl ${
              isVolumeSufficient ? 'text-green-900' : 'text-red-900'
            }`}
          >
            {isVolumeSufficient ? 'VOL. SUFFICIENT' : 'VOL. NOT SUFFICIENT'}
          </h2>
        </div>
      </div>

      {/* Results Panel */}
      <section className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-6">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <h3 className="text-gray-900">Design Check Summary</h3>
        </div>
        
        <div className="p-8">
          <div className="grid grid-cols-2 gap-8">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <p className="text-sm text-gray-600 mb-2">Volume Required</p>
              <p className="text-3xl text-gray-900">{calculateRequiredVolume()}</p>
              <p className="text-sm text-gray-500 mt-1">m³</p>
            </div>
            
            <div className={`border rounded-lg p-6 ${
              isVolumeSufficient
                ? 'bg-green-50 border-green-200'
                : 'bg-red-50 border-red-200'
            }`}>
              <p className="text-sm text-gray-600 mb-2">Volume Provided⁴</p>
              <p className={`text-3xl ${
                isVolumeSufficient ? 'text-green-600' : 'text-red-600'
              }`}>{calculateProvidedVolume()}</p>
              <p className="text-sm text-gray-500 mt-1">m³</p>
            </div>
          </div>
        </div>
      </section>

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
          View Calculation Detail
        </button>
      </div>
    </div>
  );
}