// import axiosInstance, { endpoints } from '../utils/axios';

// export type InternalUserProfile = {
//   department?: string | null;
//   designation?: string | null;
//   employee_id?: string | null;
//   first_name?: string | null;
//   last_name?: string | null;
// };

// export type InternalUserItem = {
//   id: string;
//   email: string;
//   is_active: boolean;
//   roles?: string[];
//   profile?: InternalUserProfile | null;
//   created_at?: string;
//   updated_at?: string;
//   auth_provider?: string;
// };

// export type InternalUserListResponse = {
//   data: InternalUserItem[];
//   page: number;
//   pages: number;
//   per_page: number;
//   total: number;
// };

// export async function getInternalUsers() {
//   const response = await axiosInstance.get<InternalUserListResponse>(endpoints.internalUsers.list);
//   return response.data;
// }




import axiosInstance, { endpoints } from '../utils/axios';

export type InternalUserProfile = {
  department?: string | null;
  designation?: string | null;
  employee_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
};

export type InternalUserItem = {
  id: string;
  email: string;
  is_active: boolean;
  roles?: string[];
  profile?: InternalUserProfile | null;
  created_at?: string;
  updated_at?: string;
  auth_provider?: string;
};

export type InternalUserListResponse = {
  data: InternalUserItem[];
  page: number;
  pages: number;
  per_page: number;
  total: number;
};

export async function getInternalUsers() {
  const response = await axiosInstance.get<InternalUserListResponse>(endpoints.internalUsers.list, {
    baseURL: import.meta.env.VITE_HOST_API,
  });
  return response.data;
}

export type EngineerItem = {
  id: string;
  email: string;
  name: string;
};

export async function getEngineers(): Promise<EngineerItem[]> {
  const response = await axiosInstance.get<{ data: EngineerItem[] }>(
    endpoints.internalUsers.engineers,
    { baseURL: import.meta.env.VITE_HOST_API },
  );
  return response.data?.data ?? [];
}