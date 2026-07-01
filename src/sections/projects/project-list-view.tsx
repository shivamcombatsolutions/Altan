import { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Stack,
  TextField,
  InputAdornment,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router";
import CustomBreadcrumbs from "../../components/custom-breadcrumbs/custom-breadcrumbs";
import DataTablePagination from "../../components/table/data-table-pagination";
import { paths } from "../../routes/paths";
import ProjectsGrid from "./components/ProjectsGrid";
import ProjectsTable, {
  ProjectTableColumnId,
} from "./components/ProjectsTable";
import { deleteProject, getProjects } from "../../api/projects";
import { Project } from "./types";

// ----------------------------------------------------------------------

export default function ProjectListView() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState<ProjectTableColumnId>("lastModified");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    projectId: string | null;
  }>({ open: false, projectId: null });

  // Fetch projects from API
  const fetchProjects = async () => {
    setLoading(true);

    try {
      const data = await getProjects();

      const projectsList = Array.isArray(data)
        ? data
        : (data.projects ?? data.data ?? []);

      const formattedProjects: Project[] = projectsList.map((item: any) => ({
        id: item.id,
        name: item.project_name,
        location: item.project_address,
        rainfallLocation: item.rainfall_location_id,
        calculatorType: item.calculator_type,
        createdAt: item.created_at,
        lastModified: item.updated_at,
        status: item.status,
        knownVolume: item.volume_known,
        moduleType: item.product_type,
      }));

      setProjects(formattedProjects);

      // Store known volume for first project
      if (formattedProjects.length > 0) {
        localStorage.setItem(
          "known_Volume",
          String(formattedProjects[0].knownVolume),
        );
      }
    } catch (err: any) {
      console.error("Fetch projects error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // Filter projects based on search query
  const filteredProjects = projects.filter(
    (project) =>
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.calculatorType.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const sortedProjects = [...filteredProjects].sort((a, b) => {
    const aValue = a[orderBy];
    const bValue = b[orderBy];

    if (orderBy === "lastModified") {
      const result =
        new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime();
      return order === "asc" ? result : -result;
    }

    const result = String(aValue).localeCompare(String(bValue));
    return order === "asc" ? result : -result;
  });

  const paginatedProjects = sortedProjects.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  // Event handlers
  const handleCreateProject = () => {
    navigate(paths.projectCreation.calculatorSelection, {
      state: { resetCreateFlow: true },
    });
  };

  const handleEditProject = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    if (project) {
      localStorage.setItem("atlan_current_project", JSON.stringify(project));
      localStorage.setItem("valueknownn", String(project.knownVolume));
      localStorage.setItem("CurrentProjectName", String(project.name));
      navigate(paths.projectCreation.projectSetup);
      // if (project.knownVolume) {
      //   navigate(paths.engineering.productConfig(projectId));
      // } else {
      //   navigate(paths.projectCreation.projectSetup);
      //   // navigate(paths.engineering.stormEvent(projectId));
      // }
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await deleteProject(projectId);

      // Refresh projects list
      await fetchProjects();
      setDeleteDialog({ open: false, projectId: null });
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  const handleDuplicateProject = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    if (project) {
      // Create a copy with new ID and name
      const duplicatedProject = {
        ...project,
        id: `project-${Date.now()}`,
        name: `${project.name} (Copy)`,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
        status: "draft" as const,
      };

      setProjects((prev) => [...prev, duplicatedProject]);
    }
  };

  const handleExportProject = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    if (project) {
      const dataStr = JSON.stringify(project, null, 2);
      const dataUri =
        "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);
      const exportFileDefaultName = `${project.name.replace(/\s+/g, "_")}_export.json`;

      const linkElement = document.createElement("a");
      linkElement.setAttribute("href", dataUri);
      linkElement.setAttribute("download", exportFileDefaultName);
      linkElement.click();
    }
  };

  const openDeleteDialog = (projectId: string) => {
    setDeleteDialog({ open: true, projectId });
  };

  const closeDeleteDialog = () => {
    setDeleteDialog({ open: false, projectId: null });
  };

  const handleSort = (column: ProjectTableColumnId) => {
    if (orderBy === column) {
      setOrder((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }

    setOrderBy(column);
    setOrder("asc");
  };

  return (
    <Box>
      <CustomBreadcrumbs
        heading="Projects"
        links={[
          { name: "Dashboard", href: "/dashboard" },
          { name: "Projects" },
        ]}
        action={
          <Button
            variant="contained"
            size="large"
            startIcon={<Icon icon="eva:plus-outline" width={20} />}
            onClick={handleCreateProject}
            sx={{ display: "flex" }}
          >
            New Project
          </Button>
        }
        sx={{ mb: 1 }}
      />

      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        Manage your stormwater engineering projects and track your progress.
      </Typography>

      {/* Projects Section */}
      <Box>
        {/* Search */}
        {projects.length > 0 && (
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            mb={3}
            alignItems={{ md: "center" }}
          >
            <TextField
              fullWidth
              placeholder="Search projects by name, location, or type..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Icon icon="eva:search-outline" width={20} />
                  </InputAdornment>
                ),
              }}
            />

            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_, nextView) => {
                if (nextView) {
                  setViewMode(nextView);
                }
              }}
              size="small"
            >
              <ToggleButton value="grid">
                <Icon icon="eva:grid-outline" width={18} />
              </ToggleButton>
              <ToggleButton value="table">
                <Icon icon="eva:list-outline" width={18} />
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        )}

        {viewMode === "grid" ? (
          <>
            <ProjectsGrid
              projects={paginatedProjects}
              loading={loading}
              onEdit={handleEditProject}
              onDelete={openDeleteDialog}
              onDuplicate={handleDuplicateProject}
              onExport={handleExportProject}
            />
            {!loading && filteredProjects.length > 0 && (
              <Box mt={2}>
                <DataTablePagination
                  count={filteredProjects.length}
                  page={page}
                  rowsPerPage={rowsPerPage}
                  onPageChange={setPage}
                  onRowsPerPageChange={(nextRowsPerPage) => {
                    setRowsPerPage(nextRowsPerPage);
                    setPage(0);
                  }}
                />
              </Box>
            )}
          </>
        ) : (
          <ProjectsTable
            projects={paginatedProjects}
            totalCount={filteredProjects.length}
            loading={loading}
            page={page}
            rowsPerPage={rowsPerPage}
            order={order}
            orderBy={orderBy}
            onPageChange={setPage}
            onRowsPerPageChange={(nextRowsPerPage) => {
              setRowsPerPage(nextRowsPerPage);
              setPage(0);
            }}
            onSort={handleSort}
            onEdit={handleEditProject}
            onDelete={openDeleteDialog}
            onDuplicate={handleDuplicateProject}
            onExport={handleExportProject}
          />
        )}
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={closeDeleteDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Delete Project</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this project? This action cannot be
            undone and all project data will be permanently removed.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDeleteDialog}>Cancel</Button>
          <Button
            onClick={() =>
              deleteDialog.projectId &&
              handleDeleteProject(deleteDialog.projectId)
            }
            color="error"
            variant="contained"
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
