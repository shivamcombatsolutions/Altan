import {
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableContainer,
  Typography,
} from "@mui/material";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router";
import DataTableHead, {
  DataTableHeadCell,
} from "../../../components/table/data-table-head";
import DataTablePagination from "../../../components/table/data-table-pagination";
import { paths } from "../../../routes/paths";
import ProjectsTableRow from "./projects-table-row";
import { Project } from "../types";

export type ProjectTableColumnId =
  | "name"
  | "location"
  | "calculatorType"
  | "status"
  | "lastModified";

const PROJECT_TABLE_COLUMNS: DataTableHeadCell<ProjectTableColumnId>[] = [
  { id: "name", label: "Project Name" },
  { id: "location", label: "Location" },
  { id: "calculatorType", label: "Calculator Type" },
  { id: "status", label: "Status" },
  { id: "lastModified", label: "Last Modified" },
];

interface ProjectsTableProps {
  projects: Project[];
  totalCount: number;
  loading: boolean;
  page: number;
  rowsPerPage: number;
  order: "asc" | "desc";
  orderBy: ProjectTableColumnId;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  onSort: (column: ProjectTableColumnId) => void;
  onEdit: (projectId: string) => void;
  onDelete: (projectId: string) => void;
  onDuplicate: (projectId: string) => void;
  onExport: (projectId: string) => void;
}

export default function ProjectsTable({
  projects,
  totalCount,
  loading,
  page,
  rowsPerPage,
  order,
  orderBy,
  onPageChange,
  onRowsPerPageChange,
  onSort,
  onEdit,
  onDelete,
  onDuplicate,
  onExport,
}: ProjectsTableProps) {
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
            onClick={() =>
              navigate(paths.projectCreation.calculatorSelection, {
                state: { resetCreateFlow: true },
              })
            }
            sx={{ mt: 2 }}
          >
            Create Your First Project
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Paper sx={{ borderRadius: 2, overflow: "hidden" }}>
      <TableContainer>
        <Table>
          <DataTableHead
            columns={PROJECT_TABLE_COLUMNS}
            order={order}
            orderBy={orderBy}
            onSort={onSort}
          />
          <TableBody>
            {projects.map((project) => (
              <ProjectsTableRow
                key={project.id}
                project={project}
                onEdit={onEdit}
                onDelete={onDelete}
                onDuplicate={onDuplicate}
                onExport={onExport}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <DataTablePagination
        count={totalCount}
        page={page}
        rowsPerPage={rowsPerPage}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />
    </Paper>
  );
}
