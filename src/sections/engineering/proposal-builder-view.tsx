import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Copy, Download, Eye, Mail, Save, X } from "lucide-react";
import { useNavigate, useParams } from "react-router";

import { useAppData } from "../../context/DataContext";
import { paths } from "../../routes/paths";

import {
  saveQuotation,
  getQuotationPreview,
  getDownloadableQuotation,
  getPdflink,
  getEmailDraft,
  getSendEmail,
  getQuotation,
  type QuotationResponse,
  type SavedQuotationData,
} from "../../api/quotation";

import {
  getProposalPreviewModel,
  ProposalPreviewDocument,
} from "./proposal-preview-view";

function getNumber(value: number | string | undefined, fallback = 0) {
  const parsedValue = Number(value);

  return Number.isFinite(parsedValue) ? parsedValue : fallback;
}

function formatCurrency(value: number | string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(getNumber(value));
}

function getStackLabel(stack?: number) {
  if (!stack || stack < 1) return "Single";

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
  if (!text) return "";

  return text.replace(
    /\b(Single|Double|Triple|Quadruple|Quintuple|\d+\s*Layer)\s+Stack\b/i,
    `${stackLabel} Stack`,
  );
}

function buildApiSystemDescription(systemDescription: any) {
  const stackLabel = getStackLabel(systemDescription?.stack);

  const title = systemDescription?.title || "ATLANCUBE";

  const detailLines = [
    applyStackLabel(systemDescription?.cube_volume, stackLabel),
    systemDescription?.cube_specification,
    systemDescription?.cube_dimension_text,
    systemDescription?.excavation,
    systemDescription?.final_backfill,
    systemDescription?.geotextile_text,
    systemDescription?.liner_text,
    systemDescription?.liner_prewelded,
    systemDescription?.risers,
    systemDescription?.lids,
    systemDescription?.riders_lids,
    systemDescription?.single_clip_text,
    systemDescription?.engineering_drawings,
    systemDescription?.itp,
    systemDescription?.site_supervision,
    systemDescription?.delivery,
  ].filter(Boolean);

  const exclusions = systemDescription?.exclusions?.filter(Boolean) || [];

  return `${title} (${stackLabel} Stack)

${detailLines.map((line: string) => `- ${line}`).join("\n")}${
    exclusions.length
      ? `\n\nExclusions:\n${exclusions
          .map((line: string) => `- ${line}`)
          .join("\n")}`
      : ""
  }`;
}

