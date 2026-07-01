import { AppData } from '../context/DataContext';

export type HydrographDataPoint = {
  minutes: number;
  minutesSelected: string;
  rainfallIntensity: number;
  inflowVolume: number;
  drainage: number;
  orificeDischarge: number;
  netVolume: number;
  volumeRequired: number;
};

export function calculateHydrographData(data: AppData): HydrographDataPoint[] {
  const maxDuration = data.maxStormDuration || 60;
  
  // Calculate equivalent area from catchment areas array
  const equivalentArea = data.catchmentAreas.reduce((sum, area) => {
    return sum + (area.equivalentArea || 0);
  }, 0);

  // If no equivalent area, return empty data
  if (equivalentArea === 0) {
    return Array.from({ length: maxDuration * 2 + 1 }, (_, minute) => ({
      minutes: minute,
      minutesSelected: minute <= maxDuration ? 'Yes' : 'No',
      rainfallIntensity: 0,
      inflowVolume: 0,
      drainage: 0,
      orificeDischarge: 0,
      netVolume: 0,
      volumeRequired: 0,
    }));
  }

  // Calculate infiltrative area
  const getModuleDimensions = () => {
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

    const dims = baseDimensions[data.moduleType as keyof typeof baseDimensions] || baseDimensions.AtlanCube;
    const width = dims.width[data.stackConfiguration as keyof typeof dims.width] || dims.width.Single;
    const depth = dims.depth[data.stackConfiguration as keyof typeof dims.depth] || dims.depth.Single;

    return {
      length: dims.length,
      width,
      depth,
    };
  };

  const dims = getModuleDimensions();
  const length = data.lengthConstraint > 0 ? data.lengthConstraint : dims.length;
  const infiltrativeArea = data.includeHalfHeightPeripheral
    ? length * dims.width + 2 * (length + dims.width) * (dims.depth / 2)
    : length * dims.width;

  // Calculate total volume provided (in liters)
  const pondingVolume = data.catchmentAreas.reduce((sum, area) => {
    const depth = area.surfaceType === 'Roof' ? data.pondingDepths.roof :
                  area.surfaceType === 'Carpark' ? data.pondingDepths.carpark :
                  data.pondingDepths.landscaping;
    return sum + ((area.area * depth / 1000) * 1000);
  }, 0);

  const soakwellVolume = data.soakwells.reduce((sum, soakwell) => {
    // Calculate volume based on dimensions
    const match = soakwell.size.match(/Ø?(\d+)x(\d+)/);
    if (!match) return sum;
    const diameterMm = parseFloat(match[1]);
    const heightMm = parseFloat(match[2]);
    const radiusM = diameterMm / 2000;
    const heightM = heightMm / 1000;
    const volume = Math.PI * radiusM * radiusM * heightM * soakwell.quantity * 1000;
    return sum + volume;
  }, 0);

  const pipeVolume = data.pipes.reduce((sum, pipe) => {
    // Calculate volume based on diameter (assuming 1 meter length per pipe)
    const match = pipe.diameter.match(/Ø?(\d+)mm/);
    if (!match) return sum;
    const d = parseFloat(match[1]);
    const radiusM = d / 2000;
    const volume = Math.PI * radiusM * radiusM * pipe.quantity * 1000;
    return sum + volume;
  }, 0);

  const grossVolume = length * dims.width * dims.depth;
  const voidRatio = data.moduleType === 'AtlanCube' ? 95 : 92;
  const atlanNetVolume = grossVolume * (voidRatio / 100) * 1000;

  const volumeRequired = (atlanNetVolume + pondingVolume + soakwellVolume + pipeVolume + data.otherStorage * 1000);

  // Calculate rainfall intensity using IFD (simplified)
  const calculateRainfallIntensity = (duration: number): number => {
    // Simplified IFD formula: I = K / (t + C)^n
    // Where t is duration in minutes
    const K = 300 * (1 + data.rainfallIntensityAllowance / 100);
    const C = 10;
    const n = 0.8;
    const intensity = K / Math.pow(duration + C, n);
    return intensity; // mm/hr
  };

  // Generate hydrograph data
  const dataPoints: HydrographDataPoint[] = [];
  let cumulativeNetVolume = 0;

  for (let minute = 0; minute <= maxDuration * 2; minute++) {
    const isSelected = minute <= maxDuration;
    const duration = minute === 0 ? 1 : minute;
    
    // Rainfall intensity in mm/min
    const rainfallIntensityHr = calculateRainfallIntensity(duration);
    const rainfallIntensity = rainfallIntensityHr / 60;

    // Inflow volume (L) = Equivalent Area (m²) × Rainfall Intensity (mm/min) × 1 min
    const inflowVolume = isSelected ? equivalentArea * rainfallIntensity : 0;

    // Drainage (L) = Infiltrative Area (m²) × Soil Permeability (m/day) × 1000 L/m³ × (1 min / 1440 min/day)
    const drainageRate = infiltrativeArea * data.soilPermeability * 1000 / 1440;
    const drainage = minute > 0 ? drainageRate : 0;

    // Orifice discharge (L) = Discharge Allowance (L/s) × 60 s/min
    const orificeDischarge = minute > 0 ? data.dischargeAllowance * 60 : 0;

    // Net volume accumulation
    const netVolumeChange = inflowVolume - drainage - orificeDischarge;
    cumulativeNetVolume = Math.max(0, cumulativeNetVolume + netVolumeChange);

    dataPoints.push({
      minutes: minute,
      minutesSelected: isSelected ? 'Yes' : 'No',
      rainfallIntensity,
      inflowVolume,
      drainage,
      orificeDischarge,
      netVolume: cumulativeNetVolume,
      volumeRequired,
    });
  }

  return dataPoints;
}