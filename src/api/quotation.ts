import axiosInstance, { endpoints } from "../utils/axios";

export type QuotationPricingItem = {
  item_code: string;
  item_name: string;
  quantity: number;
  rate: number;
  selected: boolean;
  total: number;
};

export type QuotationSystemDescription = {
  cube_dimension_text?: string;
  cube_specification?: string;
  cube_volume?: string;
  delivery?: string;
  engineering_drawings?: string;
  excavation?: string;
  exclusions?: string[];
  final_backfill?: string;
  geotextile_text?: string;
  itp?: string;
  lids?: string;
  liner_prewelded?: string;
  liner_text?: string;
  riders_lids?: string;
  risers?: string;
  single_clip_text?: string;
  site_supervision?: string;
  stack?: number;
  title?: string;
};

export type QuotationResponse = {
  created_at?: string;
  deal_id?: number;
  quotation_id?: string;
  quotation_no?: string;
  valid_till?: string;
  pricing: {
    gp_amount: number | string;
    gp_percentage: number | string;
    items: QuotationPricingItem[];
    sell_price: number | string;
    subtotal: number | string;
  };
  project: {
    client_name: string;
    company: string;
    project_address: string;
    project_name: string;
  };
  systemDescription: QuotationSystemDescription;
};

export type SavedQuotationData = {
  deal_id: number;
  quotation_id: string;
  quotation_no: string;
  subtotal: number;
  total: number;
};

export type SaveQuotationResponse = {
  data: SavedQuotationData;
  msg: string;
  status: boolean;
};

export type QuotationPreviewData = Omit<
  QuotationResponse,
  "project" | "systemDescription"
> & {
  project?: QuotationResponse["project"];
  summary: QuotationSystemDescription;
  systemDescription?: QuotationSystemDescription;
};

export type QuotationPreviewResponse = {
  data: QuotationPreviewData;
  msg: string;
  status: boolean;
};

export type SaveQuotationPayload = Pick<
  QuotationResponse,
  "pricing" | "systemDescription"
>;
export type SendEmailPayload = {
  to: string;
  body: string;
  subject: string;
  pdf_link: string;
};
export type OrderAcceptancePrefillData = {
  project_details: {
    company: string;
    company_email: string;
    company_phone: string;
    customer_email: string;
    customer_name: string;
    customer_phone: string;
    deal_id: number;
    delivery_address: string;
    quotation_no: string;
  };
  project_manager: {
    email: string;
    mobile: string | null;
    name: string;
  };
};

export type OrderAcceptancePrefillResponse = {
  data: OrderAcceptancePrefillData;
  status: boolean;
};

export type SubmitOrderAcceptancePayload = {
  company: string;
  delivery_address: string;
  pm_name: string;
  pm_mobile: string;
  pm_email: string;
  site_name: string;
  site_mobile: string;
  site_email: string;
  requested_delivery_date: string;
  po_number: string;
  agreed_payment_terms: string;
  order_date: string;
};

export type SubmitOrderAcceptanceResponse = {
  data?: {
    order_number?: string;
    order_id?: string;
    quotation_id?: string;
    status?: "CONFIRMED" | "PENDING" | string;
    [key: string]: unknown;
  };
  msg?: string;
  status?: boolean;
};

export function getQuotationModuleSegment(moduleType?: string) {
  const normalizedModuleType = (moduleType || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  if (normalizedModuleType.includes("mega")) {
    return "megavault";
  }

  return "atlancube";
}

export async function getQuotation(projectId: string, moduleType?: string) {
  const moduleSegment = getQuotationModuleSegment(moduleType);
  const response = await axiosInstance.get<QuotationResponse>(
    endpoints.quotation.details(moduleSegment, projectId),
  );

  return response.data;
}
export async function getQuotationPreview(quotationId: string) {
  const response = await axiosInstance.get<QuotationPreviewResponse>(
    endpoints.quotation.quotation_Preview(quotationId),
  );

  return response.data;
}

export async function saveQuotation(
  projectId: string,
  payload: SaveQuotationPayload,
) {
  const response = await axiosInstance.post<SaveQuotationResponse>(
    endpoints.quotation.saveDetails(projectId),
    payload,
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return response.data;
}

export async function getOrderAcceptancePrefill(projectId: string) {
  const response = await axiosInstance.get<OrderAcceptancePrefillResponse>(
    endpoints.quotation.prefill(projectId),
  );

  return response.data;
}

export async function submitOrderAcceptance(
  quotationId: string,
  payload: SubmitOrderAcceptancePayload,
) {
  const response = await axiosInstance.post<SubmitOrderAcceptanceResponse>(
    endpoints.quotation.orderAcceptance(quotationId),
    payload,
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return response.data;
}

export async function getDownloadableQuotation(projectId: string) {
  const response = await axiosInstance.get(
    endpoints.quotation.pdfdownload(projectId),
  );
  return response.data;
}
export async function getPdflink(projectId: string) {
  const response = await axiosInstance.get(
    endpoints.quotation.pdflink(projectId),
  );
  return response.data;
}
export async function getEmailDraft(projectId: string) {
  const response = await axiosInstance.get(
    endpoints.quotation.emailDraft(projectId),
  );
  return response.data;
}

export async function getSendEmail(
  projectId: string,
  payload: SendEmailPayload,
) {
  const response = await axiosInstance.post<SendEmailPayload>(
    endpoints.quotation.sendEmail(projectId),
    payload,
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return response.data;
}
