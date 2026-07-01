import axios, { AxiosRequestConfig } from "axios";
// config
import { HOST_API } from "../config-global";
import { getAccessToken } from "../auth/utils/security.utils";

// ----------------------------------------------------------------------

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_HOST_API ||
  HOST_API ||
  "/api";

const axiosInstance = axios.create({ baseURL: API_BASE_URL });

axiosInstance.interceptors.request.use((config) => {
   const token = getAccessToken() || localStorage.getItem("token");
  //  const token = getAccessToken();
   console.log("Token",token);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

axiosInstance.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const responseData = error.response?.data;

    // 🔥 HANDLE TOKEN EXPIRED / UNAUTHORIZED
    if (status === 401) {
      localStorage.removeItem("token");

      // window.location.href = "/login";

      return Promise.reject({
        status,
        message: "Session expired. Please login again.",
      });
    }

    // existing error handling
    if (responseData && typeof responseData === "object") {
      return Promise.reject({
        status,
        ...responseData,
      });
    }

    return Promise.reject({
      status,
      message: responseData || error.message || "Something went wrong",
    });
  },
);

export default axiosInstance;

// ----------------------------------------------------------------------

export const fetcher = async <T = any>(
  args: string | [string, AxiosRequestConfig?],
): Promise<T> => {
  const [url, config] = Array.isArray(args) ? args : [args];

  const res = await axiosInstance.get<T>(url, { ...config });

  return res.data;
};

// ----------------------------------------------------------------------

export const endpoints = {
  auth: {
    me: "/me",
    login: "/login",
    register: "/register",
  },
  staff: {
    staffLogin: "/login/staff",
  },
  ifd: {
    regions: "/ifd/ifd-regions",
    create: "/ifd/ifd-region",
    list: "/ifd/fetch_idf_data",
    excelUpload: "/excel/upload_excel",
    update: (region_id: string) => `/ifd/ifd-region/${region_id}`,
    getData: (region_id: string) => `/ifd/ifd-region/${region_id}`,
    renameRegion: (region_id: string) => `/ifd/ifd-region/${region_id}/rename`,
    deleteRegion: (region_id: string) => `/ifd/ifd-region/${region_id}`,
  },
  projects: {
    list: "/projects/",
    create: "/projects/",
    details: (projectId: string) => `/projects/${projectId}`,
  },
  customers: {
    list: "/customers",
    create: "/customer-by-staff",
    details: (customerId: string) => `/customer/${customerId}`,
    delete: (customerId: string) => `/customer/${customerId}`,
    update: (customerId: string) => `/customer/${customerId}`,
  },
  internalUsers: {
    list: "/internal-users",
    engineers: "/internal-users/engineers",
  },
  calculatorMaster: {
    list: "/calculator-master",
    grouped: "/calculator-master/grouped",
    toggle: (id: string) => `/calculator-master/${id}/toggle`,
  },
  stormwater: {
    details: (projectId: string) => `/stormwater/${projectId}`,
    input: (projectId: string) => `/stormwater/${projectId}/input`,
    catchment: (projectId: string) => `/stormwater/${projectId}/catchment`,
    tank: (projectId: string) => `/stormwater/${projectId}/tank`,
  },
  ecocube: {
    input: (projectId: string) => `/ecocube/${projectId}/input`,
    details: (projectId: string) => `/ecocube/${projectId}`,
    materials: (projectId: string) => `/ecocube/${projectId}/materials`,
  },
  blueprint: {
    model: (projectId: string) => `/megavault/blueprint/${projectId}`,
  },
  megavault: {
    details: (projectId: string) => `/megavault/${projectId}`,
    calculate: (projectId: string) => `/megavault/${projectId}/calculate`,
    blueprint: (projectId: string) => `/megavault/blueprint/${projectId}`,
    materials: (projectId: string) => `/megavault/materials/${projectId}`,
  },
  quotation: {
    saveDetails: (projectId: string) => `/quotation/${projectId}`,
    details: (moduleType: string, projectId: string) =>
      `/quotation/${moduleType}/${projectId}`,
    prefill: (projectId: string) => `/quotation/${projectId}/prefill`,
    orderAcceptance: (quotationId: string) =>
      `/quotation/${quotationId}/order-acceptance`,
    quotation_Preview: (projectId: string) => `/quotation/preview/${projectId}`,
    pdfdownload: (projectId: string) => `/proposals/${projectId}/pdfdownload`,
    pdflink: (projectId: string) => `/proposals/${projectId}/pdflink`,
    emailDraft: (projectId: string) => `/mail/${projectId}/email-draft`,
    sendEmail: (projectId: string) => `/mail/${projectId}/send-email`,
  },
};
