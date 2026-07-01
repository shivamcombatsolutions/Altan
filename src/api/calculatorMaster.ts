// src/api/calculatorMaster.ts
import axios from 'axios';
import { endpoints } from '../utils/axios';

export type CalculatorMasterItem = {
  id: string;
  product_name: string;
  calculator_type: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
};

export type CalculatorMasterListResponse = {
  data: CalculatorMasterItem[];
  total: number;
};

export type ToggleResponse = {
  message?: string;
  is_active?: boolean;
  id?: string;
};

export type GroupedCalculatorType = {
  calculator_type: string;
  id: string;
};

export type GroupedCalculatorItem = {
  product_name: string;
  calculator_types: GroupedCalculatorType[];
};

export async function getCalculatorMasterGrouped(): Promise<GroupedCalculatorItem[]> {
  const response = await axios.get(endpoints.calculatorMaster.grouped, {
    baseURL: import.meta.env.VITE_HOST_API,
  });
  return response.data?.data ?? response.data ?? [];
}

export async function getCalculatorMaster() {
  const response = await axios.get(endpoints.calculatorMaster.list, {
    baseURL: import.meta.env.VITE_HOST_API,
  });
  return response.data;
}

export async function toggleCalculatorMaster(id: string) {
  const response = await axios.patch(
    endpoints.calculatorMaster.toggle(id),
    {},
    {
      baseURL: import.meta.env.VITE_HOST_API,
    }
  );
  return response.data;
}