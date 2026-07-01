import axiosInstance, { endpoints, fetcher } from "../utils/axios";

export type IfdValueMap = Record<string, number>;

export type IfdDataRowPayload = {
  duration_minutes: number;
  values: IfdValueMap;
};

export type CreateIfdRegionPayload = {
  region_name: string;
  latitude: number;
  longitude: number;
  data: IfdDataRowPayload[];
};

export type UpdateIfdRegionPayload = Partial<CreateIfdRegionPayload>;

export type RenameIfdRegionPayload = {
  new_name: string;
};

export type IfdRegionsResponse = any;
export type IfdRegionResponse = any;
export type IfdDataResponse = any;
export type UploadIfdExcelPayload = FormData;
export type GetIfdDataParams = {
  lat?: string;
  lon?: string;
};

export async function getIfdRegions(page = 1) {
  return fetcher<IfdRegionsResponse>(`${endpoints.ifd.regions}?page=${page}`);
}

export async function getIfdRegion(regionId: string) {
  return fetcher<IfdRegionResponse>(endpoints.ifd.getData(regionId));
}

export async function getIfdData(params?: GetIfdDataParams) {
  if (params?.lat !== undefined || params?.lon !== undefined) {
    const response = await axiosInstance.post(endpoints.ifd.list, params);
    return response.data as IfdDataResponse;
  }

  return fetcher<IfdDataResponse>(endpoints.ifd.list);
}

export async function createIfdRegion(payload: CreateIfdRegionPayload) {
  const response = await axiosInstance.post(endpoints.ifd.create, payload);
  return response.data;
}

export async function updateIfdRegion(
  regionId: string,
  payload: UpdateIfdRegionPayload,
) {
  const response = await axiosInstance.put(
    endpoints.ifd.update(regionId),
    payload,
  );
  return response.data;
}

export async function renameIfdRegion(
  regionId: string,
  payload: RenameIfdRegionPayload,
) {
  const response = await axiosInstance.patch(
    endpoints.ifd.renameRegion(regionId),
    payload,
  );
  return response.data;
}

export async function deleteIfdRegion(regionId: string) {
  const response = await axiosInstance.delete(
    endpoints.ifd.deleteRegion(regionId),
  );
  return response.data;
}

export async function uploadIfdExcel(payload: UploadIfdExcelPayload) {
  const response = await axiosInstance.post(
    endpoints.ifd.excelUpload,
    payload,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data;
}
