// import axiosInstance, { endpoints, fetcher } from '../utils/axios';

// export type ProjectListResponse = any;
// export type CreateProjectPayload = {
//   project_name: string;
//   project_address: string;
//   customer_id?: string;
//   rainfall_location_id: string;
//   calculator_type: string;
//   product_type: string;
//   status: string;
//   volume_known: boolean;
// };

// export async function getProjects(params?: { page?: number; per_page?: number; status?: string }) {
//   const query = new URLSearchParams();
//   if (params?.page) query.set('page', String(params.page));
//   if (params?.per_page) query.set('per_page', String(params.per_page));
//   if (params?.status) query.set('status', params.status);
//   const qs = query.toString();
//   return fetcher<ProjectListResponse>(`${endpoints.projects.list}${qs ? `?${qs}` : ''}`);
// }

// export async function getProject(projectId: string) {
//   return fetcher(endpoints.projects.details(projectId));
// }

// export async function createProject(payload: CreateProjectPayload) {
//   const response = await axiosInstance.post(endpoints.projects.create, payload);
//   return response.data;
// }

// export async function updateProject(projectId: string, payload: Partial<CreateProjectPayload>) {
//   const response = await axiosInstance.patch(endpoints.projects.details(projectId), payload);
//   return response.data;
// }

// export async function deleteProject(projectId: string) {
//   const response = await axiosInstance.delete(endpoints.projects.details(projectId));
//   return response.data;
// }


///added new filter


import axiosInstance, { endpoints, fetcher } from '../utils/axios';

export type ProjectListResponse = any;

export type CreateProjectPayload = {
  project_name: string;
  project_address: string;
  customer_id?: string;
  rainfall_location_id: string;
  calculator_type: string;
  product_type: string;
  status: string;
  volume_known: boolean;
};

export type GetProjectsParams = {
  page?: number;
  per_page?: number;
  status?: string;
  ifd_region_id?: string;
  date_from?: string;
  date_to?: string;
};

export async function getProjects(params?: GetProjectsParams) {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.per_page) query.set('per_page', String(params.per_page));
  if (params?.status) query.set('status', params.status);
  if (params?.ifd_region_id) query.set('ifd_region_id', params.ifd_region_id);
  if (params?.date_from) query.set('date_from', params.date_from);
  if (params?.date_to) query.set('date_to', params.date_to);

  const qs = query.toString();
  return fetcher<ProjectListResponse>(`${endpoints.projects.list}${qs ? `?${qs}` : ''}`);
}

export async function getProject(projectId: string) {
  return fetcher(endpoints.projects.details(projectId));
}

export async function createProject(payload: CreateProjectPayload) {
  const response = await axiosInstance.post(endpoints.projects.create, payload);
  return response.data;
}

export async function updateProject(projectId: string, payload: Partial<CreateProjectPayload>) {
  const response = await axiosInstance.patch(endpoints.projects.details(projectId), payload);
  return response.data;
}

export async function deleteProject(projectId: string) {
  const response = await axiosInstance.delete(endpoints.projects.details(projectId));
  return response.data;
}