import axiosInstance, { endpoints } from '../utils/axios';
import { RegisterCredentials } from '../auth/types/auth.types';

export type CustomerPayload = RegisterCredentials;

export type CustomerListItem = {
  id: string;
  full_name: string;
  email: string;
  company_name: string;
  company_email?: string;
  company_phone?: string;
  company_address?: string;
  personal_phone?: string;
  status?: string;
  created_at?: string;
};

export type UpdateCustomerPayload = Partial<{
  full_name: string;
  email: string;
  company_name: string;
  company_email: string;
  company_phone: string;
  company_address: string;
  personal_phone: string;
  status: string;
}>;

export async function createCustomerByStaff(payload: CustomerPayload) {
  const response = await axiosInstance.post(endpoints.customers.create, payload);
  return response.data;
}

export async function getCustomers(search = '') {
  const response = await axiosInstance.get(endpoints.customers.list, {
    params: search.trim() ? { search: search.trim() } : undefined,
  });

  return response.data;
}

export async function getCustomerDetails(customerId: string) {
  const response = await axiosInstance.get(endpoints.customers.details(customerId));
  return response.data;
}

export async function deleteCustomer(customerId: string) {
  const response = await axiosInstance.delete(endpoints.customers.delete(customerId));
  return response.data;
}

export async function updateCustomer(customerId: string, payload: UpdateCustomerPayload) {
  const response = await axiosInstance.patch(endpoints.customers.update(customerId), payload);
  return response.data;
}
