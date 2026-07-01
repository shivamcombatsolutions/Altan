import axiosInstance, { endpoints, fetcher } from '../utils/axios';

export async function getEcocubeInput(projectId: string) {
  return fetcher(endpoints.ecocube.input(projectId));
}

export async function getEcocubeMaterials(projectId: string) {
  return fetcher(endpoints.ecocube.materials(projectId));
}

export async function createEcocubeInput(projectId: string, payload: Record<string, any>) {
  const response = await axiosInstance.post(endpoints.ecocube.input(projectId), payload);
  return response.data;
}

export async function updateEcocubeInput(projectId: string, payload: Record<string, any>) {
  const response = await axiosInstance.patch(endpoints.ecocube.input(projectId), payload);
  return response.data;
}
