import { Box, Typography, Button, Stack } from "@mui/material";
import { Icon } from "@iconify/react";
import ProjectCard from "./ProjectCard";
import { useNavigate } from "react-router";
import { paths } from "../../../routes/paths";
import { Project } from "../types";

// ----------------------------------------------------------------------

interface ProjectsGridProps {
  projects: Project[];
  loading: boolean;
  onEdit: (projectId: string) => void;
  onDelete: (projectId: string) => void;
  onDuplicate: (projectId: string) => void;
  onExport: (projectId: string) => void;
}

export default function ProjectsGrid({
  projects,
  loading,
  onEdit,
  onDelete,
  onDuplicate,
  onExport,
}: ProjectsGridProps) {
  const navigate = useNavigate();

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 400,
        }}
      >
        <Stack alignItems="center" spacing={2}>
          <Icon icon="eos-icons:loading" width={48} />
          <Typography color="text.secondary">Loading projects...</Typography>
        </Stack>
      </Box>
    );
  }

  if (projects.length === 0) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 400,
          textAlign: "center",
        }}
      >
        <Stack alignItems="center" spacing={3} maxWidth={400}>
          <Box
            sx={{
              width: 120,
              height: 120,
              borderRadius: "50%",
              bgcolor: "primary.lighter",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon icon="eva:folder-outline" width={48} color="primary.main" />
          </Box>

          <Stack spacing={1}>
            <Typography variant="h5" fontWeight={600}>
              No Projects Yet
            </Typography>
            <Typography color="text.secondary">
              Start your first engineering project to see it here. Create a new
              project to get started with stormwater calculations.
            </Typography>
          </Stack>

          <Button
            variant="contained"
            size="large"
            startIcon={<Icon icon="eva:plus-outline" width={20} />}
            onClick={() => navigate(paths.projectCreation.calculatorSelection, { state: { resetCreateFlow: true } })}
            sx={{ mt: 2 }}
          >
            Create Your First Project
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, 1fr)',
          md: 'repeat(3, 1fr)',
        },
        gap: 3,
      }}
    >
      {projects.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          onEdit={onEdit}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          onExport={onExport}
        />
      ))}
    </Box>
  );
}
