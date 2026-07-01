import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AppBar,
  Box,
  Chip,
  Divider,
  Avatar,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  Stack,
  Typography,
  Button,
} from "@mui/material";
import { Icon } from "@iconify/react";
import { useAppData } from "../../context/DataContext";
import { paths } from "../../routes/paths";
import { getProject } from "../../api/projects";
import { useAuthContext } from "../../auth/hooks/useAuthContext";
import { useRouter } from "../../routes/hooks";
import atlanLogo from "../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png";
import DashboardSidebar from "../../layouts/dashboard/components/DashboardSidebar";

// ----------------------------------------------------------------------

type NavigationItem = {
  id: string;
  label: string;
  shortLabel: string;
  path: string;
  icon: string;
  description: string;
};

export function EngineeringLayout() {
  const location  = useLocation();
  const navigate  = useNavigate();
  const router    = useRouter();
  const { projectId: routeProjectId = "" } = useParams();
  const { data, updateData } = useAppData();
  const { user, logout }     = useAuthContext();

  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null);
  const [mobileDrawer, setMobileDrawer]   = useState(false);
  const [sidebarOpen, setSidebarOpen]     = useState(false);

  const currentPath  = location.pathname;
  const projectId    = routeProjectId || data.projectId || "";
  const knownVolume  = data.knowsVolume === "yes" || localStorage.getItem("valueknownn") === "true";
  const projectName  = data.projectName ?? localStorage.getItem("CurrentProjectName") ?? "Current Project";

  // ── Navigation items ──────────────────────────────────────────────────
  const navigationItems = useMemo<NavigationItem[]>(() => [
    {
      id: "sizing",
      label: "Design & Catchment",
      shortLabel: "Design & Catchment",
      path: paths.engineering.stormEvent(projectId),
      icon: "eva:bar-chart-2-outline",
      description: "Storm event, catchment, and site inputs",
    },
    {
      id: "storage",
      label: "Additional Storage",
      shortLabel: "Additional Storage",
      path: paths.engineering.additionalStorage(projectId),
      icon: "eva:layers-outline",
      description: "Supplementary storage and treatment inputs",
    },
    {
      id: "tank-inputs",
      label: "Tank Input",
      shortLabel: "Tank Input",
      path: paths.engineering.tankInputs(projectId),
      icon: "eva:crop-outline",
      description: "Tank dimensions and base configuration",
    },
    {
      id: "tank-design",
      label: "Tank Design & Sizing",
      shortLabel: "Tank Design & Sizing",
      path: paths.engineering.tankDesign(projectId),
      icon: "eva:grid-outline",
      description: "MegaVault module layout",
    },
    {
      id: "3d-design",
      label: "3D Layout",
      shortLabel: "3D Layout",
      path: paths.engineering.design3D(projectId),
      icon: "eva:cube-outline",
      description: "3D visualization and material takeoff",
    },
    {
      id: "validation",
      label: "Validation & Hydrograph",
      shortLabel: "Validation & Hydrograph",
      path: paths.engineering.validation(projectId),
      icon: "eva:activity-outline",
      description: "Peak storage review and hydrograph checks",
    },
    {
      id: "reports",
      label: "Report Preview",
      shortLabel: "Report Preview",
      path: paths.engineering.reports(projectId),
      icon: "eva:file-text-outline",
      description: "Documentation and export pack",
    },
  ], [projectId]);

  const reportWorkflowItems = useMemo<NavigationItem[]>(() => [
    {
      id: "proposal-builder",
      label: "Proposal Builder",
      shortLabel: "Proposal Builder",
      path: paths.engineering.proposalBuilder(projectId),
      icon: "eva:edit-2-outline",
      description: "Create executive summary proposal",
    },
    {
      id: "proposal-preview",
      label: "Proposal Preview",
      shortLabel: "Proposal Preview",
      path: paths.engineering.proposalPreview(projectId),
      icon: "eva:eye-outline",
      description: "Preview the commercial proposal",
    },
    {
      id: "order-acceptance",
      label: "Order Acceptance",
      shortLabel: "Order Acceptance",
      path: paths.engineering.orderAcceptance(projectId),
      icon: "eva:checkmark-circle-2-outline",
      description: "Confirm order details",
    },
  ], [projectId]);

  const filteredNavigation = navigationItems.filter((item) => {
    if (knownVolume && ["sizing", "storage", "tank-inputs"].includes(item.id)) return false;
    if (!knownVolume && item.id === "product") return false;
    if (item.id === "tank-design" && data.moduleType !== "MegaVault") return false;
    if (item.id === "3d-design"   && data.moduleType !== "AtlanCube")  return false;
    return true;
  });

  const workflowNavigation = useMemo(() =>
    [...filteredNavigation, ...reportWorkflowItems].filter(
      (item) => !["reports", "proposal-builder", "proposal-preview", "order-acceptance"].includes(item.id)
    ),
    [filteredNavigation, reportWorkflowItems]
  );

  // Prepend "Project Setup" as step 1 in the stepper (display only, not clickable after creation)
  const stepperSteps: NavigationItem[] = useMemo(() => [
    {
      id: "project-setup",
      label: "Project Setup",
      shortLabel: "Project Setup",
      path: paths.projectCreation.projectSetup,
      icon: "eva:settings-2-outline",
      description: "Basic project information",
    },
    ...workflowNavigation,
  ], [workflowNavigation]);

  const reportChildItem  = reportWorkflowItems.find((item) => item.path === currentPath);
  const reportsItem      = filteredNavigation.find((item) => item.id === "reports") || navigationItems.find((item) => item.id === "reports");
  const reportsPath      = paths.engineering.reports(projectId);
  const currentItem      = reportChildItem || workflowNavigation.find((item) => item.path === currentPath) || navigationItems.find((item) => item.path === currentPath);
  const currentStepIndex = workflowNavigation.findIndex((item) => item.path === currentPath);

  // Active stepper index (offset by 1 because Project Setup is index 0)
  const activeStepperIndex = useMemo(() => {
    const idx = stepperSteps.findIndex((s) => s.path === currentPath);
    return idx === -1 ? 1 : idx; // default to step 1 (first engineering step)
  }, [stepperSteps, currentPath]);

  // ── Side-effects ──────────────────────────────────────────────────────
  useEffect(() => { setMobileDrawer(false); }, [currentPath]);
  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "auto" }); }, [currentPath]);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const response = await getProject(routeProjectId);
        const project  = response?.data ?? response;
        if (!project) return;

        const calculationType    = project.calculator_type ?? data.calculationType ?? "";
        const targetVolumeValue  = project.target_volume ?? project.target_storage_volume ?? data.targetVolume ?? "";
        const volumeKnown        = project.volume_known;
        const moduleType         = project.product_type === "atlancube" ? "AtlanCube" : "MegaVault";

        updateData({
          projectId: routeProjectId,
          projectName:      project.project_name     ?? data.projectName     ?? "",
          projectLocation:  project.project_address  ?? data.projectLocation ?? "",
          siteAddress:      project.project_address  ?? data.siteAddress     ?? "",
          council:          project.client_name      ?? data.council         ?? "",
          rainfallLocation: project.rainfall_location_id ?? data.rainfallLocation ?? "",
          calculationType,
          systemType:   calculationType === "infiltration" ? "Infiltration" : "Detention",
          knowsVolume:  volumeKnown === true || volumeKnown === "true" ? "yes"
                      : volumeKnown === false || volumeKnown === "false" ? "no"
                      : data.knowsVolume,
          targetVolume: targetVolumeValue,
          moduleType,
        });
      } catch (err) {
        console.error("Failed to hydrate project setup data", err);
      }
    };
    hydrate();
  }, [routeProjectId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ──────────────────────────────────────────────────────────
  const handleLogout = async () => {
    try { await logout(); router.push("/"); } catch {}
    setProfileAnchor(null);
  };

  const userInitials = user?.full_name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "U";

  // ── Render ────────────────────────────────────────────────────────────
  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>

      {/* ── Sidebar ── */}
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* ── Right side: header + stepper + content ── */}
      <Box sx={{ display: "flex", flexDirection: "column", flexGrow: 1, minHeight: "100vh", ml: {  } }}>

      {/* ── Top AppBar — full width with logo on left 280px ── */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{ bgcolor: "background.paper", borderBottom: "1px solid", borderColor: "divider", zIndex: (t) => t.zIndex.drawer + 1, left: 0, width: "100%", height: 64 }}
      >
        <Box sx={{ height: 64, display: "flex", alignItems: "center" }}>

          {/* Logo panel (280px) — aligns with sidebar */}
          <Box sx={{ width: 280, flexShrink: 0, display: { xs: "none", lg: "flex" }, alignItems: "center", px: 3, height: "100%", borderRight: "1px solid", borderColor: "divider" }}>
            <Box component="img" src={atlanLogo} alt="Atlan" sx={{ height: 32, cursor: "pointer" }} onClick={() => router.push("/dashboard")} />
          </Box>

          {/* Project info + user — rest of the width */}
          <Box sx={{ flexGrow: 1, display: "flex", alignItems: "center", justifyContent: "space-between", px: { xs: 2, md: 3 } }}>

          {/* Left: hamburger (mobile) + project name + status */}
          <Box display="flex" alignItems="center" gap={{ xs: 0.75, sm: 1.5 }} minWidth={0} overflow="hidden">
            <IconButton
              onClick={() => setSidebarOpen(true)}
              sx={{ display: { lg: "none" }, mr: 0.5, flexShrink: 0 }}
            >
              <Icon icon="eva:menu-outline" width={24} />
            </IconButton>
            <Typography variant="body2" color="text.secondary" fontWeight={500} sx={{ flexShrink: 0, display: { xs: 'none', sm: 'block' } }}>
              Project:
            </Typography>
            <Typography variant="subtitle1" fontWeight={700} color="text.primary" noWrap sx={{ maxWidth: { xs: 100, sm: 200, md: 'none' } }}>
              {projectName}
            </Typography>
            <Icon icon="mdi:chevron-down" width={16} color="#888" style={{ display: "block", flexShrink: 0 }} />
            <Typography color="text.secondary" sx={{ flexShrink: 0 }}>/</Typography>
            <Chip
              label="DRAFT"
              size="small"
              sx={{ bgcolor: "#fff8e1", color: "#b7791f", fontWeight: 700, fontSize: "0.7rem", border: "1px solid #f6e05e", borderRadius: 1, height: 22, flexShrink: 0 }}
            />
          </Box>

          {/* Right: user info + avatar */}
          <Box display="flex" alignItems="center" gap={1.5}>
            <Box sx={{ textAlign: "right", display: { xs: "none", sm: "block" } }}>
              <Typography variant="subtitle2" fontWeight={700} lineHeight={1.2}>{user?.full_name || "User"}</Typography>
              <Typography variant="caption" color="text.secondary" lineHeight={1.2} sx={{ textTransform: "capitalize" }}>
                {user?.role === "super_admin" ? "Super Admin" : user?.role === "staff" ? "Senior Civil Engineer" : user?.role || "Staff"}
              </Typography>
            </Box>
            <IconButton onClick={(e) => setProfileAnchor(e.currentTarget)} sx={{ p: 0.3 }}>
              <Avatar sx={{ width: 36, height: 36, bgcolor: "#1a47b8", fontSize: "0.85rem", fontWeight: 700 }}>
                {userInitials}
              </Avatar>
            </IconButton>
          </Box>
          </Box>{/* end project info + user flex */}
        </Box>{/* end height:64 row */}
      </AppBar>

      {/* ── Stepper strip — separate fixed element at top:64 ── */}
      <Box sx={{
        position: "fixed", top: 64, left: { xs: 0, lg: 280 }, right: 0,
        zIndex: (t) => t.zIndex.appBar,
        bgcolor: "background.paper", borderBottom: "1px solid", borderColor: "divider",
        overflowX: "auto", "&::-webkit-scrollbar": { height: 0 },
      }}>
        <Box display="flex" alignItems="stretch" sx={{ minWidth: "max-content", px: { xs: 2, md: 3 } }}>
          {stepperSteps.map((step, idx) => {
            const isActive   = idx === activeStepperIndex;
            const isComplete = idx < activeStepperIndex;
            const canClick   = idx <= activeStepperIndex && step.id !== "project-setup";
            return (
              <Box key={step.id} display="flex" alignItems="center">
                <Box onClick={() => canClick && navigate(step.path)} display="flex" alignItems="center" gap={0.75}
                  sx={{ px: 1.5, py: 1, cursor: canClick ? "pointer" : "default", whiteSpace: "nowrap",
                    borderBottom: isActive ? "2px solid #1a47b8" : "2px solid transparent" }}>
                  <Box sx={{ width: 22, height: 22, borderRadius: "50%", display: "flex", alignItems: "center",
                    justifyContent: "center", fontSize: "0.72rem", fontWeight: 700, flexShrink: 0,
                    bgcolor: isActive ? "#1a47b8" : isComplete ? "#1a47b8" : "#e0e0e0",
                    color: isActive || isComplete ? "#fff" : "#888" }}>
                    {isComplete ? <Icon icon="mdi:check" width={13} /> : idx + 1}
                  </Box>
                  <Typography variant="caption" fontWeight={isActive ? 700 : 500}
                    sx={{ color: isActive ? "#1a47b8" : isComplete ? "text.primary" : "text.disabled",
                      letterSpacing: isActive ? "0.04em" : 0,
                      textTransform: isActive ? "uppercase" : "none",
                      fontSize: isActive ? "0.7rem" : "0.78rem" }}>
                    {step.shortLabel}
                  </Typography>
                </Box>
                {idx < stepperSteps.length - 1 && (
                  <Box sx={{ color: "#ccc", display: "flex", alignItems: "center", flexShrink: 0 }}>
                    <Icon icon="mdi:chevron-right" width={16} />
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Profile popover */}
      <Popover
        open={Boolean(profileAnchor)}
        anchorEl={profileAnchor}
        onClose={() => setProfileAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{ sx: { mt: 1, width: 260, boxShadow: 8 } }}
      >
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
          <ListItem disablePadding>
            <ListItemButton onClick={() => { router.push("/settings"); setProfileAnchor(null); }}>
              <ListItemIcon><Icon icon="eva:settings-outline" width={20} /></ListItemIcon>
              <ListItemText primary="Settings" />
            </ListItemButton>
          </ListItem>
        </List>
        <Divider />
        <Box sx={{ p: 1.5 }}>
          <Button fullWidth variant="outlined" color="error" size="small" startIcon={<Icon icon="eva:log-out-outline" width={18} />} onClick={handleLogout}>
            Logout
          </Button>
        </Box>
      </Popover>

      {/* Spacer for fixed AppBar (64px header + ~44px stepper) */}
      <Box sx={{ height: { xs: 108, sm: 108 } }} />

      <Box component="main" sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
        <Box sx={{ flexGrow: 1, px: { xs: 2, md: 3 }, py: { xs: 1.5, md: 2 }, maxWidth: "100%" }}>
          <Outlet />
        </Box>
      </Box>

      </Box>{/* end right-side column */}
    </Box>
  );
}
