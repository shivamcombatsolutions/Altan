import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  ReactNode,
  useEffect,
} from "react";
import type {
  OrderAcceptancePrefillData,
  QuotationResponse,
  SavedQuotationData,
} from "../api/quotation";

export type PipePlacementSide = "north" | "south" | "east" | "west" | "top";

export type PipePlacement = {
  id: string;
  side: PipePlacementSide;
  offsetMeters: number;
  crossOffsetMeters: number;
  verticalOffsetMeters: number;
  diameterMm: number;
  invert_level?: number;
  shape?: "circular" | "rectangular";
};

export type AppData = {
  // Project Setup
  quotationId: string;
  customerId: string;
  projectId?: string;
  projectName: string;
  projectLocation: string;
  siteAddress: string;
  clientName: string;
  council: string;
  calculatorRegion: string;
  calculationType: string;
  knowsVolume: string;
  roofArea: string;
  roadArea: string;
  groundArea: string;
  detentionVolume: string;
  availableLength: string;
  availableWidth: string;
  availableDepth: string;
  riskLevel: string;
  spillCapacity: string;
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
  totalCatchmentArea: number;
  totalEquivalentArea: number;
  weightedRunoffCoefficient: number;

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
  pondingVolume: number;
  soakwellVolume: number;
  pipeVolume: number;
  totalAdditionalStorage: number;
  volumeRequired: number;
  volumeProvided: number;

  // Product Configuration
  systemType: string;
  moduleType: string;
  stackConfiguration: string;
  lengthConstraint: number;
  includeHalfHeightPeripheral: boolean;
  availableDepthToInvertAz: number;
  finished_surface_level: number;
  base_of_tank_level: number;
  targetStorageVolume: number;
  maxLayersPossible: number;
  constrainingFactor: "Length" | "Width" | "";
  layersInThisSystem: number;
  constrainingDimension: number;
  numberOfInlets: number;
  numberOfOutlets: number;
  numberOfManholes: number;
  inletPlacements: PipePlacement[];
  outletPlacements: PipePlacement[];
  manholePlacements: PipePlacement[];

  // Tank Inputs
  constraintType: string;
  tankLength: number;
  tankWidth: number;
  tankDepth: number;
  bluemetalBaseHeight: number;
  bluemetalBasePercentage: number;
  includePeripheral: String;

  // MegaVault Tank Design
  megaVaultTargetEffectiveVolume: number;
  megaVaultInternalHeight: number;
  megaVaultTankGrade: number;
  megaVaultTankGradeDirection: string;
  megaVaultMaxStorageHeight: number;
  megaVaultAdditionalModuleForHed: boolean;
  megaVaultSubtractFilterBayVolume: number;
  megaVaultHedChamberVolume: number;
  megaVaultOsdInvertLevel: number;
  megaVaultGridCells: number;
  megaVaultSelectedCells: number[];
  megaVaultGridRows: number;
  megaVaultGridColumns: number;
  megaVaultEffectiveStorageHeight: number;
  megaVaultMinStorageHeight: number;
  megaVaultModulesToMeetTarget: number;
  megaVaultSelectedNumberOfModules: number;
  megaVaultProposedTotalVolume: number;
  megaVaultProposedEffectiveVolume: number;
  megaVaultElevation: number;
  megaVaultSurfaceArea: number;
  megaVaultBaseUnitTotalVolume: number;
  megaVaultBaseUnitEffectiveVolume: number;
  proposalQuotation?: QuotationResponse;
  savedQuotation?: SavedQuotationData;
  orderAcceptancePrefill?: OrderAcceptancePrefillData;
};

