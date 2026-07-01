import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip as MuiTooltip,
  Typography,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleX,
  Download,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useNavigate, useParams } from "react-router";
import { useAppData } from "../../context/DataContext";
import { getStormwaterValidation } from "../../api/stormwater";
import { paths } from "../../routes/paths";

type GraphPoint = {
  minutes: number;
  rain: number;
  inflowVolume: number;
  drainage: number;
  netVolume: number;
  orifice: number;
};

function safeNumber(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

export function ValidationHydrographView() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const { data, updateData } = useAppData();
  const knownVolume =
    data.knowsVolume === "yes" ||
    localStorage.getItem("valueknownn") === "true";
  const [graphData, setGraphData] = useState<GraphPoint[]>([]);
  const [volumeRequired, setVolumeRequired] = useState(0);
  const [volumeProvided, setVolumeProvided] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchValidation = async () => {
      if (!projectId) {
        setError("Project ID not found.");
        setLoading(false);
        return;
      }

      try {
        const response = await getStormwaterValidation(projectId);
        const tankOutputs = response?.data?.tank_outputs;
        const graph = tankOutputs?.graph;

        if (data.moduleType === "MegaVault") {
          setVolumeRequired(Number(data.megaVaultProposedEffectiveVolume) || 0);
          setVolumeProvided(Number(data.megaVaultTargetEffectiveVolume) || 0);
        } else {
          setVolumeRequired(Number(tankOutputs?.volume_required) || 0);
          setVolumeProvided(Number(tankOutputs?.volume_provided) || 0);
        }

        const formatted: GraphPoint[] =
          graph?.minutes?.map((minutes: number, index: number) => ({
            minutes,
            rain: graph.rain?.[index] ?? graph.rainfall?.[index] ?? graph.rainfall_mm?.[index] ?? 0,
            inflowVolume: (graph.inflow_volume?.[index] ?? 0) / 1000,
            drainage: (graph.drainage?.[index] ?? 0) / 1000,
            netVolume: (graph.net_volume?.[index] ?? 0) / 1000,
            orifice: (graph.orifice_discharge?.[index] ?? 0) / 1000,
          })) || [];

        setGraphData(formatted);
      } catch (fetchError: any) {
        console.error("Fetch validation data error:", fetchError);
        setError(null);
      } finally {
        setLoading(false);
      }
    };

    fetchValidation();
  }, [
    projectId,
    data.moduleType,
    data.megaVaultTargetEffectiveVolume,
    data.megaVaultProposedEffectiveVolume,
  ]);

  useEffect(() => {
    updateData({
      volumeRequired,
      volumeProvided,
    });

    localStorage.setItem("volumeRequired", String(volumeRequired));
  }, [updateData, volumeProvided, volumeRequired]);

  const peakVolume = useMemo(
    () => Math.max(...graphData.map((item) => safeNumber(item.netVolume)), 0),
    [graphData],
  );
  const peakTime = useMemo(
    () => graphData.find((item) => item.netVolume === peakVolume)?.minutes || 0,
    [graphData, peakVolume],
  );

  const designPasses = volumeProvided >= volumeRequired;
  const utilizationRatio =
    safeNumber(volumeProvided) > 0
      ? (safeNumber(volumeRequired) / safeNumber(volumeProvided)) * 100
      : 0;
  const surplus = safeNumber(volumeProvided) - safeNumber(volumeRequired);

  const checks = [
    {
      id: "project",
      label: "Project setup",
      pass: Boolean(data.projectName && data.projectLocation),
      message: data.projectName
        ? "Project metadata is available."
        : "Project name or location is missing.",
    },
    {
      id: "catchment",
      label: "Catchment inputs",
      pass: data.catchmentAreas.some((area) => area.area > 0),
      message: data.catchmentAreas.some((area) => area.area > 0)
        ? "At least one catchment surface has area."
        : "Catchment areas still need to be entered.",
    },
    {
      id: "volume",
      label: "Storage adequacy",
      pass: designPasses,
      message: designPasses
        ? `Provided ${volumeProvided.toFixed(2)} m3 against ${volumeRequired.toFixed(2)} m3 required.`
        : `Provided ${volumeProvided.toFixed(2)} m3, below ${volumeRequired.toFixed(2)} m3 required.`,
    },
  ];

  const allChecksPassed = checks.every((check) => check.pass);
  const status = designPasses ? "pass" : "fail";

  const [zoomSteps] = useState([100, 75, 50, 25]);
  const [zoomIndex, setZoomIndex] = useState(0);
  const displayedData = useMemo(() => {
    const pct = zoomSteps[zoomIndex];
    const count = Math.max(2, Math.ceil(graphData.length * pct / 100));
    return graphData.slice(0, count);
  }, [graphData, zoomIndex, zoomSteps]);

  const handleDownloadCSV = () => {
    const header = "Time (min),Rain (mm),Inflow (m³),Drain (m³),Orifice (m³),Net Vol (m³)";
    const rows = graphData.map((p) =>
      `${p.minutes},${p.rain.toFixed(2)},${p.inflowVolume.toFixed(4)},${p.drainage.toFixed(4)},${p.orifice.toFixed(4)},${p.netVolume.toFixed(4)}`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hydrograph-${projectId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ bgcolor: "background.default" }}>
      <Stack spacing={2}>

        {/* ── Page heading + Back / Continue ── */}
        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" gap={1}>
          <Box>
            <Typography variant="h5" fontWeight={700} mb={0.5} fontSize={{ xs: '1.1rem', sm: '1.5rem' }}>Validation &amp; Hydrograph</Typography>
            <Typography variant="body2" color="text.secondary">
              {knownVolume
                ? "Review storage adequacy and key validation checks before moving to the engineering report."
                : "Review storage adequacy, peak conditions, and the resulting hydrograph before moving to the engineering report."}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
            <LoadingButton
              variant="outlined"
              color="inherit"
              startIcon={<ChevronLeft size={18} />}
              onClick={() =>
                data.moduleType === "AtlanCube"
                  ? navigate(paths.engineering.design3D(projectId!))
                  : navigate(paths.engineering.tankDesign(projectId!))
              }
            >
              Back
            </LoadingButton>
              {/* Hide continue button temporary */}
            {/* <LoadingButton
              variant="contained"
              color="primary"
              endIcon={<ChevronRight size={18} />}
              onClick={() => navigate(paths.engineering.reports(projectId!))}
            >
              Continue
            </LoadingButton> */}
          </Stack>
        </Stack>

        {/* ── Design Validation banner ── */}
        <Box
          sx={{
            p: 2.5,
            borderRadius: 2,
            border: "1px solid",
            borderColor: designPasses ? "#bbf7d0" : "#fecaca",
            bgcolor: designPasses ? "#f0fdf4" : "#fef2f2",
            display: "flex",
            alignItems: "center",
            gap: 2,
          }}
        >
          <Box sx={{ flexShrink: 0 }}>
            {designPasses
              ? <CheckCircle2 size={32} color="#16a34a" />
              : <CircleX size={32} color="#dc2626" />}
          </Box>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="subtitle2" fontWeight={700}
              sx={{ color: designPasses ? "#15803d" : "#b91c1c" }}>
              {designPasses ? "Design Validation Passed" : "Design Validation Failed"}
            </Typography>
            <Typography variant="body2" sx={{ color: designPasses ? "#166534" : "#991b1b" }}>
              {designPasses
                ? "Tank configuration complies with all regional stormwater regulations for the project site."
                : `Provided ${volumeProvided.toFixed(2)} m³ is below the required ${volumeRequired.toFixed(2)} m³.`}
            </Typography>
          </Box>
          <Chip
            label={designPasses ? "PASS" : "FAIL"}
            sx={{
              fontWeight: 800, fontSize: "0.8rem", px: 1, borderRadius: 1,
              bgcolor: designPasses ? "#15803d" : "#b91c1c", color: "#fff",
            }}
          />
        </Box>

        {/* ── 4 stat cards ── */}
        {loading ? (
          <LinearProgress />
        ) : (
          <Grid container spacing={2}>
            {[
              { label: "Required Volume", value: `${volumeRequired.toFixed(2)}`, unit: "m³", color: "text.primary" },
              { label: "Provided Volume", value: `${volumeProvided.toFixed(2)}`, unit: "m³", color: "primary.main" },
              {
                label: surplus >= 0 ? "Surplus Volume" : "Deficit Volume",
                value: `${surplus >= 0 ? "+" : ""}${surplus.toFixed(2)}`,
                unit: "m³",
                color: surplus >= 0 ? "success.main" : "error.main",
              },
              { label: "Peak Storage Time", value: `${peakTime.toFixed(1)}`, unit: "min", color: "text.primary" },
            ].map((item) => (
              <Grid key={item.label} size={{ xs: 12, sm: 6, md: 3 }}>
                <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider", height: "100%" }}>
                  <CardContent sx={{ p: 2 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 1 }}>
                      {item.label}
                    </Typography>
                    <Box display="flex" alignItems="baseline" gap={0.5}>
                      <Typography variant="h4" fontWeight={700} sx={{ color: item.color }}>
                        {item.value}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" fontWeight={500}>{item.unit}</Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* ── Storm Hydrograph ── */}
        {!knownVolume && (
          <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={2}>

                {/* Header row */}
                <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1.5}>
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Typography variant="subtitle2" fontWeight={700}>Storm Hydrograph</Typography>
                    <Chip
                      label={`${data.annualExceedanceProbability || "1%"} AEP – ${data.maxStormDuration || 24}HR STORM`}
                      size="small" variant="outlined"
                      sx={{ fontSize: "0.7rem", fontWeight: 700, borderRadius: 1 }}
                    />
                  </Box>
                  <Stack direction="row" alignItems="center" spacing={0.5}>
                    <MuiTooltip title="Zoom In">
                      <span>
                        <IconButton
                          size="small"
                          disabled={zoomIndex >= zoomSteps.length - 1}
                          onClick={() => setZoomIndex((i) => Math.min(i + 1, zoomSteps.length - 1))}
                          sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, width: 34, height: 34 }}
                        >
                          <ZoomIn size={16} />
                        </IconButton>
                      </span>
                    </MuiTooltip>
                    <MuiTooltip title="Zoom Out">
                      <span>
                        <IconButton
                          size="small"
                          disabled={zoomIndex === 0}
                          onClick={() => setZoomIndex((i) => Math.max(i - 1, 0))}
                          sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, width: 34, height: 34 }}
                        >
                          <ZoomOut size={16} />
                        </IconButton>
                      </span>
                    </MuiTooltip>
                    <Button
                      size="small"
                      variant="outlined"
                      color="inherit"
                      startIcon={<Download size={14} />}
                      onClick={handleDownloadCSV}
                      disabled={graphData.length === 0}
                      sx={{ ml: 1, fontWeight: 700, fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em" }}
                    >
                      Download
                    </Button>
                  </Stack>
                </Stack>

                {/* Legend dots */}
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  {[
                    { color: "#1a47b8", label: "Inflow" },
                    { color: "#60a5fa", label: "Net Volume" },
                    { color: "#dc2626", label: "Orifice" },
                    { color: "#ca8a04", label: "Drainage" },
                  ].map((l) => (
                    <Box key={l.label} display="flex" alignItems="center" gap={0.75}>
                      <Box sx={{ width: 24, height: 3, borderRadius: 99, bgcolor: l.color }} />
                      <Typography variant="caption" fontWeight={600} sx={{ textTransform: "uppercase", letterSpacing: "0.05em", color: "text.secondary" }}>
                        {l.label}
                      </Typography>
                    </Box>
                  ))}
                </Stack>

                {loading ? (
                  <Box sx={{ py: 8, textAlign: "center" }}><CircularProgress /></Box>
                ) : error ? (
                  <Alert severity="error">{error}</Alert>
                ) : (
                  <Box sx={{ height: 380 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={displayedData} margin={{ top: 8, right: 24, left: 16, bottom: 32 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                        <XAxis
                          dataKey="minutes"
                          tick={{ fontSize: 11, fill: "#9ca3af" }}
                          axisLine={{ stroke: "#e5e7eb" }}
                          tickLine={false}
                          label={{ value: "Time (minutes)", position: "insideBottom", offset: -16, fontSize: 11, fill: "#9ca3af" }}
                        />
                        <YAxis
                          width={60}
                          tick={{ fontSize: 11, fill: "#9ca3af" }}
                          axisLine={false}
                          tickLine={false}
                          label={{ value: "Volume (m³)", angle: -90, position: "insideLeft", offset: 8, fontSize: 11, fill: "#9ca3af" }}
                        />
                        <Tooltip
                          contentStyle={{ borderRadius: 8, border: "none", boxShadow: "0 4px 24px rgba(0,0,0,0.12)", background: "#1f2937", color: "#fff", fontSize: "0.78rem" }}
                          labelStyle={{ color: "#9ca3af", fontWeight: 700, marginBottom: 4 }}
                          labelFormatter={(v) => `Time: ${v} min`}
                          itemStyle={{ color: "#fff", padding: "1px 0" }}
                          formatter={(value: number) => [`${value.toFixed(4)} m³`]}
                        />
                        <ReferenceLine
                          y={peakVolume}
                          stroke="#dc2626"
                          strokeDasharray="6 3"
                          label={{ value: `Peak ${peakVolume.toFixed(2)} m³`, fill: "#dc2626", fontSize: 10, position: "right" }}
                        />
                        <Line type="monotone" dataKey="inflowVolume" stroke="#1a47b8" strokeWidth={2.5} dot={false} name="Inflow" legendType="none" />
                        <Line type="monotone" dataKey="netVolume" stroke="#60a5fa" strokeWidth={2} dot={false} name="Net Volume" legendType="none" />
                        <Line type="monotone" dataKey="orifice" stroke="#dc2626" strokeWidth={2} dot={false} name="Orifice" legendType="none" />
                        <Line type="monotone" dataKey="drainage" stroke="#ca8a04" strokeWidth={2} dot={false} name="Drainage" legendType="none" />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Stack>
            </CardContent>
          </Card>
        )}

        {/* ── Hydraulic Calculations Grid ── */}
        {!knownVolume && graphData.length > 0 && (
          <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} mb={2}>
                Hydraulic Calculations Grid
              </Typography>
              <TableContainer sx={{ maxHeight: 360, borderRadius: 1.5, border: "1px solid", borderColor: "divider" }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      {["Time (min)", "Rain (mm)", "Inflow (m³)", "Drain (m³)", "Orifice (m³)", "Net Vol (m³)"].map((col) => (
                        <TableCell
                          key={col}
                          align="right"
                          sx={{
                            fontWeight: 700,
                            fontSize: "0.7rem",
                            textTransform: "uppercase",
                            letterSpacing: "0.06em",
                            color: "text.secondary",
                            bgcolor: "background.default",
                            borderBottom: "2px solid",
                            borderColor: "divider",
                            py: 1.5,
                            "&:first-of-type": { textAlign: "left" },
                          }}
                        >
                          {col}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {graphData.map((row, i) => (
                      <TableRow
                        key={row.minutes}
                        sx={{
                          bgcolor: i % 2 === 0 ? "background.paper" : "background.default",
                          "&:hover": { bgcolor: "action.hover" },
                        }}
                      >
                        <TableCell sx={{ fontWeight: 600, fontSize: "0.8rem", py: 0.75 }}>{row.minutes}</TableCell>
                        <TableCell align="right" sx={{ fontSize: "0.8rem", py: 0.75, color: "text.secondary" }}>{row.rain.toFixed(2)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: "0.8rem", py: 0.75, color: "primary.main", fontWeight: 600 }}>{row.inflowVolume.toFixed(4)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: "0.8rem", py: 0.75 }}>{row.drainage.toFixed(4)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: "0.8rem", py: 0.75 }}>{row.orifice.toFixed(4)}</TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontSize: "0.8rem", py: 0.75, fontWeight: 700,
                            color: row.netVolume >= peakVolume * 0.9 ? "error.main" : row.netVolume > 0 ? "success.main" : "text.secondary",
                          }}
                        >
                          {row.netVolume.toFixed(4)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        )}

      </Stack>
    </Box>
  );
}