export function ProposalBuilderView() {
  const { data, updateData } = useAppData();

  const { projectId } = useParams();

  const navigate = useNavigate();

  // ✅ use state properly
  const [quotation, setQuotation] = useState<QuotationResponse | null>(null);

  const pricing = quotation?.pricing;
  const project = quotation?.project;
  const systemDescription = quotation?.systemDescription;

  const [subtotal, setSubtotal] = useState("0");

  const [marginRate, setMarginRate] = useState("0");

  const [isSavingQuotation, setIsSavingQuotation] = useState(false);

  const [isProposalPreviewOpen, setIsProposalPreviewOpen] = useState(false);

  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);

  const [emailDraft, setEmailDraft] = useState({
    to: "",
    pdf_link: "",
    subject: "",
    body: "",
  });

  const [loading, setLoading] = useState({
    preview: false,
    download: false,
    emailDraft: false,
    sendEmail: false,
    copyUrl: false,
  });

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error" | "warning" | "info",
  });

  const subtotalValue = Number(subtotal) || 0;

  const marginRateValue = Number(marginRate) || 0;

  const activeProjectId = projectId || data.projectId || "";

  const proposalPreview = useMemo(
    () =>
      getProposalPreviewModel({
        ...data,
        proposalQuotation: quotation || undefined,
      }),
    [data, quotation],
  );

  const sellPriceValue = useMemo(() => {
    const marginFactor = 1 - marginRateValue / 100;

    if (marginFactor <= 0) {
      return subtotalValue;
    }

    return subtotalValue / marginFactor;
  }, [marginRateValue, subtotalValue]);

  const grossProfitValue = useMemo(
    () => Math.max(sellPriceValue - subtotalValue, 0),
    [sellPriceValue, subtotalValue],
  );

  useEffect(() => {
    if (!pricing) return;

    setSubtotal(String(pricing?.subtotal ?? 0));

    setMarginRate(String(pricing?.gp_percentage ?? 0));
  }, [pricing]);

  const showSnackbar = (
    message: string,
    severity: "success" | "error" | "warning" | "info" = "success",
  ) => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  const defaultDescription = systemDescription
    ? buildApiSystemDescription(systemDescription)
    : `${data.moduleType || "AtlanCube"}`;

  // ✅ GET QUOTATION
  const getQuotationData = async () => {
    try {
      const res = await getQuotation(activeProjectId);

      console.log("Quotation Response", res);

      // ✅ directly save response
      if (res) {
        setQuotation(res);
      } else {
        showSnackbar("Failed to load quotation data", "error");
      }
    } catch (error) {
      console.error(error);

      showSnackbar("Failed to load quotation data", "error");
    }
  };

  useEffect(() => {
    getQuotationData();
  }, []);

  // ✅ DOWNLOAD PDF
  const handleDownloadPdf = async () => {
    if (!quotation?.quotation_id) {
      showSnackbar("Quotation ID not found", "error");
      return;
    }

    try {
      setLoading((prev) => ({
        ...prev,
        download: true,
      }));

      const response = await getDownloadableQuotation(quotation?.quotation_id);

      const base64 = response?.data?.base64;

      const filename =
        response?.data?.filename || `quotation-${quotation?.quotation_id}.pdf`;

      if (!base64) {
        throw new Error("Invalid PDF data");
      }

      const byteCharacters = atob(base64);

      const byteNumbers = new Array(byteCharacters.length);

      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const byteArray = new Uint8Array(byteNumbers);

      const blob = new Blob([byteArray], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download = filename;

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);

      showSnackbar("PDF downloaded successfully", "success");
    } catch (error: any) {
      showSnackbar(error?.message || "Failed to download PDF", "error");
    } finally {
      setLoading((prev) => ({
        ...prev,
        download: false,
      }));
    }
  };

  // ✅ VIEW PROPOSAL
  const handleViewProposal = async () => {
    if (!activeProjectId) {
      showSnackbar("Project ID not found", "error");
      return;
    }

    if (!quotation || !pricing || !systemDescription) {
      showSnackbar("Quotation data missing", "error");
      return;
    }

    try {
      setLoading((prev) => ({
        ...prev,
        preview: true,
      }));

      const payload = {
        calculator_type: systemDescription?.title,

        pricing: {
          ...pricing,
          gp_amount: grossProfitValue,
          gp_percentage: marginRateValue,
          sell_price: sellPriceValue,
          subtotal: subtotalValue,
        },

        systemDescription,
      };

      const saveRes = await saveQuotation(activeProjectId, payload);

      if (!saveRes.status) {
        throw new Error(saveRes.msg || "Failed to save quotation");
      }

      const quotationId = saveRes?.data?.quotation_id;

      if (!quotationId) {
        throw new Error("Quotation ID not found in save response");
      }

      const previewRes = await getQuotationPreview(quotationId);

      if (!previewRes.status) {
        throw new Error(previewRes.msg || "Failed to fetch preview");
      }

      // ✅ update directly
      const previewData = previewRes.data;
      const previewSystemDescription =
        previewData.summary ||
        previewData.systemDescription ||
        systemDescription;

      const nextQuotation: QuotationResponse = {
        ...quotation,
        ...previewData,
        project: previewData.project || quotation.project,
        pricing: previewData.pricing || payload.pricing,
        systemDescription: previewSystemDescription,
      };

      const nextSavedQuotation: SavedQuotationData = {
        deal_id: previewData.deal_id ?? saveRes.data?.deal_id ?? 0,
        quotation_id: previewData.quotation_id || quotationId,
        quotation_no:
          previewData.quotation_no || saveRes.data?.quotation_no || quotationId,
        subtotal: getNumber(
          previewData.pricing?.subtotal ?? payload.pricing.subtotal,
        ),
        total: getNumber(
          previewData.pricing?.sell_price ?? payload.pricing.sell_price,
        ),
      };

      updateData({
        quotationId: nextQuotation.quotation_id || quotationId,
        proposalQuotation: nextQuotation,
        savedQuotation: nextSavedQuotation,
      });
      // ✅ SAVE preview response in quotation state
      // setQuotation(nextQuotation);

      setIsProposalPreviewOpen(true);

      showSnackbar("Preview loaded successfully", "success");
    } catch (error: any) {
      showSnackbar(error?.message || "Something went wrong", "error");
    } finally {
      setLoading((prev) => ({
        ...prev,
        preview: false,
      }));
    }
  };

  // ✅ EMAIL DIALOG
  const handleOpenEmailDialog = async () => {
    if (!quotation?.quotation_id) {
      showSnackbar("Quotation ID not found", "error");
      return;
    }

    try {
      setLoading((prev) => ({
        ...prev,
        emailDraft: true,
      }));

      const res = await getEmailDraft(quotation?.quotation_id);

      if (!res.status) {
        throw new Error(res.msg || "Failed to get email draft");
      }

      setEmailDraft({
        to: res?.data?.to || "",
        subject: res?.data?.subject || "",
        body: res?.data?.body || "",
        pdf_link: res?.data?.pdf_link || "",
      });

      setIsEmailDialogOpen(true);
    } catch (error: any) {
      showSnackbar(error?.message || "Failed to load email draft", "error");
    } finally {
      setLoading((prev) => ({
        ...prev,
        emailDraft: false,
      }));
    }
  };

  // ✅ SEND EMAIL
  const handleSendEmail = async () => {
    try {
      setIsSavingQuotation(true);

      const res = await getSendEmail(quotation?.quotation_id, {
        to: emailDraft.to,
        pdf_link: emailDraft.pdf_link,
        subject: emailDraft.subject,
        body: emailDraft.body,
      });

      if (!res.status) {
        throw new Error(res.msg || "Failed to send email");
      }

      showSnackbar("Email sent successfully", "success");

      setIsEmailDialogOpen(false);

      navigate(paths.engineering.orderAcceptance(data.projectId));
    } catch (error: any) {
      showSnackbar(error?.message || "Failed to send email", "error");
    } finally {
      setIsSavingQuotation(false);
    }
  };

  // ✅ COPY URL
  const handleCopyProposalUrl = async () => {
    if (!quotation?.quotation_id) {
      showSnackbar("Quotation ID not found", "error");
      return;
    }

    try {
      setLoading((prev) => ({
        ...prev,
        copyUrl: true,
      }));

      const res = await getPdflink(quotation?.quotation_id);

      if (!res.status) {
        throw new Error(res.msg || "Failed to get URL");
      }

      const url = res?.data?.pdf_link || res?.data;

      await navigator.clipboard.writeText(url);

      showSnackbar("Proposal URL copied successfully", "success");
    } catch (error: any) {
      showSnackbar(error?.message || "Failed to copy URL", "error");
    } finally {
      setLoading((prev) => ({
        ...prev,
        copyUrl: false,
      }));
    }
  };
  console.log(proposalPreview, "proposalPreview");
  return (
    <Box>
      <Stack spacing={2.5} sx={{ mt: 3 }}>
        <Card>
          <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Project Details
            </Typography>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  disabled
                  fullWidth
                  size="small"
                  label="Project Name"
                  defaultValue={
                    project?.project_name ||
                    data.projectName ||
                    "Detention System - Building A"
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  disabled
                  fullWidth
                  size="small"
                  label="Client Name"
                  defaultValue={
                    project?.client_name ||
                    project?.company ||
                    data.clientName ||
                    data.council ||
                    "Acme Corporation"
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  disabled
                  fullWidth
                  size="small"
                  label="Location"
                  defaultValue={
                    project?.project_address ||
                    data.projectLocation ||
                    data.siteAddress ||
                    "San Francisco, CA"
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  disabled
                  label="System Type"
                  defaultValue={
                    systemDescription?.title || data.moduleType || "AtlanCube"
                  }
                ></TextField>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              spacing={1}
              sx={{ mb: 2 }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                System Description
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Auto-generated from calculations
              </Typography>
            </Stack>

            <TextField
              key={
                systemDescription
                  ? "api-system-description"
                  : "default-system-description"
              }
              fullWidth
              multiline
              minRows={9}
              maxRows={12}
              defaultValue={defaultDescription}
              inputProps={{ spellCheck: false }}
            />
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mt: 1, display: "block" }}
            >
              This description will appear in the proposal. Edit as needed.
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Pricing
            </Typography>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  disabled
                  fullWidth
                  size="small"
                  type="number"
                  label="Subtotal"
                  value={subtotal}
                  onChange={(event) => setSubtotal(event.target.value)}
                  inputProps={{ min: 0, step: 100 }}
                  onWheel={(e) => e.target.blur()}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  disabled
                  fullWidth
                  size="small"
                  type="number"
                  label="GP (%)"
                  value={marginRate}
                  onChange={(event) => setMarginRate(event.target.value)}
                  inputProps={{ min: 0, step: 0.1 }}
                  onWheel={(e) => e.target.blur()}
                />
              </Grid>
            </Grid>

            {/* {pricingItems.length > 0 && (
              <Stack spacing={1.25} sx={{ mt: 2 }}>
                {pricingItems.map((item) => (
                  <Box
                    key={item.item_code}
                    sx={{
                      p: 1.5,
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 1.5,
                      bgcolor: "background.default",
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      spacing={1}
                    >
                      <Box>
                        <Typography variant="body2" fontWeight={700}>
                          {item.item_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {item.item_code} | Qty {item.quantity} | Rate{" "}
                          {formatCurrency(item.rate)}
                        </Typography>
                      </Box>
                      <Typography variant="body2" fontWeight={700}>
                        {formatCurrency(item.total)}
                      </Typography>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )} */}

            <Box
              sx={{
                mt: 2,
                p: 2,
                borderRadius: 1.5,
                bgcolor: "primary.lighter",
                border: "1px solid",
                borderColor: "primary.light",
              }}
            >
              <Stack spacing={1.25}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  spacing={2}
                >
                  <Typography variant="body2" color="text.secondary">
                    Subtotal
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {formatCurrency(subtotalValue)}
                  </Typography>
                </Stack>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  spacing={2}
                >
                  <Typography variant="body2" color="text.secondary">
                    GP ({marginRateValue || 0}%)
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {formatCurrency(grossProfitValue)}
                  </Typography>
                </Stack>
                <Box
                  sx={{
                    borderTop: "2px solid",
                    borderColor: "primary.main",
                    pt: 1.25,
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    spacing={2}
                  >
                    <Typography variant="body2" fontWeight={700}>
                      Sell Price
                    </Typography>
                    <Typography
                      variant="subtitle1"
                      color="primary.main"
                      fontWeight={700}
                    >
                      {formatCurrency(sellPriceValue)}
                    </Typography>
                  </Stack>
                </Box>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Notes & Terms
            </Typography>
            <TextField
              fullWidth
              multiline
              minRows={6}
              defaultValue={`Based on email correspondence dated April 15, 2026.

Standard payment terms apply. 30% deposit, 40% on delivery, 30% on completion.

Quote valid for 30 days from issue date.

All work to be carried out in accordance with Australian Standards and local regulations.`}
            />
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mt: 1, display: "block" }}
            >
              Standard terms and conditions for this proposal.
            </Typography>
          </CardContent>
        </Card>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <Button
            type="button"
            variant="outlined"
            color="inherit"
            startIcon={<Save size={16} />}
          >
            Save Draft
          </Button>

          <Button
            variant="outlined"
            color="primary"
            startIcon={<Eye size={16} />}
            onClick={handleViewProposal}
            disabled={loading.preview}
            sx={{ flexGrow: 1 }}
          >
            {loading.preview ? "Loading..." : "View Proposal"}
          </Button>
        </Stack>

        {/* SNACKBAR */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={() =>
            setSnackbar((prev) => ({
              ...prev,
              open: false,
            }))
          }
          anchorOrigin={{
            vertical: "top",
            horizontal: "right",
          }}
        >
          <Alert
            onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
            severity={snackbar.severity}
            variant="filled"
            sx={{
              width: "100%",
              ...(snackbar.severity === "success" && {
                backgroundColor: "#0B5CFF",
                color: "white",
              }),
            }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>

        {/* PREVIEW DIALOG */}
        <Dialog
          open={isProposalPreviewOpen}
          onClose={() => setIsProposalPreviewOpen(false)}
          fullWidth
          maxWidth="md"
          PaperProps={{
            sx: {
              borderRadius: 1.5,
            },
          }}
        >
          <DialogTitle sx={{ py: 1.5, pr: 6 }}>
            <Typography variant="subtitle1" fontWeight={800}>
              Proposal Preview
            </Typography>
            <IconButton
              aria-label="Close proposal preview"
              onClick={() => setIsProposalPreviewOpen(false)}
              sx={{ position: "absolute", right: 12, top: 10 }}
            >
              <X size={18} />
            </IconButton>
          </DialogTitle>
          <DialogContent
            dividers
            sx={{
              bgcolor: "background.default",
              p: { xs: 1.25, sm: 2 },
            }}
          >
            <ProposalPreviewDocument
              marginRate={marginRate}
              grossProfitValue={grossProfitValue}
              preview={proposalPreview}
            />
          </DialogContent>
          <DialogActions
            sx={{
              px: 2,
              py: 1.5,
              gap: 1,
              flexWrap: "wrap",
              justifyContent: "flex-end",
            }}
          >
            <Button
              variant="outlined"
              startIcon={<Download size={16} />}
              onClick={handleDownloadPdf}
              disabled={loading.download}
            >
              {loading.download ? "Downloading..." : "Download PDF"}
            </Button>
            <Button
              variant="outlined"
              color="success"
              startIcon={<Mail size={16} />}
              onClick={handleOpenEmailDialog}
              disabled={loading.emailDraft}
            >
              {loading.emailDraft ? "Loading..." : "Send Email"}
            </Button>
            <Button
              variant="contained"
              startIcon={<Copy size={16} />}
              onClick={handleCopyProposalUrl}
              disabled={loading.copyUrl}
            >
              {loading.copyUrl ? "Copying..." : "Copy URL"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* EMAIL DIALOG */}
        <Dialog
          open={isEmailDialogOpen}
          onClose={() => setIsEmailDialogOpen(false)}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>Send Email</DialogTitle>

          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="To"
                fullWidth
                value={emailDraft.to}
                onChange={(e) =>
                  setEmailDraft((prev) => ({
                    ...prev,
                    to: e.target.value,
                  }))
                }
              />

              <TextField
                label="Subject"
                fullWidth
                value={emailDraft.subject}
                onChange={(e) =>
                  setEmailDraft((prev) => ({
                    ...prev,
                    subject: e.target.value,
                  }))
                }
              />

              <TextField
                label="Body"
                fullWidth
                multiline
                minRows={6}
                value={emailDraft.body}
                onChange={(e) =>
                  setEmailDraft((prev) => ({
                    ...prev,
                    body: e.target.value,
                  }))
                }
              />
            </Stack>
          </DialogContent>

          <DialogActions>
            <Button onClick={() => setIsEmailDialogOpen(false)}>Cancel</Button>

            <Button
              variant="contained"
              onClick={handleSendEmail}
              disabled={isSavingQuotation}
            >
              Send Email
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </Box>
  );
}