const initialData: AppData = {
  projectId: undefined,
  customerId: "",
  projectName: "",
  projectLocation: "",
  siteAddress: "",
  clientName: "",
  council: "",
  calculatorRegion: "",
  calculationType: "",
  quotationId: "",
  knowsVolume: "no",
  roofArea: "",
  roadArea: "",
  groundArea: "",
  detentionVolume: "",
  availableLength: "",
  availableWidth: "",
  availableDepth: "",
  riskLevel: "Medium",
  spillCapacity: "",
  targetVolume: "",
  rainfallLocation: "Perth CBD",
  ifdDataset: "BoM 2016",
  annualExceedanceProbability: "",
  rainfallIntensityAllowance: 0,
  maxStormDuration: 0,
  // catchmentAreas: [
  //   { id: '1', surfaceType: 'Roof', area: 0, runoffCoefficient: 0.90, equivalentArea: 0 },
  //   { id: '2', surfaceType: 'Carpark', area: 0, runoffCoefficient: 0.85, equivalentArea: 0 },
  //   { id: '3', surfaceType: 'Landscaping', area: 0, runoffCoefficient: 0.30, equivalentArea: 0 },
  // ],
  catchmentAreas: [
    {
      id: "1",
      surfaceType: "Roof",
      area: 0,
      runoffCoefficient: 0,
      equivalentArea: 0,
    },
    {
      id: "2",
      surfaceType: "Carpark",
      area: 0,
      runoffCoefficient: 0,
      equivalentArea: 0,
    },
    {
      id: "3",
      surfaceType: "Landscaping",
      area: 0,
      runoffCoefficient: 0,
      equivalentArea: 0,
    },
  ],
  soilPermeability: 0,
  dischargeAllowance: 0,
  totalCatchmentArea: 0,
  totalEquivalentArea: 0,
  weightedRunoffCoefficient: 0,
  pondingDepths: {
    roof: 0,
    carpark: 0,
    landscaping: 0,
  },
  soakwells: [{ id: "soakwell-1", size: "Select Size", quantity: 0 }],
  pipes: [{ id: "pipe-1", diameter: "Select Diameter", quantity: 0 }],
  otherStorage: 0,
  pondingVolume: 0,
  soakwellVolume: 0,
  pipeVolume: 0,
  totalAdditionalStorage: 0,
  volumeRequired: 0,
  volumeProvided: 0,
  systemType: "Detention",
  moduleType: "AtlanCube",
  stackConfiguration: "Single",
  includeLiner: false,
  lengthConstraint: 0,
  includeHalfHeightPeripheral: false,
  availableDepthToInvertAz: 0,
  finished_surface_level: 0,
  base_of_tank_level: 0,
  targetStorageVolume: 100,
  maxLayersPossible: 3,
  constrainingFactor: "Length",
  layersInThisSystem: 1,
  constrainingDimension: 0,
  numberOfInlets: 1,
  numberOfOutlets: 1,
  numberOfManholes: 0,
  inletPlacements: [
    {
      id: "inlet-1",
      side: "west",
      offsetMeters: 0,
      crossOffsetMeters: 0,
      verticalOffsetMeters: 0,
      diameterMm: 150,
      invert_level: 0,
    },
  ],
  outletPlacements: [
    {
      id: "outlet-1",
      side: "east",
      offsetMeters: 0,
      crossOffsetMeters: 0,
      verticalOffsetMeters: 0,
      diameterMm: 150,
      invert_level: 0,
    },
  ],
  manholePlacements: [],
  constraintType: "Length",
  tankLength: 0,
  tankWidth: 0,
  tankDepth: 0,
  bluemetalBaseHeight: 0,
  bluemetalBasePercentage: 0,
  includePeripheral: "",
  megaVaultTargetEffectiveVolume: 0,
  megaVaultInternalHeight: 1.5,
  megaVaultTankGrade: 0,
  megaVaultTankGradeDirection: "left",
  megaVaultMaxStorageHeight: 1.5,
  megaVaultAdditionalModuleForHed: false,
  megaVaultSubtractFilterBayVolume: 0,
  megaVaultHedChamberVolume: 0,
  megaVaultOsdInvertLevel: 0,
  megaVaultGridCells: 1,
  megaVaultSelectedCells: [],
  megaVaultGridRows: 20,
  megaVaultGridColumns: 20,
  megaVaultEffectiveStorageHeight: 0,
  megaVaultMinStorageHeight: 0,
  megaVaultModulesToMeetTarget: 0,
  megaVaultSelectedNumberOfModules: 0,
  megaVaultProposedTotalVolume: 0,
  megaVaultProposedEffectiveVolume: 0,
  megaVaultElevation: 0,
  megaVaultSurfaceArea: 0,
  megaVaultBaseUnitTotalVolume: 0,
  megaVaultBaseUnitEffectiveVolume: 0,
};

type DataContextType = {
  data: AppData;
  updateData: (newData: Partial<AppData>) => void;
  resetData: () => void;
};

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => {
    try {
      const savedData = localStorage.getItem("atlan_app_data");

      if (!savedData) {
        return initialData;
      }

      return {
        ...initialData,
        ...JSON.parse(savedData),
      };
    } catch (error) {
      console.error("Failed to restore app data from localStorage", error);
      return initialData;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("atlan_app_data", JSON.stringify(data));
    } catch (error) {
      console.error("Failed to save app data to localStorage", error);
    }
  }, [data]);

  const updateData = useCallback((newData: Partial<AppData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  }, []);

  // const resetData = () => {
  //   setData(initialData);
  // };
  const resetData = useCallback(() => {
    localStorage.removeItem("atlan_app_data");
    setData(initialData);
  }, []);

  const contextValue = useMemo(
    () => ({
      data,
      updateData,
      resetData,
    }),
    [data, resetData, updateData],
  );

  return (
    <DataContext.Provider value={contextValue}>{children}</DataContext.Provider>
  );
}

export function useAppData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useAppData must be used within a DataProvider");
  }
  return context;
}
