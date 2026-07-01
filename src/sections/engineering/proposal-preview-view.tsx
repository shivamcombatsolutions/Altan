import { useMemo, useState } from "react";
import { Box, Button, Card, Divider, Stack, Typography } from "@mui/material";
import { CheckCircle, Download, Edit3, Send } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { useAppData } from "../../context/DataContext";
import { paths } from "../../routes/paths";
import { getOrderAcceptancePrefill } from "../../api/quotation";

type AppDataForPreview = ReturnType<typeof useAppData>["data"];

export type ProposalPreviewModel = {
  quoteNumber: string;
  quotationDate: Date;
  validUntilDate: Date;
  clientName: string;
  projectAddress: string;
  systemType: string;
  title: string;
  stackLabel: string;
  proposalLines: string[];
  exclusions: string[];
  subtotal: number;
  total: number;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getNumber(value: number | string | undefined, fallback = 0) {
  const parsedValue = Number(value);

  return Number.isFinite(parsedValue) ? parsedValue : fallback;
}

function getDate(value: string | undefined, fallback: Date) {
  if (!value) {
    return fallback;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? fallback : date;
}

function getStackLabel(stack?: number) {
  if (!stack || stack < 1) {
    return "Single";
  }

  const labels: Record<number, string> = {
    1: "Single",
    2: "Double",
    3: "Triple",
    4: "Quadruple",
    5: "Quintuple",
  };

  return labels[stack] || `${stack} Layer`;
}

function applyStackLabel(text: string | undefined, stackLabel: string) {
  if (!text) {
    return "";
  }

  return text.replace(
    /\b(Single|Double|Triple|Quadruple|Quintuple|\d+\s*Layer)\s+Stack\b/i,
    `${stackLabel} Stack`,
  );
}

export function getProposalPreviewModel(
  data: AppDataForPreview,
): ProposalPreviewModel {
  const quotation = data.proposalQuotation;
  const savedQuotation = data.savedQuotation;
  const project = quotation?.project;
  const pricing = quotation?.pricing;
  const systemDescription = quotation?.systemDescription;

  const stackLabel = getStackLabel(systemDescription?.stack);

  const fallbackQuotationDate = new Date();
  const quotationDate = getDate(quotation?.created_at, fallbackQuotationDate);
  const validUntilDate = getDate(
    quotation?.valid_till,
    new Date(quotationDate),
  );

  if (!quotation?.valid_till) {
    validUntilDate.setDate(validUntilDate.getDate() + 30);
  }

  const proposalLines = systemDescription
    ? [
        applyStackLabel(systemDescription.cube_volume, stackLabel),
        systemDescription.cube_specification,
        systemDescription.cube_dimension_text,
        systemDescription.excavation,
        systemDescription.final_backfill,
        systemDescription.geotextile_text,
        systemDescription.liner_text,
        systemDescription.liner_prewelded,
        systemDescription.risers,
        systemDescription.lids,
        systemDescription.riders_lids,
        systemDescription.single_clip_text,
        systemDescription.engineering_drawings,
        systemDescription.itp,
        systemDescription.site_supervision,
        systemDescription.delivery,
      ].filter((line): line is string => Boolean(line))
    : [
        "1400x1; Half and Single Stack Cube",
        "2600 Half Cubes & 115 Side Plates",
        "8 Cubes Wide x 175 Cubes Long",
        "Dimensions: 9.25m x 201.3m x 0.78m",
        "Geotextile wrapping",
        "Impermeable liner",
        "Includes risers, lids, clips",
        "Engineering drawings included",
        "Delivery included",
      ];

  return {
    quoteNumber:
      quotation?.quotation_no ||
      savedQuotation?.quotation_no ||
      quotation?.quotation_id ||
      savedQuotation?.quotation_id ||
      "CP-2026-0042",

    quotationDate,

    validUntilDate,

    clientName:
      project?.client_name ||
      project?.company ||
      data.clientName ||
      data.council ||
      "Acme Corporation",

    projectAddress:
      project?.project_address ||
      data.projectLocation ||
      data.siteAddress ||
      "San Francisco, CA",

    systemType: data.systemType || "",

    title: systemDescription?.title || data.moduleType || "AtlanCube",

    stackLabel,

    proposalLines,

    exclusions: systemDescription?.exclusions?.length
      ? systemDescription.exclusions
      : ["Backfill", "Primary installation"],

    subtotal: getNumber(pricing?.subtotal, savedQuotation?.subtotal ?? 142500),

    total: getNumber(
      pricing?.sell_price ??
        savedQuotation?.total ??
        pricing?.subtotal ??
        savedQuotation?.subtotal,
      142500,
    ),
  };
}

export function getProposalEmailBody(preview: ProposalPreviewModel) {
  return [
    `Quote #: ${preview.quoteNumber}`,
    `Date: ${formatDate(preview.quotationDate)}`,
    `Valid until: ${formatDate(preview.validUntilDate)}`,
    "",
    `Prepared for: ${preview.clientName}`,
    `Project Address: ${preview.projectAddress}`,
    "",
    `${preview.title} (${preview.stackLabel} Stack)`,
    ...preview.proposalLines.map((line) => `- ${line}`),
    "",
    `Subtotal (Ex GST): ${formatCurrency(preview.subtotal)}`,
    `Total: ${formatCurrency(preview.total)}`,
  ].join("\n");
}

type ProposalPreviewDocumentProps = {
  marginRate?: number;
  grossProfitValue?: number;
  preview: ProposalPreviewModel;
  showOrderAcceptanceButton?: boolean;
  isLoadingOrderAcceptance?: boolean;
  orderAcceptanceError?: string;
  onOrderAcceptance?: () => void;
};

export function ProposalPreviewDocument({
  preview,
  marginRate,
  grossProfitValue,
  showOrderAcceptanceButton = false,
  isLoadingOrderAcceptance = false,
  orderAcceptanceError = "",
  onOrderAcceptance,
}: ProposalPreviewDocumentProps) {
  return (
    <Card sx={{ overflow: "hidden" }}>
      <Box sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
        >
          <Box>
            <Box
              sx={{
                width: 96,
                height: 34,
                display: "grid",
                placeItems: "center",
                bgcolor: "primary.main",
                color: "white",
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              ATLAN
            </Box>

            <Typography variant="caption" color="primary.main" mt={1}>
              Engineering Solutions
            </Typography>

            <Typography
              variant="caption"
              display="block"
              color="text.secondary"
            >
              ABN: 12 345 678 901
            </Typography>
          </Box>

          <Box textAlign={{ xs: "left", sm: "right" }}>
            <Typography variant="caption" display="block">
              Quote #: {preview.quoteNumber}
            </Typography>

            <Typography variant="caption" display="block">
              Date: {formatDate(preview.quotationDate)}
            </Typography>

            <Typography variant="caption" display="block">
              Valid until: {formatDate(preview.validUntilDate)}
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Typography variant="overline" fontWeight={700}>
          Prepared For
        </Typography>

        <Typography variant="subtitle2" fontWeight={700}>
          {preview.clientName}
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {preview.projectAddress}
        </Typography>
      </Box>

      <Box sx={{ bgcolor: "primary.main", color: "white", px: 2.5, py: 1.25 }}>
        <Typography fontWeight={700}>
          Pricing Schedule - {preview.systemType}
        </Typography>
      </Box>

      <Box sx={{ border: "1px solid", borderColor: "primary.main" }}>
        <Stack direction={{ xs: "column", sm: "row" }}>
          <Box sx={{ flex: 1, p: 2.5 }}>
            <Typography fontWeight={700} mb={1}>
              {preview.title} ({preview.stackLabel} Stack)
            </Typography>

            <Stack component="ul" spacing={0.8} sx={{ pl: 2 }}>
              {preview.proposalLines.map((line) => (
                <Typography key={line} component="li" variant="body2">
                  {line}
                </Typography>
              ))}
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Typography variant="caption" fontWeight={700}>
              Exclusions:
            </Typography>

            <Stack component="ul" spacing={0.5} sx={{ pl: 2 }}>
              {preview.exclusions.map((line) => (
                <Typography key={line} component="li" variant="caption">
                  {line}
                </Typography>
              ))}
            </Stack>
          </Box>

          <Box
            sx={{
              width: { xs: "100%", sm: 100 },
              borderLeft: { sm: "1px solid" },
              borderTop: { xs: "1px solid", sm: "none" },
              borderColor: "primary.main",
              textAlign: "center",
              p: 2,
            }}
          >
            <Typography variant="caption">QTY</Typography>

            <Typography variant="h5" color="primary" fontWeight={700}>
              1
            </Typography>
          </Box>
        </Stack>

        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ borderTop: "1px solid", borderColor: "primary.main", p: 2 }}
        >
          <Typography>Subtotal (Ex GST)</Typography>

          <Typography fontWeight={700} color="primary">
            {formatCurrency(preview.subtotal)}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ borderTop: "1px solid", borderColor: "primary.main", p: 2 }}
        >
          <Typography>GP ({marginRate}%)</Typography>

          <Typography fontWeight={700} color="primary">
            {formatCurrency(
              grossProfitValue ??
                getNumber(preview.total) - getNumber(preview.subtotal),
            )}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ borderTop: "1px solid", borderColor: "primary.main", p: 2 }}
        >
          <Typography fontWeight={700}>Total</Typography>

          <Typography fontWeight={700} color="primary">
            {formatCurrency(preview.total)}
          </Typography>
        </Stack>
      </Box>

      <Box sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography fontWeight={700} mb={1}>
          Notes
        </Typography>

        <Box
          sx={{
            p: 2,
            borderRadius: 2,
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "grey.50",
          }}
        >
          <Typography variant="body2" mb={1}>
            Based on email correspondence dated April 15, 2026.
          </Typography>

          <Typography variant="body2" mb={1}>
            Payment terms: 30% deposit, 40% on delivery, 30% on completion.
          </Typography>

          <Typography variant="body2" mb={1}>
            Quote valid for 30 days.
          </Typography>

          <Typography variant="body2">
            Work as per Australian Standards.
          </Typography>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Typography variant="caption" color="text.secondary">
          To proceed, please accept the order or contact us.
        </Typography>

        {showOrderAcceptanceButton && (
          <>
            {orderAcceptanceError && (
              <Typography
                variant="body2"
                color="error"
                sx={{ display: "block", mt: 1 }}
              >
                {orderAcceptanceError}
              </Typography>
            )}

            <Button
              fullWidth
              size="large"
              variant="contained"
              color="success"
              startIcon={<CheckCircle size={18} />}
              onClick={onOrderAcceptance}
              disabled={isLoadingOrderAcceptance}
              sx={{ mt: 2, fontWeight: 700 }}
            >
              {isLoadingOrderAcceptance
                ? "Loading Order Acceptance..."
                : "Proceed to Order Acceptance"}
            </Button>
          </>
        )}

        <Divider sx={{ my: 3 }} />

        <Stack alignItems="center">
          <Typography align="center" variant="caption">
            Atlan Platform | engineering@atlan.com | +1 (555) 123-4567
          </Typography>

          <Typography align="center" variant="caption">
            www.atlanplatform.com
          </Typography>
        </Stack>
      </Box>
    </Card>
  );
}

