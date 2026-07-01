import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Grid,
  IconButton,
  MenuItem,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import { Icon } from "@iconify/react";
import { Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { useAppData } from "../../context/DataContext";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import { paths } from "../../routes/paths";
import {
  DEFAULT_PIPE,
  DEFAULT_SOAKWELL,
  getPipeVolume,
  getSoakwellVolume,
  PIPE_DIAMETERS,
  SOAKWELL_SIZES,
} from "./additional-storage-config";
import {
  getStormwaterCatchment,
  saveStormwaterCatchment,
} from "../../api/stormwater";
import { validateMaxDecimals } from "../../utils/validation";

type StorageFormValues = {
  pondingDepths: {
    roof: number;
    carpark: number;
    landscaping: number;
  };
  soakwells: Array<{
    id: string;
    size: string;
    quantity: number;
  }>;
  pipes: Array<{
    id: string;
    diameter: string;
    quantity: number;
  }>;
  otherStorage: number;
};

type SnackbarState = {
  open: boolean;
  message: string;
  severity: "error" | "success" | "warning" | "info";
};

const numberField = () =>
  yup
    .number()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .test(
      "max-decimals",
      "Only 3 digits are allowed after decimal point.",
      validateMaxDecimals,
    )
    .typeError("Must be a number");

const rowSchema = yup.object({
  id: yup.string().required(),
  size: yup.string().default(""),
  quantity: numberField()
    .integer("Quantity must be an integer.")
    .min(0, "Quantity must be 0 or greater.")
    .required("Quantity is required."),
});

const pipeRowSchema = yup.object({
  id: yup.string().required(),
  diameter: yup.string().default(""),
  quantity: numberField()
    .integer("Length must be an integer.")
    .min(0, "Length must be 0 or greater.")
    .required("Length is required."),
});

const schema = yup.object({
  pondingDepths: yup
    .object({
      roof: numberField()
        .min(0, "Ponding depth must be 0 or greater.")
        .required("Depth is required."),
      carpark: numberField()
        .min(0, "Ponding depth must be 0 or greater.")
        .required("Depth is required."),
      landscaping: numberField()
        .min(0, "Ponding depth must be 0 or greater.")
        .required("Depth is required."),
    })
    .required(),
  soakwells: yup.array().of(rowSchema).min(1).required(),
  pipes: yup.array().of(pipeRowSchema).min(1).required(),
  otherStorage: numberField()
    .min(0, "Additional storage must be 0 or greater.")
    .required("Additional storage is required."),
});

const PONDING_GUIDE = [
  {
    label: "Roof",
    range: "20-50mm typical",
    note: "Check roof loading capacity",
  },
  {
    label: "Carpark",
    range: "50-100mm typical",
    note: "Max 150mm recommended",
  },
  {
    label: "Landscaping",
    range: "100-200mm typical",
    note: "Benefits vegetation",
  },
];

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function safeNumber(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function buildDefaultValues(
  data: ReturnType<typeof useAppData>["data"],
): StorageFormValues {
  return {
    pondingDepths: {
      roof: data.pondingDepths.roof ?? 0,
      carpark: data.pondingDepths.carpark ?? 0,
      landscaping: data.pondingDepths.landscaping ?? 0,
    },
    soakwells: data.soakwells?.length ? data.soakwells : [DEFAULT_SOAKWELL],
    pipes: data.pipes?.length ? data.pipes : [DEFAULT_PIPE],
    otherStorage: data.otherStorage ?? 0,
  };
}

export function AdditionalStorageView() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const { data, updateData } = useAppData();
  const [loading, setLoading] = useState(true);
  const [isEdit, setIsEdit] = useState(false);
  const [otherDescription, setOtherDescription] = useState("");
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });

  const methods = useForm<StorageFormValues>({
    resolver: yupResolver(schema),
    mode: "onChange",
    defaultValues: buildDefaultValues(data),
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = methods;

  const soakwellFields = useFieldArray({ control, name: "soakwells" });
  const pipeFields = useFieldArray({ control, name: "pipes" });
  const pondingDepths = useWatch({
    control,
    name: "pondingDepths",
    defaultValue: buildDefaultValues(data).pondingDepths,
  });
  const soakwells = useWatch({
    control,
    name: "soakwells",
    defaultValue: buildDefaultValues(data).soakwells,
  });
  const pipes = useWatch({
    control,
    name: "pipes",
    defaultValue: buildDefaultValues(data).pipes,
  });
  const otherStorage = useWatch({
    control,
    name: "otherStorage",
    defaultValue: buildDefaultValues(data).otherStorage,
  });

  const showSnackbar = (
    message: string,
    severity: SnackbarState["severity"] = "error",
  ) => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  useEffect(() => {
    const fetchAdditionalStorage = async () => {
      if (!projectId) {
        setLoading(false);
        return;
      }

      try {
        const apiData = await getStormwaterCatchment(projectId);
        setIsEdit(true);

        const nextValues: StorageFormValues = {
          pondingDepths: {
            roof: apiData?.roof_depth_mm || 0,
            carpark: apiData?.carpark_depth_mm || 0,
            landscaping: apiData?.landscaping_depth_mm || 0,
          },
          otherStorage: apiData?.other_additional_volume || 0,
          soakwells: apiData?.precast_soakwells?.length
            ? apiData.precast_soakwells.map((item: any, index: number) => ({
              id: createId(`soakwell-${index}`),
              size: item.size || "",
              quantity: Number(item.quantity) || 0,
            }))
            : [DEFAULT_SOAKWELL],
          pipes: apiData?.stormwater_pipes?.length
            ? apiData.stormwater_pipes.map((item: any, index: number) => ({
              id: createId(`pipe-${index}`),
              diameter: item.diameter_mm ? `${item.diameter_mm}mm` : "",
              quantity: Number(item.length_m) || 0,
            }))
            : [DEFAULT_PIPE],
        };

        const nextPondingVolume = data.catchmentAreas.reduce((sum, area) => {
          const depth =
            area.surfaceType === "Roof"
              ? nextValues.pondingDepths.roof
              : area.surfaceType === "Carpark"
                ? nextValues.pondingDepths.carpark
                : nextValues.pondingDepths.landscaping;

          return sum + (area.area * depth) / 1000;
        }, 0);

        const nextSoakwellVolume = nextValues.soakwells.reduce(
          (sum, item) =>
            sum + getSoakwellVolume(item.size) * (item.quantity || 0),
          0,
        );

        const nextPipeVolume = nextValues.pipes.reduce(
          (sum, item) =>
            sum + getPipeVolume(item.diameter) * (item.quantity || 0),
          0,
        );

        updateData({
          ...nextValues,
          pondingVolume: nextPondingVolume,
          soakwellVolume: nextSoakwellVolume,
          pipeVolume: nextPipeVolume,
          totalAdditionalStorage:
            nextPondingVolume +
            nextSoakwellVolume +
            nextPipeVolume +
            nextValues.otherStorage,
        });
        reset(nextValues);
      } catch (error: any) {
        console.error("Fetch additional storage data error:", error);
        setIsEdit(false);
      } finally {
        setLoading(false);
      }
    };

    fetchAdditionalStorage();
  }, [projectId, reset, updateData]);

  const pondingVolume = useMemo(() => {
    return data.catchmentAreas.reduce((sum, area) => {
      const depth =
        area.surfaceType === "Roof"
          ? Number(pondingDepths?.roof) || 0
          : area.surfaceType === "Carpark"
            ? Number(pondingDepths?.carpark) || 0
            : Number(pondingDepths?.landscaping) || 0;

      return sum + (area.area * depth) / 1000;
    }, 0);
  }, [data.catchmentAreas, pondingDepths]);

  const soakwellVolume = useMemo(
    () =>
      (soakwells || []).reduce(
        (sum, item) =>
          sum +
          getSoakwellVolume(item?.size || "") * (Number(item?.quantity) || 0),
        0,
      ),
    [soakwells],
  );

  const pipeVolume = useMemo(
    () =>
      (pipes || []).reduce(
        (sum, item) =>
          sum +
          getPipeVolume(item?.diameter || "") * (Number(item?.quantity) || 0),
        0,
      ),
    [pipes],
  );

  const totalAdditionalStorage =
    pondingVolume + soakwellVolume + pipeVolume + (Number(otherStorage) || 0);
  const activeComponents = [
    pondingVolume > 0,
    soakwellVolume > 0,
    pipeVolume > 0,
    (Number(otherStorage) || 0) > 0,
  ].filter(Boolean).length;

  const storageBreakdown = [
    {
      label: "Ponding",
      value: pondingVolume,
      helper: `${pondingVolume.toFixed(2)} m3`,
      detail: `${data.catchmentAreas.length} surfaces`,
    },
    {
      label: "Soakwells",
      value: soakwellVolume,
      helper: `${soakwellVolume.toFixed(2)} m3`,
      detail: `${(soakwells || []).reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0)} x ${(soakwells || []).find((item) => item?.size)?.size || "No size selected"}`,
    },
    {
      label: "Pipes",
      value: pipeVolume,
      helper: `${pipeVolume.toFixed(2)} m3`,
      detail: `${(pipes || []).reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0)}m x ${(pipes || []).find((item) => item?.diameter)?.diameter || "300mm"}`,
    },
    {
      label: "Other",
      value: Number(otherStorage) || 0,
      helper: `${(Number(otherStorage) || 0).toFixed(2)} m3`,
      detail: "Additional storage input",
    },
  ];

  const onSubmit = handleSubmit(async (formValues) => {
    if (!projectId) {
      showSnackbar(
        "Project ID missing. Please reopen the project from the dashboard.",
      );
      return;
    }

    const normalizedValues: StorageFormValues = {
      ...formValues,
      soakwells: formValues.soakwells.length
        ? formValues.soakwells
        : [DEFAULT_SOAKWELL],
      pipes: formValues.pipes.length ? formValues.pipes : [DEFAULT_PIPE],
    };

    const payload = {
      roof_depth_mm: Number(normalizedValues.pondingDepths.roof) || 0,
      carpark_depth_mm: Number(normalizedValues.pondingDepths.carpark) || 0,
      landscaping_depth_mm:
        Number(normalizedValues.pondingDepths.landscaping) || 0,
      other_additional_volume: Number(normalizedValues.otherStorage) || 0,
      precast_soakwells: normalizedValues.soakwells
        .filter((item) => item.size && item.quantity > 0)
        .map((item) => ({
          size: item.size,
          quantity: Number(item.quantity) || 0,
        })),
      stormwater_pipes: normalizedValues.pipes
        .filter((item) => item.diameter && item.quantity > 0)
        .map((item) => ({
          diameter_mm: Number(item.diameter.replace(/\D/g, "")) || 0,
          length_m: Number(item.quantity) || 0,
        })),
    };

    try {
      await saveStormwaterCatchment(projectId, payload, isEdit);
      updateData({
        ...normalizedValues,
        pondingVolume,
        soakwellVolume,
        pipeVolume,
        totalAdditionalStorage,
      });
      navigate(paths.engineering.tankInputs(projectId));
    } catch (error: any) {
      showSnackbar(
        error?.details ||
        error?.error?.message ||
        error?.message ||
        "Failed to save additional storage.",
      );
    }
  });

  const handleSaveDraft = handleSubmit(async (formValues) => {
    if (!projectId) return;
    const normalizedValues: StorageFormValues = {
      ...formValues,
      soakwells: formValues.soakwells.length ? formValues.soakwells : [DEFAULT_SOAKWELL],
      pipes: formValues.pipes.length ? formValues.pipes : [DEFAULT_PIPE],
    };
    const payload = {
      roof_depth_mm: Number(normalizedValues.pondingDepths.roof) || 0,
      carpark_depth_mm: Number(normalizedValues.pondingDepths.carpark) || 0,
      landscaping_depth_mm: Number(normalizedValues.pondingDepths.landscaping) || 0,
      other_additional_volume: Number(normalizedValues.otherStorage) || 0,
      precast_soakwells: normalizedValues.soakwells.filter((i) => i.size && i.quantity > 0).map((i) => ({ size: i.size, quantity: Number(i.quantity) || 0 })),
      stormwater_pipes: normalizedValues.pipes.filter((i) => i.diameter && i.quantity > 0).map((i) => ({ diameter_mm: Number(i.diameter.replace(/\D/g, "")) || 0, length_m: Number(i.quantity) || 0 })),
    };
    try {
      await saveStormwaterCatchment(projectId, payload, isEdit);
      setIsEdit(true);
      showSnackbar("Draft saved successfully.", "success");
    } catch (error: any) {
      showSnackbar(error?.message || "Failed to save draft.");
    }
  });

  return (
    <Box sx={{ bgcolor: "background.default" }}>
      <FormProvider methods={methods} onSubmit={onSubmit}>
        <Stack spacing={2}>
          {/* ── Page heading + Save Draft / Continue ── */}
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" flexWrap="wrap" gap={2}>
            <Box>
              <Typography variant="h5" fontWeight={700} mb={0.5}>Additional Storage</Typography>
              <Typography variant="body2" color="text.secondary">
                Supplementary storage and treatment inputs.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <LoadingButton type="button" variant="outlined" color="inherit" loading={isSubmitting} onClick={handleSaveDraft}>
                Save Draft
              </LoadingButton>
              <LoadingButton
                type="submit"
                variant="contained"
                color="primary"
                loading={isSubmitting || loading}
                endIcon={!isSubmitting && !loading ? <Icon icon="eva:arrow-forward-outline" width={18} /> : undefined}
              >
                Continue
              </LoadingButton>
            </Stack>
          </Stack>

          {/* ── Section 1: Ponding Storage ── */}
          <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Typography variant="subtitle2" fontWeight={700}
                    sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    1. Ponding Storage
                  </Typography>
                </Stack>

                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ bgcolor: "background.default" }}>
                        <TableCell sx={{ fontWeight: 700, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", py: 1.25 }}>
                          Surface Type
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", py: 1.25 }}>
                          Area (m²)
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", py: 1.25, minWidth: 180 }}>
                          Ponding Depth (mm)
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", py: 1.25 }}>
                          Volume (m³)
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.catchmentAreas.map((area) => {
                        const fieldName = area.surfaceType === "Roof" ? "roof" : area.surfaceType === "Carpark" ? "carpark" : "landscaping";
                        const depthValue = Number(pondingDepths?.[fieldName]) || 0;
                        const volume = (area.area * depthValue) / 1000;
                        return (
                          <TableRow key={area.id} hover>
                            <TableCell sx={{ py: 1.5 }}>
                              <Typography variant="body2" fontWeight={600}>{area.surfaceType}</Typography>
                            </TableCell>
                            <TableCell sx={{ py: 1.5 }}>
                              <Typography variant="body2">{safeNumber(area.area).toFixed(2)}</Typography>
                            </TableCell>
                            <TableCell sx={{ py: 1.5, minWidth: 160 }}>
                              <RHFTextField
                                name={`pondingDepths.${fieldName}`}
                                size="small"
                                type="number"
                                inputProps={{ inputMode: "decimal", pattern: "[0-9]*[.]?[0-9]*", step: 0.001 }}
                                onWheel={(e) => e.target.blur()}
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ py: 1.5 }}>
                              <Typography variant="subtitle2" fontWeight={700}>{volume.toFixed(2)}</Typography>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Stack>
            </CardContent>
          </Card>

          {/* ── Section 2: Other Storage ── */}
          <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={2}>
                <Typography variant="subtitle2" fontWeight={700}
                  sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  2. Other Storage
                </Typography>
                <Grid container spacing={2}>
                  {/* <Grid size={{ xs: 12, md: 8 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Description
                    </Typography>
                    <Box
                      component="input"
                      type="text"
                      placeholder="e.g. Custom underground tank"
                      value={otherDescription}
                      onChange={(e) => setOtherDescription(e.target.value)}
                      sx={{
                        width: "100%", border: "1px solid", borderColor: "divider", borderRadius: 1,
                        px: 1.75, py: 1.1, fontSize: "0.875rem", outline: "none", bgcolor: "background.paper",
                        color: "text.primary", "&:focus": { borderColor: "primary.main" },
                        "&::placeholder": { color: "text.disabled" },
                      }}
                    />
                  </Grid> */}
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Volume (m³)
                    </Typography>
                    <RHFTextField
                      name="otherStorage"
                      type="number"
                      inputProps={{ min: 0, step: 0.001, inputMode: "decimal", pattern: "[0-9]*[.]?[0-9]{0,3}", style: { textAlign: "right" } }}
                      onWheel={(e) => e.target.blur()}
                    />
                  </Grid>
                </Grid>
              </Stack>
            </CardContent>
          </Card>

          {/* ── Sections 3 & 4: Soakwell + Pipe side by side ── */}
          <Grid container spacing={2}>
            {/* Section 3: Soakwell Storage */}
            <Grid size={{ xs: 12, lg: 6 }}>
              <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider", height: "100%" }}>
                <CardContent sx={{ p: 2 }}>
                  <Stack spacing={2}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                      <Typography variant="subtitle2" fontWeight={700}
                        sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        3. Soakwell Storage
                      </Typography>
                      <LoadingButton
                        type="button" size="small" color="primary"
                        startIcon={<Icon icon="eva:plus-circle-outline" width={18} />}
                        onClick={() => soakwellFields.append({ ...DEFAULT_SOAKWELL, id: createId("soakwell") })}
                        sx={{ textTransform: "none", fontWeight: 600 }}
                      >
                        Add
                      </LoadingButton>
                    </Stack>

                    {soakwellFields.fields.map((field, index) => (
                      <Stack key={field.id} spacing={1.5}>
                        <Stack direction="row" spacing={1.5} alignItems="flex-end">
                          <Box flex={1}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary"
                              sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                              Size
                            </Typography>
                            <RHFTextField name={`soakwells.${index}.size`} select>
                              <MenuItem value="">Select Size...</MenuItem>
                              {SOAKWELL_SIZES.map((size) => (
                                <MenuItem key={size} value={size}>{size}</MenuItem>
                              ))}
                            </RHFTextField>
                          </Box>
                          <Box flex={1}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary"
                              sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                              Quantity
                            </Typography>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <RHFTextField
                                name={`soakwells.${index}.quantity`}
                                type="number"
                                inputProps={{ min: 0, inputMode: "numeric", pattern: "[0-9]*", step: 1 }}
                                onWheel={(e) => e.target.blur()}
                              />
                              {soakwellFields.fields.length > 1 && (
                                <IconButton color="error" size="small" onClick={() => soakwellFields.remove(index)}>
                                  <Trash2 size={16} />
                                </IconButton>
                              )}
                            </Stack>
                          </Box>
                        </Stack>
                        {index < soakwellFields.fields.length - 1 && (
                          <Box sx={{ borderBottom: "1px dashed", borderColor: "divider", mt: 1 }} />
                        )}
                      </Stack>
                    ))}

                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ pt: 1, borderTop: "1px solid", borderColor: "divider" }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary"
                        sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        Total Volume
                      </Typography>
                      <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                        {soakwellVolume.toFixed(2)} m³
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            {/* Section 4: Pipe Storage */}
            <Grid size={{ xs: 12, lg: 6 }}>
              <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider", height: "100%" }}>
                <CardContent sx={{ p: 2 }}>
                  <Stack spacing={2}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                      <Typography variant="subtitle2" fontWeight={700}
                        sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        4. Pipe Storage
                      </Typography>
                      <LoadingButton
                        type="button" size="small" color="primary"
                        startIcon={<Icon icon="eva:plus-circle-outline" width={18} />}
                        onClick={() => pipeFields.append({ ...DEFAULT_PIPE, id: createId("pipe") })}
                        sx={{ textTransform: "none", fontWeight: 600 }}
                      >
                        Add
                      </LoadingButton>
                    </Stack>

                    {pipeFields.fields.map((field, index) => (
                      <Stack key={field.id} spacing={1.5}>
                        <Stack direction="row" spacing={1.5} alignItems="flex-end">
                          <Box flex={1}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary"
                              sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                              Diameter (mm)
                            </Typography>
                            <RHFTextField name={`pipes.${index}.diameter`} select>
                              <MenuItem value="">Select Diameter...</MenuItem>
                              {PIPE_DIAMETERS.map((diameter) => (
                                <MenuItem key={diameter} value={diameter}>{diameter}</MenuItem>
                              ))}
                            </RHFTextField>
                          </Box>
                          <Box flex={1}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary"
                              sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                              Length (m)
                            </Typography>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <RHFTextField
                                name={`pipes.${index}.quantity`}
                                type="number"
                                inputProps={{ min: 0, inputMode: "numeric", pattern: "[0-9]*", step: 1 }}
                                onWheel={(e) => e.target.blur()}
                              />
                              {pipeFields.fields.length > 1 && (
                                <IconButton color="error" size="small" onClick={() => pipeFields.remove(index)}>
                                  <Trash2 size={16} />
                                </IconButton>
                              )}
                            </Stack>
                          </Box>
                        </Stack>
                        {index < pipeFields.fields.length - 1 && (
                          <Box sx={{ borderBottom: "1px dashed", borderColor: "divider", mt: 1 }} />
                        )}
                      </Stack>
                    ))}

                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ pt: 1, borderTop: "1px solid", borderColor: "divider" }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary"
                        sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        Total Volume
                      </Typography>
                      <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                        {pipeVolume.toFixed(2)} m³
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

        </Stack>
      </FormProvider>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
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
    </Box>
  );
}
