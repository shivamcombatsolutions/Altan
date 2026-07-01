import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Grid,
  MenuItem,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import { Icon } from "@iconify/react";
import { useNavigate, useParams } from "react-router";
import { useAppData } from "../../context/DataContext";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import { getStormwaterTank, saveStormwaterTank } from "../../api/stormwater";
// import { ProductConfigView } from "./product-config-view";
import { paths } from "../../routes/paths";
import { validateMaxDecimals } from "../../utils/validation";

type TankInputsFormValues = {
  constraintType: string;
  constraintValue: number;
  tankDepth: number;
  bluemetalBaseHeight: number;
  bluemetalBasePercentage: number;
  includePeripheral: string;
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
    .typeError("Must be a number");

const decimal3Validation = (fieldName: string) =>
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
    .typeError(`${fieldName} must be a number`);

const schema = yup.object({
  constraintType: yup
    .string()
    .oneOf(["Length", "Width"])
    .required("Constraint type is required."),
  tankDepth: decimal3Validation("Tank depth")
    .min(0, "Tank depth must be 0 or greater.")
    .required("Tank depth is required."),

  constraintValue: decimal3Validation("Constraint value")
    .min(0, "Constraint value must be 0 or greater.")
    .max(1000000, "Constraint value must be less than 1,000,000 m.")
    .required("Constraint value is required."),
  bluemetalBaseHeight: numberField()
    .min(0, "Base height must be 0 or greater.")
    .required("Base height is required."),
  bluemetalBasePercentage: numberField()
    .min(0, "Base percentage must be between 0 and 100.")
    .max(100, "Base percentage must be between 0 and 100.")
    .required("Base percentage is required."),
  includePeripheral: yup
    .string()
    .oneOf(["Yes", "No"])
    .required("Please choose an infiltrative area option."),
});

const guidanceCards = [
  {
    label: "Base Height",
    value: "150-300 mm",
    note: "Depends on site requirements and bedding.",
  },
  {
    label: "Base Percentage",
    value: "20-40%",
    note: "Use engineering guidance for final mix.",
  },
  {
    label: "Peripheral Zone",
    value: "Optional",
    note: "Useful where additional infiltrative area is desired.",
  },
];

function normalizeConstraintType(value: unknown): "Length" | "Width" {
  return String(value).toLowerCase() === "width" ? "Width" : "Length";
}

export function TankInputsView() {
  const navigate = useNavigate();
  const { data, updateData } = useAppData();
  const isDetentionCalculation =
    String(data.calculationType || "").toLowerCase() === "detention";
  const { projectId } = useParams();
  const [isEdit, setIsEdit] = useState(false);
  const [volumeProvided, setVolumeProvided] = useState(0);
  const [productConfigRefreshSignal, setProductConfigRefreshSignal] =
    useState(0);
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });

  const methods = useForm<TankInputsFormValues>({
    resolver: yupResolver(schema) as any,
    mode: "onChange",
    defaultValues: {
      constraintType: data.constraintType ?? "Length",
      constraintValue:
        data.constraintType === "Width"
          ? (data.tankWidth ?? 0)
          : (data.tankLength ?? 0),
      tankDepth: data.tankDepth ?? 0,
      bluemetalBaseHeight: data.bluemetalBaseHeight ?? 0,
      bluemetalBasePercentage: data.bluemetalBasePercentage ?? 0,
      includePeripheral: "No",
    },
  });

  const {
    handleSubmit,
    reset,
    watch,
    formState: { isDirty, isValid, isSubmitting },
  } = methods;

  const values = watch();
  const showSnackbar = (
    message: string,
    severity: SnackbarState["severity"] = "error",
  ) => {
    setSnackbar({ open: true, message, severity });
  };

  useEffect(() => {
    const fetchTankInputs = async () => {
      if (!projectId) return;

      try {
        const apiData = await getStormwaterTank(projectId);

        if (apiData && Object.keys(apiData).length > 0) {
          setIsEdit(true);
          const constraintType = normalizeConstraintType(
            apiData.constraint_type,
          );
          const nextValues: TankInputsFormValues = {
            constraintType,
            constraintValue:
              constraintType === "Width"
                ? Number(apiData.tank_width ?? apiData.constraint_value ?? 0)
                : Number(apiData.tank_length ?? apiData.constraint_value ?? 0),
            tankDepth: Number(apiData.tank_depth ?? 0),
            bluemetalBaseHeight: Number(apiData.bluemetal_base_height ?? 0),
            bluemetalBasePercentage: Number(apiData.bluemetal_base_factor ?? 0),
            includePeripheral: apiData.include_water_half_height_peripheral
              ? "Yes"
              : "No",
          };

          const volumeRequiredFromAPI = apiData.volume_required_m3
            ? apiData.volume_required_m3
            : 0;
          setVolumeProvided(volumeRequiredFromAPI);
          updateData(nextValues);
          reset(nextValues);
        }
      } catch (error: any) {
        console.error("Fetch tank inputs error:", error);
        setIsEdit(false);
      }
    };

    fetchTankInputs();
  }, [projectId, reset, updateData]);

  const onSubmit = handleSubmit(async (formValues) => {
    if (!projectId) {
      showSnackbar("Project ID is missing.");
      return;
    }

    const normalizedValues = {
      ...formValues,
      bluemetalBasePercentage: Math.max(
        0,
        Math.min(100, Number(formValues.bluemetalBasePercentage) || 0),
      ),
    } as TankInputsFormValues;

    const payload = {
      constraint_type: normalizedValues.constraintType.toLowerCase(),
      constraint_value: Number(normalizedValues.constraintValue),
      approx_net_volume_depth: 0,
      tank_width:
        normalizedValues.constraintType === "Width"
          ? Number(normalizedValues.constraintValue)
          : 0,
      tank_length:
        normalizedValues.constraintType === "Length"
          ? Number(normalizedValues.constraintValue)
          : 0,
      tank_depth: Number(normalizedValues.tankDepth),
      bluemetal_base_height: Number(normalizedValues.bluemetalBaseHeight),
      bluemetal_base_factor: Number(normalizedValues.bluemetalBasePercentage),
      include_water_half_height_peripheral:
        normalizedValues.includePeripheral === "Yes",
    };

    try {
      await saveStormwaterTank(projectId, payload, isEdit);
      updateData({
        ...normalizedValues,
        tankLength:
          normalizedValues.constraintType === "Length"
            ? Number(normalizedValues.constraintValue)
            : 0,
        tankWidth:
          normalizedValues.constraintType === "Width"
            ? Number(normalizedValues.constraintValue)
            : 0,
      });
      reset(normalizedValues);
      setProductConfigRefreshSignal((previous) => previous + 1);
      showSnackbar("Tank inputs updated.", "success");

      if (data.moduleType === "AtlanCube") {
        navigate(paths.engineering.design3D(projectId));
      } else if (data.moduleType === "MegaVault") {
        navigate(paths.engineering.tankDesign(projectId));
      } else {
        showSnackbar("Unknown module type selected.", "error");
      }
    } catch (error: any) {
      showSnackbar(
        `Design check failed: ${error?.details || error?.error?.message || error?.message || "Network error"}`,
        "error",
      );
    }
  });

  return (
    <Box sx={{ bgcolor: "background.default" }}>
      <FormProvider methods={methods} onSubmit={onSubmit}>
        <Stack spacing={2}>

          {/* ── Page heading + Back / Continue ── */}
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" gap={1}>
            <Box>
              <Typography variant="h5" fontWeight={700} mb={0.5} fontSize={{ xs: '1.1rem', sm: '1.5rem' }}>Tank Inputs</Typography>
              <Typography variant="body2" color="text.secondary">
                Supplementary storage and treatment inputs.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
              <LoadingButton
                type="button"
                variant="outlined"
                color="inherit"
                onClick={() => navigate(paths.engineering.additionalStorage(projectId!))}
              >
                Back
              </LoadingButton>
              <LoadingButton
                type="submit"
                variant="contained"
                color="primary"
                loading={isSubmitting}
                disabled={!isValid}
                endIcon={!isSubmitting ? <Icon icon="eva:arrow-forward-outline" width={18} /> : undefined}
              >
                Continue
              </LoadingButton>
            </Stack>
          </Stack>

          {/* ── Calculated Tank Volume summary card ── */}
          {/* <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary"
                sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 2 }}>
                Calculated Tank Volume
              </Typography>
              <Stack direction="row" alignItems="flex-end" justifyContent="space-between" flexWrap="wrap" gap={2}>
                <Box display="flex" alignItems="baseline" gap={0.75}>
                  <Typography variant="h3" fontWeight={700} color="text.primary">
                    {volumeProvided.toFixed(2)}
                  </Typography>
                  <Typography variant="body1" color="text.secondary" fontWeight={500}>m³</Typography>
                </Box>
                <Stack direction="row" spacing={4} alignItems="flex-start">
                  <Box sx={{ textAlign: "right" }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.5 }}>
                      Required
                    </Typography>
                    <Typography variant="subtitle2" color="text.primary">
                      {data.targetVolume ? `${Number(data.targetVolume).toFixed(2)} m³` : "-- m³"}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: "right" }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.5 }}>
                      Efficiency
                    </Typography>
                    <Typography variant="subtitle2" color="text.primary">
                      {data.targetVolume && Number(data.targetVolume) > 0
                        ? `${Math.round((volumeProvided / Number(data.targetVolume)) * 100)}%`
                        : "0%"}
                    </Typography>
                  </Box>
                </Stack>
              </Stack>
            </CardContent>
          </Card> */}

          {/* ── Section 1: Tank Dimensions ── */}
          <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={2}>
                <Box display="flex" alignItems="center" gap={1.5}>
                  {/* <Icon icon="mdi:ruler-square" width={20} color="#1a47b8" /> */}
                  <Typography variant="subtitle2" fontWeight={700}
                    sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    1. Tank Dimensions
                  </Typography>
                </Box>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Constraint Type
                    </Typography>
                    <RHFTextField name="constraintType" select>
                      <MenuItem value="Length">Length</MenuItem>
                      <MenuItem value="Width">Width</MenuItem>
                    </RHFTextField>
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Constraint Value (m)
                    </Typography>
                    <RHFTextField
                      name="constraintValue"
                      type="number"
                      inputProps={{ min: 0, step: 0.001 }}
                      onWheel={(e) => e.target.blur()}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Depth (m)
                    </Typography>
                    <RHFTextField
                      name="tankDepth"
                      type="number"
                      inputProps={{ min: 0, step: 0.001 }}
                      helperText="Depth directly influences the total storage capacity."
                      onWheel={(e) => e.target.blur()}
                    />
                  </Grid>
                </Grid>
              </Stack>
            </CardContent>
          </Card>

          {/* ── Section 2: Base Specifications ── */}
          {!isDetentionCalculation && <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={2}>
                <Box display="flex" alignItems="center" gap={1.5}>
                  {/* <Icon icon="mdi:layers-outline" width={20} color="#1a47b8" /> */}
                  <Typography variant="subtitle2" fontWeight={700}
                    sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    2. Base Specifications
                  </Typography>
                </Box>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Base Height (m)
                    </Typography>
                    <RHFTextField
                      name="bluemetalBaseHeight"
                      type="number"
                      inputProps={{ min: 0, step: 0.01 }}
                      onWheel={(e) => e.target.blur()}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Base Percentage (%)
                    </Typography>
                    <RHFTextField
                      name="bluemetalBasePercentage"
                      type="number"
                      inputProps={{ min: 0, max: 100, step: 1 }}
                      InputProps={{
                        endAdornment: (
                          <Box component="span" sx={{ color: "text.disabled", fontSize: "0.8rem", pl: 0.5, whiteSpace: "nowrap" }}>
                            0-100
                          </Box>
                        ),
                      }}
                      onWheel={(e) => e.target.blur()}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Infiltrative Area
                    </Typography>
                    <RHFTextField name="includePeripheral" select>
                      <MenuItem value="Yes">Yes</MenuItem>
                      <MenuItem value="No">No</MenuItem>
                    </RHFTextField>
                  </Grid>
                </Grid>
              </Stack>
            </CardContent>
          </Card>}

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
            ...(snackbar.severity === "success" && { backgroundColor: "#0B5CFF", color: "white" }),
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