export function ProposalPreviewView() {
  const { data, updateData } = useAppData();

  const navigate = useNavigate();

  const { projectId } = useParams();

  const [isLoadingOrderAcceptance, setIsLoadingOrderAcceptance] =
    useState(false);

  const [orderAcceptanceError, setOrderAcceptanceError] = useState("");

  const activeProjectId = projectId || data.projectId || "";

  const preview = useMemo(() => {
    return getProposalPreviewModel(data);
  }, [data]);
  console.log("Proposal Preview Model:", preview);
  const emailBody = useMemo(() => {
    return encodeURIComponent(getProposalEmailBody(preview));
  }, [preview]);

  const handleEditProposal = () => {
    if (activeProjectId) {
      navigate(paths.engineering.proposalBuilder(activeProjectId));
    }
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  const handleOrderAcceptance = async () => {
    if (!activeProjectId) {
      setOrderAcceptanceError("Project ID was not found for order acceptance.");
      return;
    }

    try {
      setIsLoadingOrderAcceptance(true);

      setOrderAcceptanceError("");

      const response = await getOrderAcceptancePrefill(activeProjectId);

      if (!response.status) {
        throw new Error("Unable to load order acceptance details.");
      }

      updateData({
        orderAcceptancePrefill: response.data,
      });

      navigate(paths.engineering.orderAcceptance(activeProjectId));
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

  return (
    <Box sx={{ mx: "auto", p: { xs: 2, sm: 3 } }}>
      <Card sx={{ mb: 3, px: 2.5, py: 1.8 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={1.5}
        >
          <Typography variant="h6" fontWeight={700}>
            Proposal Preview
          </Typography>

          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Button
              size="small"
              variant="outlined"
              startIcon={<Edit3 size={16} />}
              onClick={handleEditProposal}
            >
              Edit Proposal
            </Button>

            <Button
              size="small"
              variant="contained"
              startIcon={<Download size={16} />}
              onClick={handleDownloadPdf}
            >
              Download PDF
            </Button>

            <Button
              size="small"
              component="a"
              href={`mailto:?subject=${encodeURIComponent(
                `Proposal ${preview.quoteNumber}`,
              )}&body=${emailBody}`}
              variant="contained"
              color="success"
              startIcon={<Send size={16} />}
            >
              Send to Client
            </Button>
          </Stack>
        </Stack>
      </Card>

      <ProposalPreviewDocument
        preview={preview}
        showOrderAcceptanceButton
        isLoadingOrderAcceptance={isLoadingOrderAcceptance}
        orderAcceptanceError={orderAcceptanceError}
        onOrderAcceptance={handleOrderAcceptance}
      />
    </Box>
  );
}
