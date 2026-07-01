import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
  Alert,
  AppBar,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Popover,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import { Icon } from "@iconify/react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router";
import { useAppData } from "../../context/DataContext";
import LocationPickerDialog, {
  SelectedLocation,
} from "../../components/location-picker-dialog/location-picker-dialog";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import { getIfdRegions } from "../../api/ifd";
import {
  createProject as createProjectRequest,
  getProject,
  updateProject as updateProjectRequest,
} from "../../api/projects";
import { getCustomers, CustomerListItem } from "../../api/customers";
import { getEngineers, EngineerItem } from "../../api/internalUsers";
import { getCalculatorMasterGrouped, GroupedCalculatorItem } from "../../api/calculatorMaster";
import { useAuthContext } from "../../auth/hooks/useAuthContext";
import { useRouter } from "../../routes/hooks";
import { getApiErrorMessage } from "../../utils/api-error";
import { paths } from "../../routes/paths";
import { validateMaxDecimals } from "../../utils/validation";
import atlanLogo from "../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png";
import DashboardSidebar from "../../layouts/dashboard/components/DashboardSidebar";

type SnackbarState = {
  open: boolean;
  message: string;
  severity: "error" | "success" | "warning" | "info";
};

const CALC_TYPE_LABELS: Record<string, string> = {
  Detention: "Detention / Retention Tank",
  Infiltration: "Infiltration Tank",
};

function safeNumber(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

type IFDRegionOption = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
};

type CustomerOption = {
  id: string;
  companyName: string;
  customerName: string;
};

function toRadians(deg: number) {
  return deg * (Math.PI / 180);
}

function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);

  return earthRadiusKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function findNearestIfdRegion(
  userLat: number,
  userLon: number,
  regions: IFDRegionOption[],
): IFDRegionOption | null {
  let nearestRegion: IFDRegionOption | null = null;
  let minDistance = Infinity;

  regions.forEach((region) => {
    const distance = getDistanceKm(
      userLat,
      userLon,
      region.latitude,
      region.longitude,
    );

    if (distance < minDistance) {
      minDistance = distance;
      nearestRegion = region;
    }
  });

  return nearestRegion;
}

