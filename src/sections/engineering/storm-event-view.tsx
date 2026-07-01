import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Grid,
  InputAdornment,
  MenuItem,
  Slider,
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
import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { useAppData } from "../../context/DataContext";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import { paths } from "../../routes/paths";
import { getStormwaterInput, saveStormwaterInput } from "../../api/stormwater";
import { validateMaxDecimals } from "../../utils/validation";

type CatchmentAreaForm = {
  id: string;
  surfaceType: string;
  area: number;
  runoffCoefficient: number;
};

type StormEventFormValues = {
  annualExceedanceProbability: string;
  rainfallIntensityAllowance: number;
  maxStormDuration: number;
  soilPermeability: number;
  dischargeAllowance: number;
  catchmentAreas: CatchmentAreaForm[];
};

type SnackbarState = {
  open: boolean;
  message: string;
  severity: "error" | "success" | "warning" | "info";
};

const STORM_DURATION_OPTIONS = [
  1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180, 270, 360, 540, 720,
  1080, 1440, 1800, 2160, 2880, 4320, 5760, 7200, 8640, 10080,
];

const AEP_OPTIONS = ["63%", "50%", "20%", "10%", "5%", "2%", "1%", "0.5%"];

const SOIL_GUIDE = [
  { label: "Clay", range: "0-10 m/day" },
  { label: "Silty Clay", range: "10-30 m/day" },
  { label: "Loam", range: "30-100 m/day" },
  { label: "Sandy Loam", range: "100-200 m/day" },
  { label: "Sand", range: "200-500 m/day" },
  { label: "Gravel/Sand", range: ">500 m/day" },
];

const decimalValidation = (fieldName: string) =>
  yup
    .number()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .test(
      "max-decimals",
      `Only 3 digits are allowed after decimal point.`,
      validateMaxDecimals,
    )
    .typeError(`${fieldName} must be a number`);

const catchmentSchema = yup.object({
  id: yup.string().required(),
  surfaceType: yup.string().required(),

  area: decimalValidation("Area")
    .min(0, "Area must be 0 or greater.")
    .required("Area is required."),

  runoffCoefficient: decimalValidation("Runoff coefficient")
    .min(0, "Runoff coefficient must be 0 or greater.")
    .max(1, "Runoff coefficient must be 1 or less.")
    .required("Runoff coefficient is required."),
});

const schema = yup.object({
  annualExceedanceProbability: yup.string().required("AEP is required."),
  rainfallIntensityAllowance: yup
    .number()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .test(
      "max-decimals",
      "Only 3 digits are allowed after decimal point.",
      validateMaxDecimals,
    )
    .min(0, "Allowance must be 0 or greater.")
    .max(100, "Allowance must be 100 or less.")
    .required()
    .typeError("Must be a number"),
  maxStormDuration: yup
    .number()
    .min(1, "Storm duration is required.")
    .required()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .typeError("Must be a number"),
  soilPermeability: yup
    .number()
    .min(0, "Soil permeability must be 0 or greater.")
    .required()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .typeError("Must be a number"),
  dischargeAllowance: yup
    .number()
    .min(0, "Discharge allowance must be 0 or greater.")
    .max(1000, "Discharge allowance must must be 1000 or less.")
    .required()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .typeError("Must be a number"),
  catchmentAreas: yup
    .array()
    .of(catchmentSchema)
    .length(3)
    .required()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .typeError("Must be a number"),
});

function getDefaultCatchments(dataAreas: any[]): CatchmentAreaForm[] {
  const fixedNames = ["Roof", "Carpark", "Landscaping"];
  const fallbackCoefficients: Record<string, number> = {
    Roof: 1,
    Carpark: 0.9,
    Landscaping: 0.3,
  };

  const resolveCoefficient = (value: unknown, surfaceType: string) => {
    const numericValue = Number(value);
    return numericValue > 0
      ? numericValue
      : (fallbackCoefficients[surfaceType] ?? 0);
  };

  return fixedNames.map((name) => {
    const existingArea = dataAreas.find((area) => area.surfaceType === name);

    return {
      id: name.toLowerCase(),
      surfaceType: name,
      area: existingArea?.area ?? 0,
      runoffCoefficient: resolveCoefficient(
        existingArea?.runoffCoefficient,
        name,
      ),
    };
  });
}


