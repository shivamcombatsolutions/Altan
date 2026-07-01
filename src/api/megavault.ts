import axiosInstance, { endpoints, fetcher } from '../utils/axios';

export type MegaVaultCalculatePayload = {
  cols: number;
  rows: number;
  grid: number[][];
  direction: 'left' | 'right' | 'top' | 'bottom';
  filter_volume: number;
  head_chamber: 'Yes' | 'No';
  hed_volume: number;
  internal_height: number;
  max_storage_height: number;
  osd_invert_level: number;
  tank_grade: number;
  target_volume: number;
};

export async function calculateMegaVault(projectId: string, payload: MegaVaultCalculatePayload) {
  const response = await axiosInstance.post(endpoints.megavault.calculate(projectId), payload);
  return response.data;
}

export async function getMegaVaultCalculation(projectId: string) {
  return fetcher(endpoints.megavault.details(projectId));
}

export async function getMegaVaultBlueprint(projectId: string) {
  return fetcher(endpoints.megavault.blueprint(projectId));
}

export async function updateMegaVaultBlueprint(
  projectId: string,
  payload: { data: any[] },
) {
  const response = await axiosInstance.patch(endpoints.megavault.blueprint(projectId), payload);
  return response.data;
}

export type MegaVaultMaterialsPayload = {
  number_of_side_walls: number;
  long_walls: number;
  end_walls: number;
  full_cubes: number;
  number_of_inlets: number;
  outlets: number;
  manhole: number;
};

export async function saveMegaVaultMaterials(
  projectId: string,
  payload: MegaVaultMaterialsPayload,
) {
  const response = await axiosInstance.post(endpoints.megavault.materials(projectId), payload);
  return response.data;
}

export async function getMegaVaultMaterials(projectId: string) {
  return fetcher(endpoints.megavault.materials(projectId));
}
