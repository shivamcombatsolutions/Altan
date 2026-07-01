import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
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
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import { Icon } from "@iconify/react";
import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router";
import { useAppData } from "../../context/DataContext";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import {
  createEcocubeInput,
  getEcocubeInput,
  updateEcocubeInput,
} from "../../api/ecocube";
import { getStormwaterTank } from "../../api/stormwater";
import { paths } from "../../routes/paths";

type ProductConfigFormValues = {
  availableDepthToInvertAz: number;
  maxLayersPossible: number;
  layersInThisSystem: number;
  targetStorageVolume: number;
  constrainingFactor: "Length" | "Width";
  constrainingDimension: number;
  includeLiner: boolean;
  moduleType: string;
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

const schema = yup.object({
  availableDepthToInvertAz: numberField()
    .min(0, "Depth must be 0 or greater.")
    .required(),
  maxLayersPossible: numberField().min(0).required(),
  layersInThisSystem: numberField()
    .min(0, "Layers must be 0 or greater.")
    .required(),
  targetStorageVolume: numberField()
    .min(0, "Target storage must be 0 or greater.")
    .required(),
  constrainingFactor: yup
    .mixed<"Length" | "Width">()
    .oneOf(["Length", "Width"])
    .required(),
  constrainingDimension: numberField().when("moduleType", {
    is: (moduleType: unknown) => moduleType !== "MegaVault",
    then: (dimensionSchema) =>
      dimensionSchema
        .moreThan(0, "Constraining dimension must be greater than 0.")
        .required("Constraining dimension is required."),
    otherwise: (dimensionSchema) => dimensionSchema.notRequired(),
  }),
  includeLiner: yup.boolean().required(),
  moduleType: yup.string().required(),
});

const moduleSpecs = {
  AtlanCube: { length: 1.15, width: 1.15, depth: 0.78, voidRatio: 95 },
  MegaVault: { length: 3.0, width: 1.5, depth: 1.5, voidRatio: 92 },
};

function normalizeConstrainingFactor(value: unknown): "Length" | "Width" {
  return String(value).toLowerCase() === "width" ? "Width" : "Length";
}

function safeNumber(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

type ProductConfigViewProps = {
  embedded?: boolean;
  refreshSignal?: number;
  hideBackButton?: boolean;
  backPathOverride?: string;
  isDisable?: boolean;
};

export function ProductConfigView({
  embedded = false,
  refreshSignal = 0,
  hideBackButton = false,
  backPathOverride,
  isDisable = false,
}: ProductConfigViewProps) {
  const { data, updateData } = useAppData();
  const navigate = useNavigate();
  const location = useLocation();
  const { projectId } = useParams();
  const [existingData, setExistingData] = useState<any>(null);
  const [volumeProvided, setVolumeProvided] = useState<number>(0);
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });

  const knownVolume =
    data.knowsVolume === "yes"
      ? "true"
      : data.knowsVolume === "no"
        ? "false"
        : localStorage.getItem("valueknownn");
  const backPath =
    backPathOverride ??
    (knownVolume === "true" || !projectId
      ? paths.projectCreation.projectSetup
      : paths.engineering.tankInputs(projectId));
  const isInfiltrationCalculation =
    String(data.calculationType || "").toLowerCase() === "infiltration";
  const targetValue =
    knownVolume === "true"
      ? safeNumber(
          data.targetVolume ?? localStorage.getItem("targetVolume") ?? 0,
        )
      : safeNumber(
          data.volumeRequired ?? localStorage.getItem("volumeRequired") ?? 0,
        );
  const tankDepthInMeters = safeNumber(data.tankDepth);

  const methods = useForm<ProductConfigFormValues>({
    resolver: yupResolver(schema),
    mode: "onChange",
    defaultValues: {
      availableDepthToInvertAz: safeNumber(
        data.availableDepthToInvertAz ?? tankDepthInMeters,
      ),
      maxLayersPossible: data.maxLayersPossible ?? 0,
      layersInThisSystem: data.layersInThisSystem ?? 0,
      targetStorageVolume: data.targetStorageVolume ?? targetValue,
      constrainingFactor: (data.constrainingFactor ?? "Length") as
        | "Length"
        | "Width",
      constrainingDimension: data.constrainingDimension ?? 0,
      includeLiner: data.calculationType === "detention",
      moduleType: data.moduleType ?? "AtlanCube",
    },
  });

  const {
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { isSubmitting, isValid },
  } = methods;

  const values = watch();
  const isMegaVault = values.moduleType === "MegaVault";
  const currentModule =
    moduleSpecs[values.moduleType as keyof typeof moduleSpecs] ||
    moduleSpecs.AtlanCube;

  console.log("data", data);

  useEffect(() => {
    if (isInfiltrationCalculation && values.moduleType === "MegaVault") {
      setValue("moduleType", "AtlanCube", {
        shouldValidate: true,
        shouldDirty: true,
      });
      updateData({ moduleType: "AtlanCube" });
    }
  }, [isInfiltrationCalculation, setValue, updateData, values.moduleType]);

  const length = safeNumber(data.tankLength ?? currentModule.length);
  const width = safeNumber(data.tankWidth ?? currentModule.width);
  const depth = safeNumber(data.tankDepth ?? currentModule.depth);
  const grossVolume = useMemo(
    () => length * width * depth,
    [depth, length, width],
  );
  const netVolume = useMemo(
    () => grossVolume * (currentModule.voidRatio / 100),
    [currentModule.voidRatio, grossVolume],
  );

  const showSnackbar = (
    message: string,
    severity: SnackbarState["severity"] = "error",
  ) => {
    setSnackbar({ open: true, message, severity });
  };

  const calculateMaxLayers = (availableDepth: number) => {
    if (availableDepth < 1.4) return 0;
    if (availableDepth <= 2.199) return 1;
    if (availableDepth <= 2.999) return 2;
    return 3;
  };

  useEffect(() => {
    const layers = calculateMaxLayers(
      safeNumber(values.availableDepthToInvertAz),
    );
    if (values.maxLayersPossible !== layers) {
      setValue("maxLayersPossible", layers, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("layersInThisSystem", layers, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }

    if (values.layersInThisSystem > layers) {
      setValue("layersInThisSystem", layers, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }, [
    setValue,
    values.availableDepthToInvertAz,
    values.layersInThisSystem,
    values.maxLayersPossible,
  ]);

  useEffect(() => {
    if (knownVolume === "true") {
      setValue("targetStorageVolume", targetValue, {
        shouldValidate: true,
        shouldDirty: false,
      });
    }
  }, [knownVolume, setValue, targetValue]);

  useEffect(() => {
    if (
      safeNumber(values.availableDepthToInvertAz) > 0 ||
      tankDepthInMeters <= 0
    ) {
      return;
    }

    setValue("availableDepthToInvertAz", tankDepthInMeters, {
      shouldValidate: true,
      shouldDirty: false,
    });
  }, [setValue, tankDepthInMeters, values.availableDepthToInvertAz]);

  useEffect(() => {
    const fetchConfigData = async () => {
      if (!projectId) return;

      let ecocubeData: any = null;
      let constraint: any = null;

      // ✅ First try ecocube
      try {
        ecocubeData = await getEcocubeInput(projectId);
      } catch (err) {
        console.log("Ecocube failed, fallback to tank", err);
      }

      // ✅ Only call tank if ecocube failed OR missing important data
      if (!ecocubeData) {
        try {
          constraint = await getStormwaterTank(projectId);
        } catch (err) {
          console.log("Tank API also failed", err);
        }
      } else {
        // optional: still try tank but don't break flow if it fails
        try {
          constraint = await getStormwaterTank(projectId);
        } catch {
          constraint = {};
        }
      }

      // ✅ If both failed → exit
      if (!ecocubeData && !constraint) return;

      const constrainingFactor = normalizeConstrainingFactor(
        ecocubeData?.constraining_factor ??
          constraint?.constraint_type ??
          "Length",
      );

      const nextValues: ProductConfigFormValues = {
        availableDepthToInvertAz: safeNumber(
          ecocubeData?.available_depth_to_invert ?? tankDepthInMeters,
        ),
        maxLayersPossible: ecocubeData?.max_layers_possible ?? 0,
        layersInThisSystem: ecocubeData?.layers_in_system ?? 0,
        targetStorageVolume: ecocubeData?.target_storage_volume ?? targetValue,

        constrainingFactor,

        constrainingDimension:
          ecocubeData?.constraining_dimension ??
          (constrainingFactor === "Length"
            ? Number(constraint?.tank_length ?? 0)
            : Number(constraint?.tank_width ?? 0)),

        includeLiner: ecocubeData?.include_liner === "yes",
        moduleType: data.moduleType ?? "AtlanCube",
      };

      console.log("ecocube data", ecocubeData);
      setExistingData({
        available_depth_to_invert: ecocubeData?.available_depth_to_invert,
        max_layers_possible: ecocubeData?.max_layers_possible,
        layers_in_system: ecocubeData?.layers_in_system,
        target_storage_volume: ecocubeData?.target_storage_volume,
        constraining_factor: ecocubeData?.constraining_factor,
        constraining_dimension: ecocubeData?.constraining_dimension,
        number_of_outlets: ecocubeData?.number_of_outlets,
        number_of_inlets: ecocubeData?.number_of_inlets,
        number_of_manholes: ecocubeData?.number_of_manholes,
        project_created: ecocubeData?.project_created,
      });

      const ApiVolumeProvided = ecocubeData.volumn_provided
        ? ecocubeData.volumn_provided
        : targetValue;
      setVolumeProvided(ApiVolumeProvided);

      console.log("nextValues", nextValues);

      reset(nextValues);
      updateData(nextValues);
    };

    fetchConfigData();
  }, [
    data.moduleType,
    knownVolume,
    projectId,
    refreshSignal,
    reset,
    targetValue,
    updateData,
  ]);

  useEffect(() => {
    const state = location.state as any;
    if (state?.fromStormwaterCalculator || state?.fromSizingCalculator) {
      if (state?.constrainingFactor) {
        setValue(
          "constrainingFactor",
          normalizeConstrainingFactor(state.constrainingFactor),
          {
            shouldValidate: true,
          },
        );
      }
      if (state?.constrainingDimension) {
        setValue(
          "constrainingDimension",
          Number(state.constrainingDimension ?? 0),
          { shouldValidate: true },
        );
      }
    }
  }, [location.state, setValue]);

  const onSubmit = handleSubmit(async (formValues) => {
    if (!projectId) {
      showSnackbar("Project ID is missing.");
      return;
    }

    const payload = {
      available_depth_to_invert:
        Number(formValues.availableDepthToInvertAz) || 0,
      max_layers_possible: Number(formValues.maxLayersPossible) || 0,
      layers_in_system: Number(formValues.layersInThisSystem) || 0,
      include_liner: formValues.includeLiner ? "yes" : "no",
      target_storage_volume: Number(formValues.targetStorageVolume) || 0,
      constraining_factor: formValues.constrainingFactor.toLowerCase(),
      constraining_dimension: Number(formValues.constrainingDimension) || 0,
      number_of_outlets: data.numberOfOutlets || 0,
      number_of_inlets: data.numberOfInlets || 0,
      number_of_manholes: data.numberOfManholes || 0,
    };

    try {
      if (isMegaVault) {
        updateData(formValues);
        navigate(paths.engineering.tankDesign(projectId));
        return;
      }

      if (existingData?.project_created === false) {
        await createEcocubeInput(projectId, payload);
      } else {
        const hasChanges = Object.keys(payload).some(
          (key) => payload[key as keyof typeof payload] !== existingData?.[key],
        );
        if (hasChanges) {
          await updateEcocubeInput(projectId, payload);
        }
      }

      updateData(formValues);
      navigate(paths.engineering.design3D(projectId));
    } catch (error: any) {
      if (error?.error === "Ecocube input already exists for this project") {
        navigate(paths.engineering.design3D(projectId));
        return;
      }

      showSnackbar(
        error?.details ||
          error?.error?.message ||
          error?.message ||
          "Failed to save product configuration.",
      );
    }
  });

  const volumeRequired = values.targetStorageVolume;

  return (
    <Box
      sx={{
        backgroundColor: embedded ? "transparent" : "background.default",
        pb: embedded ? 0 : 2,
      }}
    >
      <FormProvider methods={methods} onSubmit={onSubmit}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, xl: 12 }}>
            <Stack spacing={2}>
              <Card
                sx={{
                  color: "common.white",
                  borderRadius: 3,
                  background:
                    "linear-gradient(135deg, #003A8F 0%, #4DA6FF 100%)",
                }}
              >
                <CardContent sx={{ p: { xs: 1, md: 2 } }}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="h6" sx={{ opacity: 0.92, mb: 0.5 }}>
                        Volume Provided
                      </Typography>
                      <Typography variant="h4" fontWeight={700}>
                        {volumeProvided.toFixed(2)} m3
                      </Typography>
                      <Typography variant="body1" sx={{ opacity: 0.9 }}>
                        Tank envelope volume
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="h6" sx={{ opacity: 0.92, mb: 0.5 }}>
                        Volume Required
                      </Typography>
                      <Typography variant="h4" fontWeight={700}>
                        {volumeRequired.toFixed(2)} m3
                      </Typography>
                      <Typography variant="body1" sx={{ opacity: 0.9 }}>
                        Usable storage capacity
                      </Typography>
                    </Grid>
                    {/* <Grid size={{ xs: 12, md: 3 }}>
                      <Typography variant="h6" sx={{ opacity: 0.92, mb: 1 }}>Target Volume</Typography>
                      <Typography variant="h3" fontWeight={700}>{targetValue.toFixed(2)} m3</Typography>
                      <Typography variant="body1" sx={{ opacity: 0.9 }}>
                        {knownVolume === 'true' ? 'From project setup' : 'Calculated from engineering'}
                      </Typography>
                    </Grid> */}
                    {/* <Grid size={{ xs: 12, md: 4 }}>
                      <Typography variant="h6" sx={{ opacity: 0.92, mb: 1 }}>Void Ratio</Typography>
                      <Typography variant="h3" fontWeight={700}>{currentModule.voidRatio}%</Typography>
                      <Typography variant="body1" sx={{ opacity: 0.9 }}>{values.moduleType}</Typography>
                    </Grid> */}
                  </Grid>
                </CardContent>
              </Card>

              <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: { xs: 1, md: 2 } }}>
                  <Stack spacing={2}>
                    <Typography
                      variant="h4"
                      color="primary.main"
                      fontWeight={700}
                    >
                      Module Selection
                    </Typography>
                    <Grid container spacing={2}>
                      {Object.entries(moduleSpecs).map(([key, spec]) => (
                        <Grid key={key} size={{ xs: 12, md: 6 }}>
                          <Box
                            onClick={() => {
                              if (
                                isInfiltrationCalculation &&
                                key === "MegaVault"
                              ) {
                                return;
                              }

                              setValue("moduleType", key, {
                                shouldValidate: true,
                              });
                              updateData({ moduleType: key });
                            }}
                            sx={{
                              p: 2.5,
                              borderRadius: 2,
                              border: "2px solid",
                              borderColor:
                                values.moduleType === key
                                  ? "primary.main"
                                  : "divider",
                              bgcolor:
                                values.moduleType === key
                                  ? "primary.lighter"
                                  : "background.paper",
                              cursor:
                                isInfiltrationCalculation && key === "MegaVault"
                                  ? "not-allowed"
                                  : "pointer",
                              opacity:
                                isInfiltrationCalculation && key === "MegaVault"
                                  ? 0.55
                                  : 1,
                              // display: 'flex',
                              // // justifyContent: 'space-between',
                              // alignItems: 'center',
                              // gap: '10px'
                            }}
                          >
                            <Typography variant="h6" fontWeight={700}>
                              {key}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Length / Width / Void ratio : {spec.length}m /{" "}
                              {spec.width}m / {spec.voidRatio}%
                            </Typography>
                            {isInfiltrationCalculation &&
                              key === "MegaVault" && (
                                <Typography
                                  variant="caption"
                                  color="error.main"
                                  sx={{ display: "block", mt: 1 }}
                                >
                                  MegaVault is not available for infiltration
                                  projects.
                                </Typography>
                              )}
                            {/* {knownVolume === 'true' && (
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                                Module type is locked when target volume is already known.
                              </Typography>
                            )} */}
                            {/* <Typography variant="body2" color="text.secondary">Width: {spec.width}m</Typography>
                              <Typography variant="body2" color="text.secondary">Void ratio: {spec.voidRatio}%</Typography> */}
                          </Box>
                        </Grid>
                      ))}
                    </Grid>
                  </Stack>
                </CardContent>
              </Card>

              {isMegaVault ? (
                <Card sx={{ borderRadius: 3 }}>
                  <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                    <Stack spacing={2}>
                      <Typography
                        variant="h4"
                        color="primary.main"
                        fontWeight={700}
                      >
                        MegaVault Configuration
                      </Typography>

                      <Typography variant="body1" color="text.secondary">
                        MegaVault does not need the AtlanCube constraint form
                        here. Continue to the next step and complete the
                        dedicated tank design workflow there.
                      </Typography>

                      <Box
                        sx={{
                          p: 2.5,
                          borderRadius: 2,
                          border: "1px solid",
                          borderColor: "primary.light",
                          bgcolor: "primary.lighter",
                        }}
                      >
                        <Stack spacing={1}>
                          <Typography
                            variant="subtitle1"
                            fontWeight={700}
                            color="primary.main"
                          >
                            What happens next
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            We will carry your selected module type forward and
                            open the Tank Design step for MegaVault-specific
                            layout and design inputs.
                          </Typography>
                        </Stack>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              ) : (
                <Card sx={{ borderRadius: 3 }}>
                  <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                    <Stack spacing={2}>
                      <Typography
                        variant="h4"
                        color="primary.main"
                        fontWeight={700}
                      >
                        Dimensional Parameters
                      </Typography>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <RHFTextField
                            disabled={knownVolume === "false"}
                            name="availableDepthToInvertAz"
                            label="Available Depth to Invert (m)"
                            placeholder="Enter available depth"
                            type="number"
                            inputProps={{ min: 0, step: 0.1 }}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  m
                                </InputAdornment>
                              ),
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <RHFTextField
                            disabled
                            name="targetStorageVolume"
                            label="Target Storage Volume (m3)"
                            placeholder="Calculated target volume"
                            type="number"
                            inputProps={{ min: 0 }}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  m3
                                </InputAdornment>
                              ),
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <RHFTextField
                            disabled
                            name="maxLayersPossible"
                            label="Max Layers Possible"
                            placeholder="Calculated max layers"
                            type="number"
                            InputProps={{ readOnly: true }}
                            onWheel={(e) => e.target.blur()}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <RHFTextField
                            disabled={knownVolume === "false"}
                            name="constrainingFactor"
                            label="Constraining Factor"
                            placeholder="Select constraining factor"
                            select
                          >
                            <MenuItem value="Length">Length</MenuItem>
                            <MenuItem value="Width">Width</MenuItem>
                          </RHFTextField>
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <RHFTextField
                            name="layersInThisSystem"
                            label="Layers in this System"
                            placeholder="Enter layer count"
                            type="number"
                            inputProps={{ min: 0 }}
                            onWheel={(e) => e.target.blur()}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <RHFTextField
                            disabled={knownVolume === "false"}
                            name="constrainingDimension"
                            label="Constraining Dimension (m)"
                            placeholder="Enter constraining dimension"
                            type="number"
                            inputProps={{ min: 0, step: 0.1 }}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  m
                                </InputAdornment>
                              ),
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                        </Grid>
                      </Grid>

                      {(values.constrainingDimension <= 0 ||
                        values.layersInThisSystem <= 0 ||
                        values.maxLayersPossible <= 0) && (
                        <Alert severity="warning">
                          Check constraining dimension and layer counts before
                          continuing with AtlanCube selection.
                        </Alert>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              )}

              <Card sx={{ borderRadius: 3 }}>
                <CardContent>
                  <Stack
                    direction={{ xs: "column-reverse", sm: "row" }}
                    justifyContent={
                      hideBackButton ? "flex-end" : "space-between"
                    }
                    spacing={2}
                  >
                    {!hideBackButton && (
                      <LoadingButton
                        type="button"
                        variant="outlined"
                        color="primary"
                        startIcon={<ArrowLeft size={18} />}
                        onClick={() => navigate(backPath)}
                      >
                        Back
                      </LoadingButton>
                    )}

                    <LoadingButton
                      type="submit"
                      variant="contained"
                      color="primary"
                      loading={isSubmitting}
                      disabled={
                        isSubmitting ||
                        (!isMegaVault && (!isValid || isDisable))
                      }
                      endIcon={
                        !isSubmitting ? (
                          <Icon icon="eva:arrow-forward-outline" width={18} />
                        ) : undefined
                      }
                    >
                      {values.moduleType === "MegaVault"
                        ? "Tank Design"
                        : "3D Design"}
                    </LoadingButton>
                  </Stack>
                </CardContent>
              </Card>
            </Stack>
          </Grid>

          {/* <Grid size={{ xs: 12, xl: 3.2 }}>
            <Stack spacing={2}>
              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2 }}>Configuration Summary</Typography>
                  <Stack spacing={1.5}>
                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                      <Typography variant="caption" color="text.secondary">Module Type</Typography>
                      <Typography variant="subtitle1">{values.moduleType}</Typography>
                    </Box>
                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                      <Typography variant="caption" color="text.secondary">Dimensions (L x W x D)</Typography>
                      <Typography variant="subtitle1">{length.toFixed(2)}m x {width.toFixed(2)}m x {depth.toFixed(2)}m</Typography>
                    </Box>
                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                      <Typography variant="caption" color="text.secondary">Target Volume</Typography>
                      <Typography variant="subtitle1">{targetValue.toFixed(2)} m3</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {knownVolume === 'true' ? 'From project setup' : 'Calculated from upstream inputs'}
                      </Typography>
                    </Box>
                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                      <Typography variant="caption" color="text.secondary">Net Storage</Typography>
                      <Typography variant="subtitle1">{netVolume.toFixed(2)} m3</Typography>
                      <Typography variant="body2" color="text.secondary">Usable storage capacity</Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2 }}>Installation Requirements</Typography>
                  <Stack spacing={1.5}>
                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                      <Typography variant="subtitle2">Minimum Cover</Typography>
                      <Typography variant="body2" color="text.secondary">300mm (pedestrian)</Typography>
                      <Typography variant="body2" color="text.secondary">600mm (vehicular)</Typography>
                    </Box>
                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                      <Typography variant="subtitle2">Bedding Layer</Typography>
                      <Typography variant="body2" color="text.secondary">150mm clean aggregate</Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    {isMegaVault ? 'MegaVault Notes' : 'Technical Specifications'}
                  </Typography>
                  {isMegaVault ? (
                    <Stack spacing={1.2}>
                      <Typography variant="body2" color="text.secondary">
                        MegaVault skips the Ecocube product-constraint form on this screen.
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Module selection is still saved, and the detailed design continues in the Tank Design step.
                      </Typography>
                    </Stack>
                  ) : (
                    <Stack spacing={1}>
                      <Stack direction="row" justifyContent="space-between"><Typography variant="body2" color="text.secondary">Material</Typography><Typography variant="body2">HDPE</Typography></Stack>
                      <Stack direction="row" justifyContent="space-between"><Typography variant="body2" color="text.secondary">Load Rating</Typography><Typography variant="body2">HS20</Typography></Stack>
                      <Stack direction="row" justifyContent="space-between"><Typography variant="body2" color="text.secondary">Void Ratio</Typography><Typography variant="body2">{currentModule.voidRatio}%</Typography></Stack>
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Stack>
          </Grid> */}
        </Grid>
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
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