export function StormEventView() {
  const navigate = useNavigate();
  const { data, updateData } = useAppData();
  const { projectId } = useParams();
  const [isEdit, setIsEdit] = useState(false);
  const isDetentionCalculation =
    String(data.calculationType || "").toLowerCase() === "detention";
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });

  const methods = useForm<StormEventFormValues>({
    resolver: yupResolver(schema),
    mode: "onChange",
    defaultValues: {
      annualExceedanceProbability: data.annualExceedanceProbability ?? "10%",
      rainfallIntensityAllowance: data.rainfallIntensityAllowance ?? 0,
      maxStormDuration: data.maxStormDuration ?? 60,
      soilPermeability: data.soilPermeability ?? 100,
      dischargeAllowance: data.dischargeAllowance ?? 0,
      catchmentAreas: getDefaultCatchments(data.catchmentAreas),
    },
  });

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting },
  } = methods;

  const catchmentAreas = useWatch({
    control,
    name: "catchmentAreas",
    defaultValue: getDefaultCatchments(data.catchmentAreas),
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
    if (isDetentionCalculation) {
      setValue("soilPermeability", 0, {
        shouldValidate: true,
        shouldDirty: false,
      });
    }
  }, [isDetentionCalculation, setValue]);

  useEffect(() => {
    const fetchData = async () => {
      if (!projectId) return;

      try {
        const apiData = await getStormwaterInput(projectId);

        if (apiData && Object.keys(apiData).length > 0) {
          setIsEdit(true);

          const nextValues: StormEventFormValues = {
            annualExceedanceProbability: apiData.annual_exceedence_probability
              ? `${apiData.annual_exceedence_probability}%`
              : "10%",
            rainfallIntensityAllowance:
              apiData.rainfall_intensity_increase_allowance ?? 0,
            maxStormDuration: apiData.maximum_storm_duration ?? 60,
            soilPermeability: isDetentionCalculation
              ? 0
              : (apiData.soil_permeability ?? 100),
            dischargeAllowance: apiData.detention_tank_discharge_allowance ?? 0,
            catchmentAreas: [
              {
                id: "roof",
                surfaceType: "Roof",
                area: apiData.roof_area ?? 0,
                runoffCoefficient:
                  Number(apiData.roof_coefficient) > 0
                    ? Number(apiData.roof_coefficient)
                    : 1,
              },
              {
                id: "carpark",
                surfaceType: "Carpark",
                area: apiData.carpark_area ?? 0,
                runoffCoefficient:
                  Number(apiData.carpark_coefficient) > 0
                    ? Number(apiData.carpark_coefficient)
                    : 0.95,
              },
              {
                id: "landscaping",
                surfaceType: "Landscaping",
                area: apiData.landscaping_area ?? 0,
                runoffCoefficient:
                  Number(apiData.landscaping_coefficient) > 0
                    ? Number(apiData.landscaping_coefficient)
                    : 0.3,
              },
            ],
          };

          reset(nextValues);
          updateData({
            annualExceedanceProbability: nextValues.annualExceedanceProbability,
            rainfallIntensityAllowance: nextValues.rainfallIntensityAllowance,
            maxStormDuration: nextValues.maxStormDuration,
            soilPermeability: nextValues.soilPermeability,
            dischargeAllowance: nextValues.dischargeAllowance,
            catchmentAreas: nextValues.catchmentAreas.map((area) => ({
              ...area,
              equivalentArea: area.area * area.runoffCoefficient,
            })),
            totalCatchmentArea: nextValues.catchmentAreas.reduce(
              (sum, area) => sum + area.area,
              0,
            ),
            totalEquivalentArea: nextValues.catchmentAreas.reduce(
              (sum, area) => sum + area.area * area.runoffCoefficient,
              0,
            ),
            weightedRunoffCoefficient:
              nextValues.catchmentAreas.reduce(
                (sum, area) => sum + area.area,
                0,
              ) > 0
                ? nextValues.catchmentAreas.reduce(
                  (sum, area) => sum + area.area * area.runoffCoefficient,
                  0,
                ) /
                nextValues.catchmentAreas.reduce(
                  (sum, area) => sum + area.area,
                  0,
                )
                : 0,
          });
        } else {
          setIsEdit(false);
        }
      } catch (error: any) {
        if (error?.status === 404) {
          setIsEdit(false);
          return;
        }

        console.error("Fetch stormwater data error:", error);
        setIsEdit(false);
      }
    };

    fetchData();
  }, [isDetentionCalculation, projectId, reset, updateData]);

  const fixedCatchmentAreas = useMemo(
    () =>
      (catchmentAreas || []).map((area) => ({
        ...area,
        area: Number(area?.area) || 0,
        runoffCoefficient: Number(area?.runoffCoefficient) || 0,
        equivalentArea:
          (Number(area?.area) || 0) * (Number(area?.runoffCoefficient) || 0),
      })),
    [catchmentAreas],
  );

  const totalArea = fixedCatchmentAreas.reduce(
    (sum, area) => sum + area.area,
    0,
  );
  const totalEquivalentArea = fixedCatchmentAreas.reduce(
    (sum, area) => sum + area.equivalentArea,
    0,
  );
  const weightedRunoffCoefficient =
    totalArea > 0 ? totalEquivalentArea / totalArea : 0;

  const calculateARI = (aep: string) => {
    const probability = parseFloat(aep) / 100;
    const ari = 1 / probability;
    return ari.toFixed(1);
  };

  const onSubmit = handleSubmit(async (formValues) => {
    if (!projectId) {
      showSnackbar(
        "Project ID not available. Navigate back to project setup and continue.",
      );
      return;
    }

    const roof = formValues.catchmentAreas.find(
      (area) => area.surfaceType === "Roof",
    );
    const carpark = formValues.catchmentAreas.find(
      (area) => area.surfaceType === "Carpark",
    );
    const landscaping = formValues.catchmentAreas.find(
      (area) => area.surfaceType === "Landscaping",
    );

    const payload = {
      annual_exceedence_probability:
        Number(formValues.annualExceedanceProbability.replace("%", "")) || 1,
      rainfall_intensity_increase_allowance:
        formValues.rainfallIntensityAllowance,
      maximum_storm_duration: formValues.maxStormDuration,
      roof_area: roof?.area || 0,
      roof_coefficient: roof?.runoffCoefficient || 0,
      carpark_area: carpark?.area || 0,
      carpark_coefficient: Number(carpark?.runoffCoefficient || 0).toFixed(2),
      landscaping_area: landscaping?.area || 0,
      landscaping_coefficient: Number(
        landscaping?.runoffCoefficient || 0,
      ).toFixed(2),
      soil_permeability: isDetentionCalculation
        ? 0
        : formValues.soilPermeability,
      detention_tank_discharge_allowance: formValues.dischargeAllowance,
    };

    try {
      await saveStormwaterInput(projectId, payload, isEdit);

      updateData({
        annualExceedanceProbability: formValues.annualExceedanceProbability,
        rainfallIntensityAllowance: formValues.rainfallIntensityAllowance,
        maxStormDuration: formValues.maxStormDuration,
        soilPermeability: isDetentionCalculation
          ? 0
          : formValues.soilPermeability,
        dischargeAllowance: formValues.dischargeAllowance,
        catchmentAreas: fixedCatchmentAreas,
        totalCatchmentArea: totalArea,
        totalEquivalentArea,
        weightedRunoffCoefficient,
      });

      navigate(paths.engineering.additionalStorage(projectId));
    } catch (error: any) {
      const message =
        error?.details ||
        error?.error?.message ||
        error?.message ||
        "Network error";
      showSnackbar(`Stormwater input failed: ${message}`);
    }
  });

  return (
    <Box sx={{ bgcolor: "background.default" }}>
      <FormProvider methods={methods} onSubmit={onSubmit}>
        <Stack spacing={2}>

          {/* ── Page heading + Back / Continue buttons ── */}
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" gap={1}>
            <Box>
              <Typography variant="h5" fontWeight={700} mb={0.5} fontSize={{ xs: '1.1rem', sm: '1.5rem' }}>Design &amp; Catchment</Typography>
              <Typography variant="body2" color="text.secondary">
                Define design parameters and configure catchment areas.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
              <LoadingButton
                type="button"
                variant="outlined"
                color="inherit"
                startIcon={<ArrowLeft size={18} />}
                onClick={() => {
                  updateData({
                    projectName: "",
                    projectLocation: "",
                    siteAddress: "",
                    rainfallLocation: "",
                    calculationType: "",
                    knowsVolume: "no",
                    targetVolume: "",
                    projectId,
                  });
                  navigate(paths.dashboard.management.projects.list);
                }}
              >
                Back
              </LoadingButton>
              <LoadingButton
                type="submit"
                variant="contained"
                color="primary"
                loading={isSubmitting}
                endIcon={!isSubmitting ? <Icon icon="eva:arrow-forward-outline" width={18} /> : undefined}
              >
                Continue
              </LoadingButton>
            </Stack>
          </Stack>

          {/* ── Card 1: Design Parameters ── */}
          <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={2}>
                {/* Section title */}
                <Typography variant="subtitle2" fontWeight={700}
                  sx={{ textTransform: "uppercase", letterSpacing: "0.06em", color: "text.primary" }}>
                  1. Design Parameters
                </Typography>

                {/* Row 1: AEP | Storm Duration */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      AEP *
                    </Typography>
                    <RHFTextField name="annualExceedanceProbability" select>
                      {AEP_OPTIONS.map((aep) => (
                        <MenuItem key={aep} value={aep}>
                          {aep} AEP ({calculateARI(aep)} year ARI)
                        </MenuItem>
                      ))}
                    </RHFTextField>
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                      Storm Duration *
                    </Typography>
                    <RHFTextField name="maxStormDuration" select>
                      {STORM_DURATION_OPTIONS.map((minutes) => (
                        <MenuItem key={minutes} value={minutes}>
                          {minutes} min
                        </MenuItem>
                      ))}
                    </RHFTextField>
                  </Grid>
                </Grid>

                {/* Row 2: Climate Change Allowance (slider + inline input) */}
                <Box>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary"
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      Climate Change Allowance
                    </Typography>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <Controller
                        name="rainfallIntensityAllowance"
                        control={control}
                        render={({ field }) => (
                          <Box
                            component="input"
                            type="number"
                            value={field.value}
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            min={0}
                            max={100}
                            sx={{
                              width: 56, textAlign: "center", border: "1px solid", borderColor: "divider",
                              borderRadius: 1, px: 1, py: 0.5, fontSize: "0.875rem", fontWeight: 700,
                              outline: "none", "&:focus": { borderColor: "primary.main" },
                            }}
                          />
                        )}
                      />
                      <Typography variant="body2" color="text.secondary">%</Typography>
                    </Stack>
                  </Stack>
                  <Controller
                    name="rainfallIntensityAllowance"
                    control={control}
                    render={({ field }) => (
                      <Slider
                        value={field.value}
                        onChange={(_, value) => field.onChange(value)}
                        min={0} max={100} step={1}
                        valueLabelDisplay="auto"
                        sx={{ color: "primary.main", "& .MuiSlider-rail": { bgcolor: "#D9E8FB" } }}
                      />
                    )}
                  />
                </Box>

                {/* Row 3: Soil Permeability | Discharge Allowance */}
                <Grid container spacing={2}>
                  {!isDetentionCalculation && (
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary"
                        sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                        Soil Permeability
                      </Typography>
                      <RHFTextField
                        name="soilPermeability"
                        type="number"
                        inputProps={{ min: 0, step: 0.1 }}
                        onWheel={(e: any) => e.target.blur()}
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <Typography variant="caption" color="text.secondary" fontWeight={600}>mm/hr</Typography>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>
                  )}
                  {!isDetentionCalculation && (
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary"
                        sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                        Discharge Allowance
                      </Typography>
                      <RHFTextField
                        name="dischargeAllowance"
                        type="number"
                        inputProps={{ min: 0, step: 0.1 }}
                        onWheel={(e) => e.target.blur()}
                        InputProps={{
                          endAdornment: (
                            <Box component="span" sx={{ color: "text.secondary", fontSize: "0.8rem", whiteSpace: "nowrap", pl: 0.5 }}>
                              L/s/ha
                            </Box>
                          ),
                        }}
                      />
                    </Grid>
                  )}
                </Grid>
              </Stack>
            </CardContent>
          </Card>

          {/* ── Card 2: Catchment Configuration ── */}
          <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={2}>
                <Typography variant="subtitle2" fontWeight={700}
                  sx={{ textTransform: "uppercase", letterSpacing: "0.06em", color: "text.primary" }}>
                  2. Catchment Configuration
                </Typography>

                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ bgcolor: "background.default" }}>
                        <TableCell sx={{ fontWeight: 700, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", py: 1.25 }}>
                          Surface Type
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", py: 1.25 }}>
                          Area (m²)
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", py: 1.25 }}>
                          Runoff Coefficient (C)
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", py: 1.25 }}>
                          Equivalent Area (m²)
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {fixedCatchmentAreas.map((area, index) => (
                        <TableRow key={area.id} hover>
                          <TableCell sx={{ py: 1.5 }}>
                            <Typography variant="body2" fontWeight={600}>
                              {area.surfaceType}
                            </Typography>
                          </TableCell>
                          <TableCell align="right" sx={{ minWidth: 140, py: 1.5 }}>
                            <RHFTextField
                              name={`catchmentAreas.${index}.area`}
                              type="number"
                              inputProps={{ min: 0, step: 0.001, inputMode: "decimal", style: { textAlign: "right" } }}
                              onWheel={(e) => e.target.blur()}
                            />
                          </TableCell>
                          <TableCell align="right" sx={{ minWidth: 140, py: 1.5 }}>
                            <RHFTextField
                              name={`catchmentAreas.${index}.runoffCoefficient`}
                              type="number"
                              inputProps={{ min: 0, max: 1, step: 0.001, inputMode: "decimal", style: { textAlign: "right" } }}
                              onWheel={(e) => e.target.blur()}
                            />
                          </TableCell>
                          <TableCell align="right" sx={{ py: 1.5 }}>
                            <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                              {area.equivalentArea.toLocaleString("en-AU", { maximumFractionDigits: 0 })}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}

                      {/* Totals row */}
                      <TableRow sx={{ bgcolor: "background.default", borderTop: "2px solid", borderColor: "divider" }}>
                        <TableCell sx={{ py: 1.5 }}>
                          <Typography variant="subtitle2" fontWeight={700}>Totals</Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ py: 1.5 }}>
                          <Typography variant="subtitle2" fontWeight={700}>
                            {totalArea.toLocaleString("en-AU", { maximumFractionDigits: 0 })}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ py: 1.5 }}>
                          <Typography variant="subtitle2" fontWeight={700} color="text.secondary">
                            {weightedRunoffCoefficient.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ py: 1.5 }}>
                          <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                            {totalEquivalentArea.toLocaleString("en-AU", { maximumFractionDigits: 0 })}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Stack>
            </CardContent>
          </Card>

        </Stack>
      </FormProvider>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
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
