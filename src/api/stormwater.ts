import axiosInstance, { endpoints, fetcher } from '../utils/axios';

export async function getStormwaterInput(projectId: string) {
  return fetcher(endpoints.stormwater.input(projectId));
}

export async function saveStormwaterInput(projectId: string, payload: Record<string, any>, isEdit: boolean) {
  const url = endpoints.stormwater.input(projectId);
  const response = isEdit
    ? await axiosInstance.patch(url, payload)
    : await axiosInstance.post(url, payload);

  return response.data;
}

export async function getStormwaterCatchment(projectId: string) {
  return fetcher(endpoints.stormwater.catchment(projectId));
}

export async function saveStormwaterCatchment(
  projectId: string,
  payload: Record<string, any>,
  isEdit: boolean
) {
  const url = endpoints.stormwater.catchment(projectId);
  const response = isEdit
    ? await axiosInstance.patch(url, payload)
    : await axiosInstance.post(url, payload);
  return response.data;
}

export async function getStormwaterTank(projectId: string) {
  return fetcher(endpoints.stormwater.tank(projectId));
}

export async function saveStormwaterTank(
  projectId: string,
  payload: Record<string, any>,
  isEdit: boolean
) {
  const url = endpoints.stormwater.tank(projectId);
  const response = await axiosInstance.patch(url, payload)
  // : await axiosInstance.post(url, payload);
  return response.data;
}

export async function getStormwaterValidation(projectId: string) {
  return fetcher(endpoints.stormwater.details(projectId));
}
