import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import { CheckCircle } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

import { useAppData } from "../../context/DataContext";
import { paths } from "../../routes/paths";

import {
  FormProvider,
  RHFCheckbox,
  RHFTextField,
} from "../../components/hook-form";

import RHFDatePicker from "../../components/RHFDatePicker";

import {
  getOrderAcceptancePrefill,
  submitOrderAcceptance,
  type SubmitOrderAcceptancePayload,
} from "../../api/quotation";

import { OrderAcceptedSuccess } from "./order-accepted-success";

// ----------------------------------------------------------------------

const fallbackOrderNumber = "ORD-2026-0842";

type OrderStatus = "CONFIRMED" | "PENDING";

type OrderAcceptanceFormValues = SubmitOrderAcceptancePayload & {
  acknowledge_terms: boolean;
  deal_number: string;
  quote_number: string;
};

// ----------------------------------------------------------------------

function formatCurrency(value: number | string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function getInputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "message" in error) {
    return String(error.message);
  }

  if (error && typeof error === "object" && "msg" in error) {
    return String(error.msg);
  }

  return fallback;
}

function normalizeOrderStatus(status?: string): OrderStatus {
  return status?.toUpperCase().includes("CONFIRM") ? "CONFIRMED" : "PENDING";
}

// ----------------------------------------------------------------------

