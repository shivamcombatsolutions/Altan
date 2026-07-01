import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

export type AppData = {
  // Project Setup
  projectId?: string;
  projectName: string;
  projectLocation: string;
  siteAddress: string;
  council: string;
  calculatorRegion: string;
  calculationType: string;
  knowsVolume: string;
  targetVolume: string;
  rainfallLocation: string;
  ifdDataset: string;
  includeLiner: boolean;
  // Storm Event
  annualExceedanceProbability: string;
  rainfallIntensityAllowance: number;
  maxStormDuration: number;
  
  // Catchment Configuration
  catchmentAreas: Array<{
    id: string;
    surfaceType: string;
    area: number;
    runoffCoefficient: number;
    equivalentArea: number;
  }>;
  
  // Soil & Discharge
  soilPermeability: number;
  dischargeAllowance: number;
  
  // Additional Storage
  pondingDepths: {
    roof: number;
    carpark: number;
    landscaping: number;
  };
  soakwells: Array<{
    id: string;
    size: string;
    quantity: number;
  }>;
  pipes: Array<{
    id: string;
    diameter: string;
    quantity: number;
  }>;
  otherStorage: number;
  
  // Product Configuration
  systemType: string;
  moduleType: string;
  stackConfiguration: string;
  lengthConstraint: number;
  includeHalfHeightPeripheral: boolean;
  availableDepthToInvertAz: number;
  targetStorageVolume: number;
  maxLayersPossible: number;
  constrainingFactor: 'Length' | 'Width' | '';
  layersInThisSystem: number;
  constrainingDimension: number;
  numberOfInlets: number;
  numberOfOutlets: number;
  
  // Tank Inputs
  constraintType: string;
  tankLength: number;
  tankWidth: number;
  tankDepth: number;
  bluemetalBaseHeight: number;
  bluemetalBasePercentage: number;
  includePeripheral: String
};

const initialData: AppData = {
  projectId: undefined,
  projectName: '',
  projectLocation: '',
  siteAddress: '',
  council: '',
  calculatorRegion: '',
  calculationType: 'detention',
  knowsVolume: 'no',
  targetVolume: '',
  rainfallLocation: 'Perth CBD',
  ifdDataset: 'BoM 2016',
  annualExceedanceProbability: '',
  rainfallIntensityAllowance: 0,
  maxStormDuration: 0,
  catchmentAreas: [
    { id: '1', surfaceType: 'Roof', area: 0, runoffCoefficient: 0.90, equivalentArea: 0 },
    { id: '2', surfaceType: 'Carpark', area: 0, runoffCoefficient: 0.85, equivalentArea: 0 },
    { id: '3', surfaceType: 'Landscaping', area: 0, runoffCoefficient: 0.30, equivalentArea: 0 },
  ],
  soilPermeability: 0,
  dischargeAllowance: 0,
  pondingDepths: {
    roof: 0,
    carpark: 0,
    landscaping: 0,
  },
  soakwells: [
    { id: 'soakwell-1', size: 'Select Size', quantity: 'Qantity' }
  ],
  pipes: [
    { id: 'pipe-1', diameter: 'Select Diameter', quantity: 'Qantity' }
  ],
  otherStorage: 0,
  systemType: 'Detention',
  moduleType: 'AtlanCube',
  stackConfiguration: 'Single',
  lengthConstraint: 0,
  includeHalfHeightPeripheral: false,
  availableDepthToInvertAz: 0,
  targetStorageVolume: 0,
  maxLayersPossible: 0,
  constrainingFactor: 'Length',
  layersInThisSystem: 1,
  constrainingDimension: 1.15,
  numberOfInlets: 1,
  numberOfOutlets: 1,
  constraintType: 'Length',
  tankLength: 0,
  tankWidth: 0,
  tankDepth: 0,
  bluemetalBaseHeight: 0,
  bluemetalBasePercentage: 0,
  includePeripheral: ''
};

type DataContextType = {
  data: AppData;
  updateData: (newData: Partial<AppData>) => void;
  resetData: () => void;
};

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => {
    if (typeof window === 'undefined') return initialData;
    const saved = localStorage.getItem('atlan_app_data');
    if (!saved) return initialData;
    try {
      const parsed = JSON.parse(saved);
      return { ...initialData, ...parsed };
    } catch (error) {
      console.error('Failed to parse app data from localStorage', error);
      return initialData;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('atlan_app_data', JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save app data to localStorage', error);
    }
  }, [data]);

  const updateData = (newData: Partial<AppData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  };

  const resetData = () => {
    setData(initialData);
  };

  return (
    <DataContext.Provider value={{ data, updateData, resetData }}>
      {children}
    </DataContext.Provider>
  );
}

export function useAppData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useAppData must be used within a DataProvider');
  }
  return context;
}