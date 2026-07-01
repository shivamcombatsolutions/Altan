import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import {
  CalendarCheck,
  CheckCircle,
  Download,
  FileText,
  Home,
} from "lucide-react";
import { useNavigate } from "react-router";

import { paths } from "../../routes/paths";

type OrderAcceptedSuccessProps = {
  activeProjectId: string;
  orderNumber: string;
  quoteReference: string;
  projectName: string;
  clientName: string;
  orderValueIncGst: number;
  orderStatus?: "CONFIRMED" | "PENDING" | string;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function getStatusMeta(status?: string) {
  const isConfirmed = status?.toUpperCase() === "CONFIRMED";

  if (isConfirmed) {
    return {
      label: "Confirmed",
      title: "Order Confirmed Successfully",
      subtitle: "Your order has been confirmed and the project is now active",
      chipColor: "success" as const,
      mainColor: "success.main",
      lightColor: "success.light",
      lighterColor: "success.lighter",
      icon: <CheckCircle size={42} strokeWidth={2.5} />,
      downloadLabel: "Download Order Confirmation",
    };
  }

  return {
    label: "Pending",
    title: "Order Submitted",
    subtitle: "Your order has been submitted and is pending confirmation",
    chipColor: "warning" as const,
    mainColor: "warning.main",
    lightColor: "warning.light",
    lighterColor: "warning.lighter",
    icon: <CalendarCheck size={42} strokeWidth={2.5} />,
    downloadLabel: "Download Order Summary",
  };
}

export function OrderAcceptedSuccess({
  activeProjectId,
  orderNumber,
  quoteReference,
  projectName,
  clientName,
  orderValueIncGst,
  orderStatus,
}: OrderAcceptedSuccessProps) {
  const navigate = useNavigate();

  const statusMeta = getStatusMeta(orderStatus);

  const isConfirmed = statusMeta.label === "Confirmed";

  const nextSteps = isConfirmed
    ? [
        {
          icon: <CheckCircle size={16} />,
          color: "success.main",
          text: "Order confirmation has been completed successfully",
        },
        {
          icon: <FileText size={16} />,
          color: "primary.main",
          text: "Engineering team will commence detailed design within 3 business days",
        },
        {
          icon: <CalendarCheck size={16} />,
          color: "warning.main",
          text: "Production schedule will be confirmed shortly",
        },
      ]
    : [
        {
          icon: <CalendarCheck size={16} />,
          color: "warning.main",
          text: "Order request received and waiting for confirmation",
        },
        {
          icon: <FileText size={16} />,
          color: "primary.main",
          text: "Project details will be reviewed before confirmation",
        },
      ];

  const handleDownloadConfirmation = () => {
    const confirmationText = [
      `Order Number: ${orderNumber}`,
      `Quote Reference: ${quoteReference}`,
      `Project: ${projectName}`,
      `Client: ${clientName}`,
      `Order Value Inc GST: ${formatCurrency(orderValueIncGst)}`,
      `Status: ${statusMeta.label}`,
    ].join("\n");

    const blob = new Blob([confirmationText], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = `${orderNumber.toLowerCase()}-confirmation.txt`;

    link.click();

    URL.revokeObjectURL(url);
  };

  const handleViewProjectTimeline = () => {
    if (activeProjectId) {
      navigate(paths.dashboard.root);
    }
  };

  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <Card
        sx={{
          mt: 3,
          borderRadius: 1.5,
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack spacing={3} alignItems="center">
            {/* STATUS ICON */}
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: "50%",
                bgcolor: statusMeta.lighterColor,
                display: "grid",
                placeItems: "center",
                color: statusMeta.mainColor,
              }}
            >
              {statusMeta.icon}
            </Box>

            {/* TITLE */}
            <Stack spacing={0.75} alignItems="center" textAlign="center">
              <Typography variant="h4" fontWeight={800}>
                {statusMeta.title}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                {statusMeta.subtitle}
              </Typography>
            </Stack>

            {/* ORDER DETAILS */}
            <Box
              sx={{
                width: "100%",
                p: { xs: 2, sm: 2.5 },
                borderRadius: 1.5,
                border: "1px solid",
                borderColor: statusMeta.lightColor,
                bgcolor: statusMeta.lighterColor,
              }}
            >
              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Order Number
                  </Typography>

                  <Typography variant="subtitle2" fontWeight={700}>
                    {quoteReference}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Quote Reference
                  </Typography>

                  <Typography variant="subtitle2" fontWeight={700}>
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
                    Client
                  </Typography>

                  <Typography variant="subtitle2" fontWeight={700}>
                    {clientName}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Order Value (Inc GST)
                  </Typography>

                  <Typography
                    variant="subtitle1"
                    color={statusMeta.mainColor}
                    fontWeight={800}
                  >
                    {formatCurrency(orderValueIncGst)}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      display: "block",
                      mb: 0.5,
                    }}
                  >
                    Status
                  </Typography>

                  <Chip
                    size="small"
                    color={statusMeta.chipColor}
                    label={statusMeta.label}
                    sx={{
                      fontWeight: 700,
                    }}
                  />
                </Grid>
              </Grid>
            </Box>

            {/* NEXT STEPS */}
            <Box
              sx={{
                width: "100%",
                p: { xs: 2, sm: 2.5 },
                borderRadius: 1.5,
                border: "1px solid",
                borderColor: "primary.light",
                bgcolor: "primary.lighter",
              }}
            >
              <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 2 }}>
                Next Steps
              </Typography>

              <Stack spacing={1.25}>
                {nextSteps.map((step) => (
                  <Stack
                    key={step.text}
                    direction="row"
                    alignItems="flex-start"
                    spacing={1.25}
                  >
                    <Box
                      sx={{
                        color: step.color,
                        display: "flex",
                        mt: 0.15,
                      }}
                    >
                      {step.icon}
                    </Box>

                    <Typography variant="body2">{step.text}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>

            {/* ACTION BUTTONS */}
            <Stack spacing={1.25} sx={{ width: "100%" }}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<Download size={16} />}
                onClick={handleDownloadConfirmation}
                sx={{
                  fontWeight: 700,
                }}
              >
                {statusMeta.downloadLabel}
              </Button>

              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                onClick={handleViewProjectTimeline}
              >
                View Project Timeline
              </Button>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<Home size={16} />}
                onClick={() => navigate(paths.dashboard.root)}
                sx={{
                  fontWeight: 700,
                }}
              >
                Back to Dashboard
              </Button>
            </Stack>

            <Divider sx={{ width: "100%" }} />

            <Typography variant="caption" color="text.secondary">
              Questions? Contact your account manager for additional support.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
