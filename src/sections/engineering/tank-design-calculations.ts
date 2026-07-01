export type MegaVaultInputs = {
  targetEffectiveVolume: number;
  internalMegaVaultHeight: number;
  tankGrade: number;
  directionOfTankGrade: 'left' | 'right' | 'top' | 'bottom';
  maxStorageHeight: number;
  additionalModuleForHedChamber: boolean;
  subtractFilterBayVolume: number;
  hedChamberVolume: number;
  osdInvertLevel: number;
  gridRows: number;
  gridColumns: number;
  selectedModules?: number;
  selectedCellIndexes?: number[];
};

export type MegaVaultOutputs = {
  effectiveStorageHeight: number;
  minStorageHeight: number;
  modulesToMeetEffectiveVolumeTarget: number;
  selectedNumberOfModules: number;
  proposedTotalVolume: number;
  proposedEffectiveVolume: number;
  tankLength: number;
  tankWidth: number;
  elevation: number;
  surfaceArea: number;
  totalVolumePerBaseUnit: number;
  effectiveVolumePerBaseUnit: number;
  elevationProfile: Array<{
    level: string;
    elevation: number;
    surfaceArea: number;
  }>;
};

const MODULE_LENGTH_METERS = 3.602;
const MODULE_WIDTH_METERS = 2.402;

