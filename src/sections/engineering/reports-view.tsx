import { useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import { useNavigate, useParams } from "react-router";
import { DollarSign, Download, Eye, FileText } from "lucide-react";
import { useAppData } from "../../context/DataContext";
import { paths } from "../../routes/paths";
import { getQuotation } from "../../api/quotation";

const documentationItems = [
  {
    id: "technical-specification",
    title: "Technical Specification",
    description: "Generated on Apr 20, 2026",
    iconColor: "primary.main",
    actions: ["View", "Download"],
  },
  {
    id: "bill-of-materials",
    title: "Bill of Materials",
    description: "47 line items",
    iconColor: "success.main",
    actions: ["View", "Use for Proposal"],
  },
  {
    id: "system-drawing",
    title: "3D System Drawing",
    description: "CAD file attached",
    iconColor: "secondary.main",
    actions: ["View", "Download"],
  },
] as const;

export function ReportsView() {
  const { data } = useAppData();
  const navigate = useNavigate();
  const { projectId } = useParams();

  const openProposalBuilder = async () => {
    const activeProjectId = projectId || data.projectId;

    navigate(paths.engineering.proposalBuilder(activeProjectId));
  };

  return (
    <Box sx={{ minHeight: "100%", p: { xs: 2, md: 3 } }}>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, xl: 12 }}>
          <Stack spacing={3}>
            <Card
              sx={{
                color: "common.white",
                background: "linear-gradient(135deg, #003A8F 0%, #4DA6FF 100%)",
              }}
            >
              <CardContent>
                <Typography variant="h4">Reports & Documentation</Typography>
                <Typography
                  variant="body2"
                  sx={{ color: "rgba(255,255,255,0.85)" }}
                >
                  Assemble the engineering pack for review, client sharing, and
                  downstream documentation.
                </Typography>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Project Summary
                </Typography>
                <Grid container spacing={2}>
                  {[
                    {
                      label: "Project Name",
                      value: data.projectName || "Untitled project",
                    },
                    {
                      label: "Location",
                      value: data.projectLocation || "Not specified",
                    },
                    {
                      label: "Design Event",
                      value: data.annualExceedanceProbability || "Not selected",
                    },
                    {
                      label: "Module Type",
                      value: data.moduleType || "Not selected",
                    },
                  ].map((item) => (
                    <Grid key={item.label} size={{ xs: 12, sm: 6 }}>
                      <Box
                        sx={{
                          p: 2,
                          border: "1px solid",
                          borderColor: "divider",
                          borderRadius: 2,
                        }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          {item.label}
                        </Typography>
                        <Typography variant="subtitle1">
                          {item.value}
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
                <Typography variant="h5" sx={{ mb: 3, fontWeight: 700 }}>
                  Reports & Documentation
                </Typography>

                <Stack spacing={2}>
                  {documentationItems.map((item) => (
                    <Box
                      key={item.id}
                      sx={{
                        p: { xs: 2, md: 2.5 },
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 2,
                        bgcolor: "background.default",
                      }}
                    >
                      <Stack
                        direction={{ xs: "column", md: "row" }}
                        spacing={2}
                        alignItems={{ xs: "stretch", md: "center" }}
                        justifyContent="space-between"
                      >
                        <Stack direction="row" spacing={2} alignItems="center">
                          <Box
                            sx={{
                              width: 34,
                              height: 34,
                              display: "grid",
                              placeItems: "center",
                              color: item.iconColor,
                              flexShrink: 0,
                            }}
                          >
                            <FileText size={24} />
                          </Box>

                          <Box>
                            <Typography variant="subtitle1" fontWeight={600}>
                              {item.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {item.description}
                            </Typography>
                          </Box>
                        </Stack>

                        <Stack
                          direction={{ xs: "column", sm: "row" }}
                          spacing={1.25}
                          justifyContent={{ xs: "stretch", md: "flex-end" }}
                        >
                          {item.actions.map((action) => {
                            const isPrimary = action === "Use for Proposal";
                            const IconComponent =
                              action === "Download" ? Download : FileText;

                            return (
                              <Button
                                key={`${item.id}-${action}`}
                                type="button"
                                variant={isPrimary ? "contained" : "outlined"}
                                color="primary"
                                onClick={
                                  action === "Use for Proposal"
                                    ? openProposalBuilder
                                    : undefined
                                }
                                // disabled={isPrimary}
                                startIcon={
                                  action === "View" ? (
                                    <Eye size={18} />
                                  ) : (
                                    <IconComponent size={18} />
                                  )
                                }
                                sx={{
                                  minWidth: { xs: "100%", sm: 114 },
                                  minHeight: 52,
                                  borderRadius: 1.5,
                                  fontWeight: 700,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {action}
                              </Button>
                            );
                          })}
                        </Stack>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid>

        {/* <Grid size={{ xs: 12, xl: 3.2 }}>
          <Stack spacing={2}>
            <Card>
              <CardContent>
                <Typography variant="subtitle2" sx={{ mb: 2 }}>
                  Report Sections
                </Typography>
                <Stack spacing={1}>
                  {[
                    "Project Information",
                    "Design Criteria",
                    "Catchment Analysis",
                    "Hydrograph Results",
                    "Product Specifications",
                    "Design Validation",
                    "Bill of Materials",
                  ].map((label) => (
                    <Stack
                      key={label}
                      direction="row"
                      spacing={1}
                      alignItems="center"
                    >
                      <Checkbox checked size="small" />
                      <Typography variant="body2">{label}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="subtitle2" sx={{ mb: 2 }}>
                  Disclaimer
                </Typography>
                <Stack spacing={1}>
                  {[
                    "Reports are for preliminary design purposes only.",
                    "Professional engineer review and certification are still required.",
                    "Local authority approval must be obtained before construction.",
                    "Site-specific conditions may change the final design.",
                  ].map((line) => (
                    <Typography
                      key={line}
                      variant="body2"
                      color="text.secondary"
                    >
                      {line}
                    </Typography>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid> */}
      </Grid>
    </Box>
  );
}