export function ProjectSetupView() {
  const navigate = useNavigate();
  const { data, updateData } = useAppData();

  const { user, logout } = useAuthContext();
  const router = useRouter();
  const isStaffUser =
    user?.role === "staff" ||
    user?.role === "admin" ||
    user?.role === "super_admin";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null);

  const userInitials = user?.full_name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "U";

  const handleLogout = async () => {
    try { await logout(); router.push("/"); } catch {}
    setProfileAnchor(null);
  };

  const SETUP_STEPS = [
    { label: "Project Setup", shortLabel: "PROJECT SETUP", active: true },
    { label: "Design & Catchment", shortLabel: "DESIGN & CATCHMENT", active: false },
    { label: "Additional Storage", shortLabel: "ADDITIONAL STORAGE", active: false },
    { label: "Tank Design & Sizing", shortLabel: "TANK DESIGN & SIZING", active: false },
    { label: "Validation & Hydrograph", shortLabel: "VALIDATION & HYDROGRAPH", active: false },
  ];

  const [description, setDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [groupedCalcTypes, setGroupedCalcTypes] = useState<GroupedCalculatorItem[]>([]);
  const [engineers, setEngineers] = useState<EngineerItem[]>([]);
  const [ifdRegions, setIfdRegions] = useState<IFDRegionOption[]>([]);
  const [ifdLoading, setIfdLoading] = useState(false);
  const [customerOptions, setCustomerOptions] = useState<CustomerOption[]>([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [addressCoordinates, setAddressCoordinates] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });

  const moduleSpecs = {
    AtlanCube: { length: 1.15, width: 1.15, depth: 0.78, voidRatio: 95 },
    MegaVault: { length: 3.0, width: 1.5, depth: 1.5, voidRatio: 92 },
  };
  const geocodedAddressRef = useRef("");
  const schema = useMemo(
    () =>
      yup.object({
        projectName: yup.string().trim().required("Project name is required.").max(50, "Project name must not exceed 50 characters."),
        siteAddress: yup.string().trim().required("Site address is required."),
        customerId: isStaffUser
          ? yup
            .string()
            .trim()
            .required("Company name is required for staff-created projects.")
          : yup.string().trim().notRequired(),
        rainfallLocation: yup
          .string()
          .required("Rainfall location is required."),
        calculationType: yup.string().required("Calculation type is required."),
        targetVolume: yup
          .number()
          .transform((value, originalValue) =>
            originalValue === "" ? undefined : value,
          )
          .typeError("Must be a number")
          .min(0, "Target volume must be 0 or greater.")
          .test(
            "max-decimals",
            "Only 3 digits are allowed after decimal point.",
            validateMaxDecimals,
          )
          .notRequired(),
        moduleType: yup.string().required("Module type is required."),
        engineerId: yup.string().notRequired(),
      }),
    [isStaffUser],
  );

  const methods = useForm<any>({
    resolver: yupResolver(schema as any),
    mode: "onChange",
    defaultValues: {
      projectName: data.projectName ?? "",
      siteAddress: data.siteAddress ?? "",
      customerId: isStaffUser ? data.customerId ?? "" : user?.id ?? "",
      rainfallLocation: data.rainfallLocation ?? "",
      calculationType: data.calculationType ?? "Detention",
      targetVolume: (data.targetVolume as number | "") ?? "",
      moduleType: data.moduleType ?? "AtlanCube",
      engineerId: (data as any).engineerId ?? "",
    },
  });

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { isValid, isSubmitting },
  } = methods;

  const values = watch();
  const volumeKnown = Boolean(
    values.targetVolume && safeNumber(values.targetVolume) > 0,
  );

  // Derive available calculation types from API response based on selected module
  const availableCalcTypes = useMemo(() => {
    if (!groupedCalcTypes.length) return [];
    const match = groupedCalcTypes.find(
      (g) => g.product_name.toLowerCase() === (values.moduleType || "").toLowerCase(),
    );
    return match?.calculator_types ?? [];
  }, [groupedCalcTypes, values.moduleType]);

  const showSnackbar = (
    message: string,
    severity: SnackbarState["severity"] = "error",
  ) => {
    setSnackbar({ open: true, message, severity });
  };

  const getProjectDetails = async (projectId: string) => {
    if (!projectId) return;

    const res = await getProject(projectId);

    if (res) {
      const moduleType =
        res.product_type === "atlancube" ? "AtlanCube" : "MegaVault";
      const systemType =
        res.calculator_type === "Infiltration" ? "Infiltration" : "Detention";

      updateData({
        projectName: res.project_name || "",
        projectLocation: res.project_address || "",
        siteAddress: res.project_address || "",
        rainfallLocation: res.rainfall_location_id || "",
        calculationType: res.calculator_type || "",
        systemType,
        moduleType: moduleType || "AtlanCube",
        knowsVolume: res.volume_known ? "yes" : "no",
        targetVolume: res.volume_known
          ? res.target_volume || res.volume_provided || ""
          : "",
        projectId,
        customerId: res.customer_id || "",
      });
      reset({
        projectName: res.project_name || "",
        siteAddress: res.project_address || "",
        customerId: res.customer_id || "",
        rainfallLocation: res.rainfall_location_id || "",
        calculationType: res.calculator_type || "",
        targetVolume: res.volume_known
          ? res.target_volume || res.volume_provided || ""
          : "",
        moduleType: moduleType || "AtlanCube",
      });
    }
  };
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const storedProject = localStorage.getItem("atlan_current_project");

        if (!storedProject) return;

        const parsedProject = JSON.parse(storedProject);
        const projectId = parsedProject?.id;

        if (!projectId) return;

        await getProjectDetails(projectId);
      } catch (error) {
        console.error("Failed to fetch project details:", error);
      }
    };

    fetchProject();
  }, []);
  useEffect(() => {
    const storedCategory = localStorage.getItem("atlan_selected_category");
    if (storedCategory) {
      setSelectedCategory(storedCategory);
    }
  }, []);

  useEffect(() => {
    const loadIFDRegions = async () => {
      setIfdLoading(true);

      try {
        const allRegions: any[] = [];
        let page = 1;
        let hasNext = true;

        while (hasNext) {
          const json = await getIfdRegions(page);
          const regionArray = Array.isArray(json) ? json : (json.data ?? json.regions ?? []);
          allRegions.push(...regionArray);
          hasNext = json?.pagination?.has_next ?? false;
          page += 1;
        }

        setIfdRegions(
          allRegions.map((region: any) => ({
            id: region.region_id,
            name: region.region_name,
            latitude: safeNumber(region.latitude),
            longitude: safeNumber(region.longitude),
          })),
        );
      } catch (error: any) {
        console.error("IFD regions fetch failed", error);
        showSnackbar(
          getApiErrorMessage(error, "Unable to load rainfall locations."),
        );
      } finally {
        setIfdLoading(false);
      }
    };

    loadIFDRegions();
  }, []);

  useEffect(() => {
    getCalculatorMasterGrouped()
      .then(setGroupedCalcTypes)
      .catch((err) => console.error("Failed to load calculator types", err));
  }, []);

  useEffect(() => {
    if (!isStaffUser) {
      return;
    }

    const loadCustomers = async () => {
      setCustomerLoading(true);

      try {
        const response = await getCustomers();
        const items = Array.isArray(response)
          ? response
          : (response.customers ?? response.data ?? response.results ?? []);

        setCustomerOptions(
          items.map((item: CustomerListItem) => ({
            id: item.id,
            companyName: item.company_name || "-",
          })),
        );
      } catch (error: any) {
        console.error("Customers fetch failed", error);
        showSnackbar(
          getApiErrorMessage(error, "Unable to load customer companies."),
        );
      } finally {
        setCustomerLoading(false);
      }
    };

    void loadCustomers();
  }, [isStaffUser]);

  useEffect(() => {
    if (!isStaffUser) return;
    getEngineers()
      .then(setEngineers)
      .catch((err) => console.error("Failed to load engineers", err));
  }, [isStaffUser]);

  const selectedRegion = useMemo(
    () =>
      ifdRegions.find((region) => region.id === values.rainfallLocation) ??
      null,
    [ifdRegions, values.rainfallLocation],
  );
  const selectedCustomer = useMemo(
    () =>
      customerOptions.find((customer) => customer.id === values.customerId) ??
      null,
    [customerOptions, values.customerId],
  );

  const applyNearestRainfallLocation = useMemo(
    () => (coords: { lat: number; lon: number }) => {
      if (!ifdRegions.length) {
        return;
      }

      const nearestRegion = findNearestIfdRegion(
        coords.lat,
        coords.lon,
        ifdRegions,
      );

      if (!nearestRegion) {
        return;
      }

      const regionId = nearestRegion.id;

      setValue("rainfallLocation", regionId, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    },
    [ifdRegions, setValue],
  );

  const formatCategoryName = (category: string) => {
    if (!category) return "Stormwater System";

    return category
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const saveProject = async (formValues: any) => {
    const payload: any = {
      project_name: formValues.projectName,
      project_address: formValues.siteAddress,
      project_description: description,
      ...(isStaffUser && formValues.customerId
        ? { customer_id: formValues.customerId }
        : {}),
      ...(isStaffUser && formValues.engineerId
        ? { engineer_assigned: formValues.engineerId }
        : {}),
      rainfall_location_id: formValues.rainfallLocation,
      calculator_type: formValues.calculationType,
      product_type: formValues.moduleType?.toLowerCase(),
      status: "draft",
      volume_known: volumeKnown,
    };

    if (formValues.targetVolume && volumeKnown === true) {
      payload.volume_provided = formValues.targetVolume;
    }

    try {
      if (data.projectId) {
        return await updateProjectRequest(data.projectId, payload);
      }

      return await createProjectRequest(payload);
    } catch (error: any) {
      console.error("Project save failed", error);

      if (error?.status === 409) {
        showSnackbar(
          `Project already exists: ${getApiErrorMessage(error, "Choose a different project name.")}`,
        );
        return null;
      }

      showSnackbar(getApiErrorMessage(error, "Unknown API error"));
      return null;
    }
  };

  useEffect(() => {
    if (!addressCoordinates) {
      return;
    }

    applyNearestRainfallLocation(addressCoordinates);
  }, [addressCoordinates, applyNearestRainfallLocation]);

  const geocodeAndMatchRegion = async (address: string) => {
    const trimmedAddress = address.trim();

    if (!trimmedAddress || trimmedAddress === geocodedAddressRef.current) {
      return;
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(trimmedAddress)}`,
      );

      if (!response.ok) {
        throw new Error("Unable to resolve the site address.");
      }

      const results = await response.json();
      const firstResult = Array.isArray(results) ? results[0] : null;

      if (!firstResult) {
        return;
      }

      geocodedAddressRef.current = trimmedAddress;
      setAddressCoordinates({
        lat: safeNumber(firstResult.lat),
        lon: safeNumber(firstResult.lon),
      });
    } catch (error) {
      console.error("Address geocoding failed", error);
    }
  };

  const handleLocationSelect = (location: SelectedLocation) => {
    geocodedAddressRef.current = location.address.trim();

    setValue("siteAddress", location.address, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });

    setAddressCoordinates({ lat: location.lat, lon: location.lon });
  };

  const onSubmit = handleSubmit(async (formValues: any) => {
    const created = await saveProject(formValues);
    if (!created) return;

    const projectId =
      created?.id ||
      created?.project_id ||
      created?.data?.id ||
      created?.data?.project_id ||
      data.projectId;

    const systemType =
      formValues.calculationType === "infiltration"
        ? "Infiltration"
        : "Detention";

    const targetVolumeValue =
      formValues.targetVolume === "" || formValues.targetVolume == null
        ? ""
        : String(formValues.targetVolume);

    updateData({
      projectName: formValues.projectName,
      projectLocation: formValues.siteAddress,
      siteAddress: formValues.siteAddress,
      rainfallLocation: formValues.rainfallLocation,
      calculationType: formValues.calculationType,
      systemType,
      moduleType: formValues.moduleType,
      knowsVolume: volumeKnown ? "yes" : "no",
      targetVolume: targetVolumeValue,
      projectId,
      customerId: formValues.customerId,
    });

    localStorage.setItem("targetVolume", targetVolumeValue);
    if (
      formValues.targetVolume &&
      [
        "detention",
        "retention",
        "infiltration",
        "megavault",
        "Infiltration",
        "Detention",
      ].includes(formValues.calculationType) &&
      safeNumber(formValues.targetVolume) > 0
    ) {
      // navigate(paths.engineering.productConfig(projectId));
      const redirectPath =
        formValues.moduleType === "AtlanCube"
          ? paths.engineering.design3D(projectId)
          : paths.engineering.tankDesign(projectId);
      navigate(redirectPath);
      return;
    }

    navigate(paths.engineering.stormEvent(projectId));
  });

  // When module changes, reset calculationType if current value is not in the new available list
  useEffect(() => {
    if (!availableCalcTypes.length) return;
    const currentType = values.calculationType;
    const isValid = availableCalcTypes.some((t) => t.calculator_type === currentType);
    if (!isValid) {
      setValue("calculationType", availableCalcTypes[0].calculator_type, { shouldValidate: true });
    }
  }, [availableCalcTypes]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>

      {/* ── Sidebar ── */}
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* ── Right side ── */}
      <Box sx={{ display: "flex", flexDirection: "column", flexGrow: 1, minHeight: "100vh"}}>

        {/* ── Top AppBar — full width with logo on left 280px ── */}
        <AppBar position="fixed" elevation={0}
          sx={{ bgcolor: "background.paper", borderBottom: "1px solid", borderColor: "divider", zIndex: (t) => t.zIndex.drawer + 1, left: 0, width: "100%", height: 64 }}>
          <Box sx={{ height: 64, display: "flex", alignItems: "center" }}>

            {/* Logo panel (280px) — aligns with sidebar */}
            <Box sx={{ width: 280, flexShrink: 0, display: { xs: "none", lg: "flex" }, alignItems: "center", px: 3, height: "100%", borderRight: "1px solid", borderColor: "divider" }}>
              <Box component="img" src={atlanLogo} alt="Atlan" sx={{ height: 32, cursor: "pointer" }} onClick={() => router.push("/dashboard")} />
            </Box>

            {/* Project info + user — rest of the width */}
            <Box sx={{ flexGrow: 1, display: "flex", alignItems: "center", justifyContent: "space-between", px: { xs: 2, md: 3 } }}>
              <Box display="flex" alignItems="center" gap={1.5}>
                <IconButton onClick={() => setSidebarOpen(true)} sx={{ display: { lg: "none" }, mr: 0.5 }}>
                  <Icon icon="eva:menu-outline" width={24} />
                </IconButton>
                <Typography variant="body2" color="text.secondary" fontWeight={500}>Project:</Typography>
                <Typography variant="subtitle2" fontWeight={700} color="text.primary">
                  {data.projectName || "New Project"}
                </Typography>
                <Icon icon="mdi:chevron-down" width={16} color="#888" />
                <Typography color="text.secondary">/</Typography>
                <Chip label="DRAFT" size="small" sx={{ bgcolor: "#fff8e1", color: "#b7791f", fontWeight: 700, fontSize: "0.7rem", border: "1px solid #f6e05e", borderRadius: 1, height: 22 }} />
              </Box>
              <Box display="flex" alignItems="center" gap={1.5}>
                <Box sx={{ textAlign: "right", display: { xs: "none", sm: "block" } }}>
                  <Typography variant="subtitle2" fontWeight={700} lineHeight={1.2}>{user?.full_name || "User"}</Typography>
                  <Typography variant="caption" color="text.secondary" lineHeight={1.2} sx={{ textTransform: "capitalize" }}>
                    {user?.role === "super_admin" ? "Super Admin" : user?.role === "staff" ? "Senior Civil Engineer" : user?.role || "Staff"}
                  </Typography>
                </Box>
                <IconButton onClick={(e) => setProfileAnchor(e.currentTarget)} sx={{ p: 0.3 }}>
                  <Avatar sx={{ width: 36, height: 36, bgcolor: "#1a47b8", fontSize: "0.85rem", fontWeight: 700 }}>{userInitials}</Avatar>
                </IconButton>
              </Box>
            </Box>
          </Box>
        </AppBar>

        {/* ── Stepper strip — separate fixed element at top:64 ── */}
        <Box sx={{ position: "fixed", top: 64, left: { xs: 0, lg: 280 }, right: 0, zIndex: (t) => t.zIndex.appBar, bgcolor: "background.paper", borderBottom: "1px solid", borderColor: "divider", overflowX: "auto", "&::-webkit-scrollbar": { height: 0 } }}>
          <Box display="flex" alignItems="stretch" sx={{ minWidth: "max-content" }}>
            {SETUP_STEPS.map((step, idx) => (
              <Box key={step.label} display="flex" alignItems="center">
                <Box display="flex" alignItems="center" gap={0.75}
                  sx={{ px: 1.5, py: 1, whiteSpace: "nowrap", borderBottom: step.active ? "2px solid #1a47b8" : "2px solid transparent" }}>
                  <Box sx={{ width: 22, height: 22, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.72rem", fontWeight: 700, flexShrink: 0, bgcolor: step.active ? "#1a47b8" : "#e0e0e0", color: step.active ? "#fff" : "#888" }}>
                    {idx + 1}
                  </Box>
                  <Typography variant="caption" fontWeight={step.active ? 700 : 500}
                    sx={{ color: step.active ? "#1a47b8" : "text.disabled", letterSpacing: step.active ? "0.04em" : 0, textTransform: step.active ? "uppercase" : "none", fontSize: step.active ? "0.7rem" : "0.78rem" }}>
                    {step.label}
                  </Typography>
                </Box>
                {idx < SETUP_STEPS.length - 1 && (
                  <Box sx={{ color: "#ccc", display: "flex", alignItems: "center", flexShrink: 0 }}>
                    <Icon icon="mdi:chevron-right" width={16} />
                  </Box>
                )}
              </Box>
            ))}
          </Box>
        </Box>

        {/* Profile popover */}
        <Popover open={Boolean(profileAnchor)} anchorEl={profileAnchor} onClose={() => setProfileAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}
          PaperProps={{ sx: { mt: 1, width: 260, boxShadow: 8 } }}>
          <Box sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar sx={{ width: 44, height: 44, bgcolor: "#1a47b8", fontWeight: 700 }}>{userInitials}</Avatar>
              <Box>
                <Typography variant="subtitle2" fontWeight={700}>{user?.full_name || "User"}</Typography>
                <Typography variant="caption" color="text.secondary">{user?.email}</Typography>
              </Box>
            </Stack>
          </Box>
          <Divider />
          <List sx={{ py: 0.5 }}>
            <ListItem disablePadding>
              <ListItemButton onClick={() => { router.push("/profile"); setProfileAnchor(null); }}>
                <ListItemIcon><Icon icon="eva:person-outline" width={20} /></ListItemIcon>
                <ListItemText primary="Profile" />
              </ListItemButton>
            </ListItem>
          </List>
          <Divider />
          <Box sx={{ p: 1.5 }}>
            <Button fullWidth variant="outlined" color="error" size="small" startIcon={<Icon icon="eva:log-out-outline" width={18} />} onClick={handleLogout}>Logout</Button>
          </Box>
        </Popover>

        {/* Spacer for fixed AppBar (64px header + ~40px stepper) */}
        <Box sx={{ height: 108 }} />

        <Box component="main" sx={{ flexGrow: 1, width: "100%", px: { xs: 2, md: 3 }, py: { xs: 1.5, md: 2 } }}>
          <Box sx={{ width: "100%" }}>
            <FormProvider methods={methods} onSubmit={onSubmit}>
              {/* Heading row with Cancel + Save & Continue buttons */}
              <Stack direction="row" alignItems="flex-start" justifyContent="space-between" mb={2} flexWrap="wrap" gap={2}>
                <Box>
                  <Typography variant="h5" fontWeight={700} mb={0.5}>Project Setup</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Provide basic project information and design basis to get started.
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1.5} alignItems="center">
                <Button variant="outlined" color="inherit"
                  onClick={() => {
                    setValue("projectName", "", { shouldDirty: true });
                    setValue("siteAddress", "", { shouldDirty: true });
                    setValue("customerId", "", { shouldDirty: true });
                    setValue("rainfallLocation", "", { shouldDirty: true });
                    setValue("calculationType", "", { shouldDirty: true });
                    setValue("targetVolume", "", { shouldDirty: true });
                    navigate(paths.dashboard.management.projects.list);
                  }}>
                  Cancel
                </Button>
                <LoadingButton type="submit" variant="contained" color="primary" loading={isSubmitting} disabled={!isValid}
                  endIcon={!isSubmitting ? <Icon icon="eva:arrow-forward-outline" width={18} /> : undefined}>
                  Save &amp; Continue
                </LoadingButton>
              </Stack>
            </Stack>

            {/* 2-column grid */}
            <Grid container spacing={2}>
              {/* LEFT: Project Information */}
              <Grid size={{ xs: 12, lg: 8 }}>
                <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack spacing={2}>
                      <Box display="flex" alignItems="center" gap={1.5}>
                        <Typography variant="subtitle2" fontWeight={700}
                          sx={{ letterSpacing: "0.06em", textTransform: "uppercase" }}>
                          1. Project Information
                        </Typography>
                      </Box>

                      <Grid container spacing={2}>
                        {/* Row 1: Project Name | Customer/Engineer */}
                        <Grid size={{ xs: 12, md: 6 }}>
                          <Typography variant="caption" fontWeight={700} color="text.secondary"
                            sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                            Project Name *
                          </Typography>
                          <RHFTextField
                            name="projectName"
                            placeholder="e.g. Melbourne Business Park"
                            inputProps={{ maxLength: 50 }}
                          />
                        </Grid>

                        {isStaffUser ? (
                          <Grid size={{ xs: 12, md: 6 }}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary"
                              sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                              Customer *
                            </Typography>
                            <Controller name="customerId" control={control}
                              render={({ field, fieldState }) => (
                                <Autocomplete
                                  options={customerOptions}
                                  loading={customerLoading}
                                  value={selectedCustomer}
                                  onChange={(_, newValue) => { field.onChange(newValue?.id || ""); }}
                                  getOptionLabel={(option) => option.companyName}
                                  isOptionEqualToValue={(option, value) => option.id === value.id}
                                  renderOption={(props, option) => (
                                    <Box component="li" {...props}>
                                      <Box>
                                        <Typography variant="body2">{option.companyName}</Typography>
                                        <Typography variant="caption" color="text.secondary">{option.customerName}</Typography>
                                      </Box>
                                    </Box>
                                  )}
                                  renderInput={(params) => (
                                    <TextField {...params} placeholder="Select customer" error={!!fieldState.error}
                                      helperText={fieldState.error?.message} />
                                  )}
                                />
                              )}
                            />
                          </Grid>
                        ) : (
                          <Grid size={{ xs: 12, md: 6 }}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary"
                              sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                              Engineer
                            </Typography>
                            <TextField
                              fullWidth
                              value={user?.full_name || ""}
                              InputProps={{ readOnly: true }}
                              placeholder="Engineer name"
                            />
                          </Grid>
                        )}

                        {/* Row 2: Site Address full width */}
                        <Grid size={{ xs: 12 }}>
                          <Typography variant="caption" fontWeight={700} color="text.secondary"
                            sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                            Site Address *
                          </Typography>
                          <RHFTextField
                            name="siteAddress"
                            placeholder="e.g. 25 Enterprise Drive, Bundoora VIC 3083, Australia"
                            onBlur={(event) => { void geocodeAndMatchRegion(event.target.value); }}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  <IconButton size="small" onClick={() => setLocationPickerOpen(true)} sx={{ color: "text.secondary" }}>
                                    <Icon icon="eva:pin-outline" width={20} />
                                  </IconButton>
                                </InputAdornment>
                              ),
                            }}
                          />
                        </Grid>

                        {/* Row 3: Rainfall Location | Customer (non-staff gets blank second cell) */}
                        <Grid size={{ xs: 12, md: 6 }}>
                          <Typography variant="caption" fontWeight={700} color="text.secondary"
                            sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                            Rainfall Location *
                          </Typography>
                          <Controller name="rainfallLocation" control={control}
                            render={({ field, fieldState }) => (
                              <Autocomplete
                                options={ifdRegions}
                                loading={ifdLoading}
                                value={selectedRegion}
                                onChange={(_, newValue) => { field.onChange(newValue?.id || ""); }}
                                getOptionLabel={(option) => option.name}
                                isOptionEqualToValue={(option, value) => option.id === value.id}
                                renderInput={(params) => (
                                  <TextField {...params} placeholder="Select location" error={!!fieldState.error}
                                    helperText={fieldState.error?.message} />
                                )}
                              />
                            )}
                          />
                        </Grid>

                        {isStaffUser ? (
                          <Grid size={{ xs: 12, md: 6 }}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary"
                              sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                              Engineer
                            </Typography>
                            <RHFTextField name="engineerId" select>
                              <MenuItem value="">
                                <em>Select engineer</em>
                              </MenuItem>
                              {engineers.map((eng) => (
                                <MenuItem key={eng.id} value={eng.id}>
                                  {eng.name}
                                </MenuItem>
                              ))}
                            </RHFTextField>
                          </Grid>
                        ) : (
                          <Grid size={{ xs: 12, md: 6 }} />
                        )}

                        {/* Row 4: Description full width */}
                        <Grid size={{ xs: 12 }}>
                          <Typography variant="caption" fontWeight={700} color="text.secondary"
                            sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                            Description
                          </Typography>
                          <TextField
                            fullWidth
                            multiline
                            minRows={3}
                            maxRows={5}
                            placeholder="e.g. Stormwater detention system for new commercial business park development."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            inputProps={{ maxLength: 500 }}
                            helperText={`${description.length} / 500`}
                            FormHelperTextProps={{ sx: { textAlign: "right", mr: 0 } }}
                          />
                        </Grid>
                      </Grid>
                    </Stack>
                  </CardContent>
                </Card>

                <Box mt={2}>
                  <LoadingButton type="button" variant="outlined" color="primary" startIcon={<ArrowLeft size={18} />}
                    onClick={() => {
                      setValue("projectName", "", { shouldDirty: true });
                      setValue("siteAddress", "", { shouldDirty: true });
                      setValue("customerId", "", { shouldDirty: true });
                      setValue("rainfallLocation", "", { shouldDirty: true });
                      setValue("calculationType", "", { shouldDirty: true });
                      setValue("targetVolume", "", { shouldDirty: true });
                      navigate(paths.dashboard.management.projects.list);
                    }}>
                    Back to Selection
                  </LoadingButton>
                </Box>
              </Grid>

              {/* RIGHT: Module Selection first, then System Parameters */}
              <Grid size={{ xs: 12, lg: 4 }}>
                <Stack spacing={2}>
                  {/* 2. Module Selection */}
                  <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
                    <CardContent sx={{ p: 2.5 }}>
                      <Stack spacing={1.5}>
                        <Typography variant="subtitle2" fontWeight={700} sx={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          2. Module Selection
                        </Typography>
                        <Stack spacing={1.5}>
                          {Object.entries(moduleSpecs).map(([key]) => {
                            const selected = values.moduleType === key;
                            return (
                              <Box key={key}
                                onClick={() => {
                                  setValue("moduleType", key, { shouldValidate: true });
                                  updateData({ moduleType: key });
                                }}
                                sx={{
                                  p: 2, borderRadius: 2, border: "2px solid",
                                  borderColor: selected ? "primary.main" : "divider",
                                  bgcolor: selected ? "#eef2ff" : "background.paper",
                                  cursor: "pointer",
                                  display: "flex", alignItems: "center", gap: 2,
                                  transition: "border-color 0.15s, background-color 0.15s",
                                }}>
                                <Box sx={{ width: 52, height: 52, borderRadius: 1.5, bgcolor: selected ? "#c7d7ff" : "#f0f2f5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                  <Icon icon={key === "AtlanCube" ? "mdi:cube-outline" : "mdi:archive-outline"} width={28} color={selected ? "#1a47b8" : "#888"} />
                                </Box>
                                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                  <Typography variant="subtitle2" fontWeight={700}>{key}®</Typography>
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    {key === "AtlanCube" ? "Modular Geocellular Storage System" : "Subsurface Storage System"}
                                  </Typography>
                                </Box>
                                <Box sx={{ flexShrink: 0 }}>
                                  {selected
                                    ? <Icon icon="eva:checkmark-circle-2-fill" width={22} color="#1a47b8" />
                                    : <Box sx={{ width: 20, height: 20, borderRadius: "50%", border: "2px solid #ccc" }} />
                                  }
                                </Box>
                              </Box>
                            );
                          })}
                        </Stack>
                      </Stack>
                    </CardContent>
                  </Card>

                  {/* 3. System Parameters */}
                  <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
                    <CardContent sx={{ p: 2.5 }}>
                      <Stack spacing={2}>
                        <Typography variant="subtitle2" fontWeight={700}>3. System Parameters</Typography>

                        <Box>
                          <Typography variant="caption" fontWeight={700} color="text.secondary"
                            sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                            Calculation Type *
                          </Typography>
                          <RHFTextField name="calculationType" select disabled={!availableCalcTypes.length}>
                            {availableCalcTypes.length > 0
                              ? availableCalcTypes.map((opt) => (
                                  <MenuItem key={opt.id} value={opt.calculator_type}>
                                    {CALC_TYPE_LABELS[opt.calculator_type] ?? opt.calculator_type}
                                  </MenuItem>
                                ))
                              : <MenuItem value="" disabled>Loading...</MenuItem>
                            }
                          </RHFTextField>
                        </Box>

                        <Box>
                          <Typography variant="caption" fontWeight={700} color="text.secondary"
                            sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block", mb: 0.75 }}>
                            Target Storage Volume
                          </Typography>
                          <RHFTextField name="targetVolume" type="number" placeholder="e.g. 850"
                            helperText="Leave blank if volume should be calculated from engineering inputs."
                            inputProps={{ step: 0.001, inputMode: "decimal", pattern: "[0-9]*[.]?[0-9]{0,3}" }}
                            onWheel={(e) => (e.currentTarget as HTMLInputElement).blur()}
                            InputProps={{ endAdornment: <InputAdornment position="end">m³</InputAdornment> }}
                          />
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>
                </Stack>
              </Grid>
            </Grid>
            </FormProvider>
          </Box>
        </Box>
      </Box>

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

      <LocationPickerDialog
        open={locationPickerOpen}
        initialQuery={values.siteAddress}
        onClose={() => setLocationPickerOpen(false)}
        onSelect={handleLocationSelect}
      />
    </Box>
  );
}