function toNumber(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function normalizeTankGrade(value: number) {
  const numericGrade = toNumber(value);

  // ALWAYS treat input as percentage
  return numericGrade / 100;
}

function getSelectedGridExtents(
  selectedCellIndexes: number[] | undefined,
  gridColumns: number,
  selectedModules: number
) {
  if (!selectedCellIndexes?.length) {
    const fallbackColumns = Math.max(1, Math.min(gridColumns, Math.max(1, selectedModules)));
    const fallbackRows = Math.max(1, Math.ceil(Math.max(selectedModules, 1) / fallbackColumns));

    return {
      maxSelectedInRow: selectedModules > 0 ? fallbackColumns : 0,
      maxSelectedInColumn: selectedModules > 0 ? fallbackRows : 0,
    };
  }

  const rowCounts = new Map<number, number>();
  const columnCounts = new Map<number, number>();

  selectedCellIndexes.forEach((cellIndex) => {
    const rowIndex = Math.floor(cellIndex / gridColumns);
    const columnIndex = cellIndex % gridColumns;

    rowCounts.set(rowIndex, (rowCounts.get(rowIndex) ?? 0) + 1);
    columnCounts.set(columnIndex, (columnCounts.get(columnIndex) ?? 0) + 1);
  });

  return {
    maxSelectedInRow: Math.max(0, ...rowCounts.values()),
    maxSelectedInColumn: Math.max(0, ...columnCounts.values()),
  };
}

export function calculateMegaVaultOutputs(inputs: MegaVaultInputs): MegaVaultOutputs {
  const targetEffectiveVolume = toNumber(inputs.targetEffectiveVolume) || 0;
  const internalMegaVaultHeight = toNumber(inputs.internalMegaVaultHeight) || 0;
  const tankGrade = normalizeTankGrade(inputs.tankGrade) || 0;
  const maxStorageHeight = toNumber(inputs.maxStorageHeight) || 0;
  const subtractFilterBayVolume = toNumber(inputs.subtractFilterBayVolume) || 0;
  const osdInvertLevel = toNumber(inputs.osdInvertLevel) || 0;
  const gridColumns = Math.max(1, Math.round(toNumber(inputs.gridColumns))) || 1;
  const selectedGridModules = Math.max(0, Math.round(toNumber(inputs.selectedModules))) || 0;
  const selectedNumberOfModules = selectedGridModules;
  const { maxSelectedInRow, maxSelectedInColumn } = getSelectedGridExtents(
    inputs.selectedCellIndexes || [],
    gridColumns,
    selectedNumberOfModules
  );

  const tankLength = MODULE_LENGTH_METERS * maxSelectedInRow;
  const tankWidth = MODULE_WIDTH_METERS * maxSelectedInColumn;

  const minStorageHeight =
    (inputs.directionOfTankGrade === 'left' || inputs.directionOfTankGrade === 'right')
      ? maxStorageHeight - (tankGrade) * tankLength
      : maxStorageHeight - (tankGrade) * tankWidth

  const effectiveStorageHeight = (maxStorageHeight + minStorageHeight) / 2;

  const totalVolumePerBaseUnit =
    8.277 +
    (internalMegaVaultHeight - 1) * 10 * 0.827 +
    0.26 * 0.26 * internalMegaVaultHeight * 2;

  const effectiveVolumePerBaseUnit =
    internalMegaVaultHeight > 0
      ? (totalVolumePerBaseUnit / internalMegaVaultHeight) * effectiveStorageHeight : 0;

  const modulesToMeetEffectiveVolumeTarget =
    effectiveVolumePerBaseUnit > 0
      ? Math.ceil(targetEffectiveVolume / effectiveVolumePerBaseUnit) +
        (inputs.additionalModuleForHedChamber ? 1 : 0)
      : 0;

  const fullSurfaceArea =
    internalMegaVaultHeight > 0
      ? (totalVolumePerBaseUnit / internalMegaVaultHeight) * selectedNumberOfModules
      : 0;
  const proposedTotalVolume = selectedNumberOfModules * totalVolumePerBaseUnit;
  const proposedEffectiveVolume =
    inputs.additionalModuleForHedChamber
      ? selectedNumberOfModules * effectiveVolumePerBaseUnit -
          effectiveVolumePerBaseUnit -
          subtractFilterBayVolume - 
          inputs?.hedChamberVolume
      : selectedNumberOfModules * effectiveVolumePerBaseUnit - subtractFilterBayVolume

  const round2 = (val: number) => Math.round(val * 100) / 100;
  const elevationProfile = [
    {
      level: 'Level 1',
      elevation: osdInvertLevel,
      surfaceArea: selectedNumberOfModules > 0 ? 1 : 0,
    },
    {
      level: 'Level 2',
      elevation: round2(osdInvertLevel + (tankLength * (tankGrade)) / 2),
      surfaceArea: round2(fullSurfaceArea / 2),
    },
    {
      level: 'Level 3',
      elevation: round2(osdInvertLevel +( tankLength * (tankGrade))),
      surfaceArea: round2(fullSurfaceArea),
    },
    {
      level: 'Level 4',
      elevation: round2(osdInvertLevel + internalMegaVaultHeight),
      surfaceArea: round2(fullSurfaceArea),
    },
  ];
  const elevation = elevationProfile[elevationProfile.length - 1]?.elevation ?? 0;
  const surfaceArea = elevationProfile[2]?.surfaceArea ?? fullSurfaceArea;

  // formulas which i make from sheet...
  // total_volume_per_base_unit = 8.277 + (internalMegaVaultHeight - 1)*10*0.827 + (0.26*0.26*internalMegaVaultHeight*2);
  // effective_storage_height = average(max_storage_height and min_storage_height)
  // effective_volume_per_base_unit = (total_volume_per_base_unit/internal_megavault_height) * effective_storage_height
  // tank_length = 3.602*MAX(Sum(1st column sequence (modules selected in first column there volume)), Sum(2st column sequence (modules selected in first column there volume)), ...);
  // tank_width = 2.40*MAX(Sum(1st row sequence (modules selected in first row there volume)), Sum(2st row sequence (modules selected in first row there volume)), ...);
  // min_storage_height = ( direction_of_tank_grade === left || direction_of_tank_grade === right ) ? max_Storage_height - ( tank_grade_percent * tankLength) : max_Storage_height - ( tank_grade_percent * tankWidth)
  // proposed_total_volume kl = selected_number_of_modules * total_volume_per_base_unit
  // proposed_effective_volume kl = additional_volume_for_chamber === yes ? (selected_number_of_modules*effective_volume_per_base_unit) - effective_volume_per_base_unit - subtract_filter_bay_volume m3 : (selected_number_of_modules*effective_volume_per_base_unit) - subtract_filter_bay_volume m3

  // OSD invert level
  // elevation | Elevation_formula                                        |  surface area
  // 0         | osd_insert_level                                         |  1
  // 0.02      | osd_insert_level + (tank_length*tank_grade_percent) / 2  |  ((total_volume_per_base_unit/internalMegaVaultHeight)*selected_number_of_modules)/2
  // 0.04      | osd_insert_level + (tank_length*tank_grade_percent)      |  ((total_volume_per_base_unit/internalMegaVaultHeight)*selected_number_of_modules)
  // 2.00      | osd_insert_level + internal_megavault_height             |  ((total_volume_per_base_unit/internalMegaVaultHeight)*selected_number_of_modules)

  console.log('MegaVault calculation debug', {
    inputs,
    normalizedValues: {
      targetEffectiveVolume,
      internalMegaVaultHeight,
      tankGrade,
      maxStorageHeight,
      subtractFilterBayVolume,
      osdInvertLevel,
      gridColumns,
      selectedNumberOfModules,
      maxSelectedInRow,
      maxSelectedInColumn,
    },
    outputs: {
      tankLength,
      tankWidth,
      minStorageHeight,
      effectiveStorageHeight,
      totalVolumePerBaseUnit,
      effectiveVolumePerBaseUnit,
      modulesToMeetEffectiveVolumeTarget,
      proposedTotalVolume,
      proposedEffectiveVolume,
      elevation,
      surfaceArea,
      elevationProfile,
    },
  });

  return {
    effectiveStorageHeight,
    minStorageHeight,
    modulesToMeetEffectiveVolumeTarget,
    selectedNumberOfModules,
    proposedTotalVolume,
    proposedEffectiveVolume,
    tankLength,
    tankWidth,
    elevation,
    surfaceArea,
    totalVolumePerBaseUnit,
    effectiveVolumePerBaseUnit,
    elevationProfile,
  };
}