export function OrderAcceptanceView() {
  const { data } = useAppData();

  const navigate = useNavigate();

  const { projectId } = useParams();

  const activeProjectId = projectId || data.projectId || "";

  // ----------------------------------------------------------------------
  // QUOTATION DATA
  // ----------------------------------------------------------------------

  const quotation = data.proposalQuotation || {};

  const pricing = quotation.pricing || {};

  const quotationId = quotation.quotation_id || data.quotationId || "";

  const projectName = data.projectName || "Project";

  const quoteValueExGst = Number(pricing.subtotal || 0);

  const quoteValueIncGst = Number(pricing.sell_price || 0);

  // ----------------------------------------------------------------------

  const [submitted, setSubmitted] = useState(false);

  const [submitError, setSubmitError] = useState("");

  const [acceptedOrderNumber, setAcceptedOrderNumber] =
    useState(fallbackOrderNumber);

  const [acceptedOrderStatus, setAcceptedOrderStatus] =
    useState<OrderStatus>("PENDING");

  const [acceptedClientName, setAcceptedClientName] = useState("");

  const [isLoadingOrderAcceptance, setIsLoadingOrderAcceptance] =
    useState(false);

  const [orderAcceptanceError, setOrderAcceptanceError] = useState("");

  const [quoteReference, setQuoteReference] = useState("");
  // ----------------------------------------------------------------------

  const schema = useMemo(
    () =>
      yup.object({
        company: yup.string().trim().required("Company is required."),

        delivery_address: yup
          .string()
          .trim()
          .required("Delivery address is required."),

        pm_name: yup
          .string()
          .trim()
          .required("Project manager name is required."),

        pm_mobile: yup
          .string()
          .trim()
          .required("Project manager mobile is required."),

        pm_email: yup
          .string()
          .trim()
          .email("Enter valid email")
          .required("Project manager email is required."),

        // SITE MANAGER REQUIRED
        site_name: yup
          .string()
          .trim()
          .required("Site manager name is required."),

        site_mobile: yup
          .string()
          .trim()
          .required("Site manager mobile is required."),

        site_email: yup
          .string()
          .trim()
          .email("Enter valid email")
          .required("Site manager email is required."),

        requested_delivery_date: yup
          .string()
          .required("Requested delivery date is required."),

        po_number: yup.string().trim().required("PO number is required."),

        agreed_payment_terms: yup
          .string()
          .trim()
          .required("Payment terms are required."),

        order_date: yup.string().required("Order date is required."),

        acknowledge_terms: yup
          .boolean()
          .oneOf([true], "You must acknowledge the order terms."),
      }),
    [],
  );

  // ----------------------------------------------------------------------

  const methods = useForm<OrderAcceptanceFormValues>({
    resolver: yupResolver(schema),
    mode: "onChange",

    defaultValues: {
      company: "",

      delivery_address: "",

      pm_name: "",

      pm_mobile: "",

      pm_email: "",

      site_name: "",

      site_mobile: "",

      site_email: "",

      requested_delivery_date: "",

      po_number: "",

      agreed_payment_terms: "50% advance, 50% before delivery",

      order_date: getInputDate(new Date()),

      acknowledge_terms: false,

      deal_number: "",

      quote_number: "",
    },
  });

  // ----------------------------------------------------------------------
  // PREFILL API
  // ----------------------------------------------------------------------

  const handleOrderAcceptance = async () => {
    if (!activeProjectId) {
      setOrderAcceptanceError("Project ID was not found.");
      return;
    }

    try {
      setIsLoadingOrderAcceptance(true);
      setOrderAcceptanceError("");

      const response = await getOrderAcceptancePrefill(activeProjectId);

      if (!response.status) {
        throw new Error("Unable to load order acceptance details.");
      }

      const projectDetails = response.data?.project_details || {};

      const projectManager = response.data?.project_manager || {};

      // DIRECTLY MAP API RESPONSE
      const mappedQuoteReference =
        projectDetails.quotation_no || "QT-2026-0842";

      setQuoteReference(mappedQuoteReference);

      methods.reset({
        company: projectDetails.company || "",

        delivery_address: projectDetails.delivery_address || "",

        pm_name: projectManager.name || "",

        pm_mobile: projectManager.mobile || "",

        pm_email:
          projectManager.email ||
          projectDetails.company_email ||
          projectDetails.customer_email ||
          "",

        site_name: "",

        site_mobile: "",

        site_email: "",

        requested_delivery_date: "",

        po_number: "",

        agreed_payment_terms: "50% advance, 50% before delivery",

        order_date: getInputDate(new Date()),

        acknowledge_terms: false,

        deal_number: String(projectDetails.deal_id || ""),

        // quotation_no is Quote Reference
        quote_number: mappedQuoteReference,
      });
    } catch (error) {
      const message =
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : "Unable to load order acceptance details.";

      console.error("Failed to load order acceptance prefill", error);

      setOrderAcceptanceError(message);
    } finally {
      setIsLoadingOrderAcceptance(false);
    }
  };

  // ----------------------------------------------------------------------

  useEffect(() => {
    handleOrderAcceptance();
  }, []);

  // ----------------------------------------------------------------------

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  // ----------------------------------------------------------------------

  const handleBackToProposal = () => {
    if (activeProjectId) {
      navigate(paths.engineering.proposalBuilder(activeProjectId));
    }
  };

  // ----------------------------------------------------------------------

  const handleSubmitOrder = handleSubmit(async (values) => {
    if (!quotationId) {
      setSubmitError("Quotation ID not found.");
      return;
    }

    try {
      setSubmitError("");

      const payload: SubmitOrderAcceptancePayload = {
        company: values.company,

        delivery_address: values.delivery_address,

        pm_name: values.pm_name,

        pm_mobile: values.pm_mobile,

        pm_email: values.pm_email,

        // REQUIRED SITE MANAGER
        site_name: values.site_name,

        site_mobile: values.site_mobile,

        site_email: values.site_email,

        requested_delivery_date: values.requested_delivery_date,

        po_number: values.po_number,

        agreed_payment_terms: values.agreed_payment_terms,

        order_date: values.order_date,
      };

      const response = await submitOrderAcceptance(quotationId, payload);

      if (response.status === false) {
        throw new Error(response.msg || "Unable to submit order.");
      }

      const orderReference =
        response.data?.order_number || response.data?.order_id;

      setAcceptedOrderNumber(
        orderReference ? String(orderReference) : fallbackOrderNumber,
      );

      setAcceptedOrderStatus(normalizeOrderStatus(response.data?.status));

      setAcceptedClientName(values.company || "");

      setSubmitted(true);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (error) {
      console.error(error);

      setSubmitError(
        getErrorMessage(
          error,
          error.error.message || "Unable to submit order.",
        ),
      );
    }
  });
  const today = new Date();

  today.setHours(0, 0, 0, 0);
  // ----------------------------------------------------------------------

  return (
    <Box>
      <Card sx={{ mt: 3 }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
          <FormProvider methods={methods} onSubmit={handleSubmitOrder}>
            <Stack spacing={3}>
              {/* HEADER */}
              <Box
                sx={{
                  p: 2.25,
                  borderRadius: 1.5,
                  border: "1px solid",
                  borderColor: "primary.light",
                  bgcolor: "primary.lighter",
                }}
              >
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography variant="caption" color="text.secondary">
                      Quote Reference
                    </Typography>

                    <Typography
                      variant="subtitle2"
                      color="primary.main"
                      fontWeight={700}
                    >
                      {/* {quoteReference} */}
                      Q123456
                    </Typography>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography variant="caption" color="text.secondary">
                      Project
                    </Typography>

                    <Typography variant="subtitle2" fontWeight={700}>
                      {projectName}
                    </Typography>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography variant="caption" color="text.secondary">
                      Value (Ex GST)
                    </Typography>

                    <Typography variant="subtitle2" fontWeight={700}>
                      {formatCurrency(quoteValueExGst)}
                    </Typography>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography variant="caption" color="text.secondary">
                      Value (Inc GST)
                    </Typography>

                    <Typography
                      variant="subtitle2"
                      color="primary.main"
                      fontWeight={700}
                    >
                      {formatCurrency(quoteValueIncGst)}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              {orderAcceptanceError && (
                <Typography variant="body2" color="error">
                  {orderAcceptanceError}
                </Typography>
              )}

              {/* COMPANY DETAILS */}
              <Box>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  Company & Project Details
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <RHFTextField
                      name="company"
                      size="small"
                      label="Company Name"
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <RHFTextField
                      name="delivery_address"
                      size="small"
                      label="Delivery Address"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <RHFTextField
                      name="deal_number"
                      size="small"
                      label="Deal Number"
                      InputProps={{
                        readOnly: true,
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <RHFTextField
                      name="quote_number"
                      size="small"
                      label="Quote Number"
                      InputProps={{
                        readOnly: true,
                      }}
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* PROJECT MANAGER */}
              <Box>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  Project Manager
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFTextField
                      name="pm_name"
                      size="small"
                      label="Contact Name"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFTextField
                      name="pm_mobile"
                      size="small"
                      label="Mobile"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFTextField name="pm_email" size="small" label="Email" />
                  </Grid>
                </Grid>
              </Box>

              {/* SITE MANAGER */}

              <Box>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  Site Manager
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFTextField
                      name="site_name"
                      size="small"
                      label="Contact Name"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFTextField
                      name="site_mobile"
                      size="small"
                      label="Mobile"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFTextField
                      name="site_email"
                      size="small"
                      label="Email"
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* ORDER DETAILS */}
              <Box>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  Order Details
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFDatePicker
                      name="requested_delivery_date"
                      size="small"
                      label="Requested Delivery Date"
                      minDate={today}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFTextField
                      name="po_number"
                      size="small"
                      label="PO Number"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <RHFTextField
                      name="agreed_payment_terms"
                      size="small"
                      label="Agreed Payment Terms"
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* APPROVAL */}
              <Box>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  Approval
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <RHFDatePicker
                      name="order_date"
                      label="Order Date"
                      minDate={today}
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* TERMS */}
              <Box
                sx={{
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 1.5,
                  bgcolor: "background.default",
                  px: 2,
                  py: 1.5,
                }}
              >
                <RHFCheckbox
                  name="acknowledge_terms"
                  label={
                    <Typography variant="body2">
                      I acknowledge and accept the terms and conditions outlined
                      in Quote {quoteReference}.
                    </Typography>
                  }
                />
              </Box>

              {submitError && (
                <Typography variant="body2" color="error">
                  {submitError}
                </Typography>
              )}

              {/* BUTTONS */}
              <Stack
                direction={{
                  xs: "column",
                  sm: "row",
                }}
                spacing={1.5}
              >
                <Button
                  type="button"
                  variant="outlined"
                  color="inherit"
                  onClick={handleBackToProposal}
                >
                  Back to Proposal
                </Button>

                <LoadingButton
                  type="submit"
                  variant="contained"
                  color="success"
                  loading={isSubmitting || isLoadingOrderAcceptance}
                  startIcon={<CheckCircle size={18} />}
                  sx={{
                    flexGrow: 1,
                    fontWeight: 700,
                  }}
                >
                  Submit Order
                </LoadingButton>
              </Stack>
            </Stack>
          </FormProvider>
        </CardContent>
      </Card>

      {/* SUCCESS DIALOG */}
      <Dialog open={submitted} fullWidth maxWidth="md">
        <DialogTitle>
          <Typography variant="subtitle1" fontWeight={800}>
            Order Status
          </Typography>
        </DialogTitle>

        <DialogContent dividers>
          <OrderAcceptedSuccess
            activeProjectId={activeProjectId}
            orderNumber={acceptedOrderNumber}
            quoteReference={quoteReference}
            projectName={projectName}
            clientName={acceptedClientName}
            orderValueIncGst={quoteValueIncGst}
            orderStatus={acceptedOrderStatus}
          />
        </DialogContent>
      </Dialog>
    </Box>
  );
}
