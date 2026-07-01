import {
  Button,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  TableCell,
  TableRow,
  Typography,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { paths } from '../../../routes/paths';
import { Project } from '../types';
import { useAppData } from '../../../context/DataContext';

interface ProjectsTableRowProps {
  project: Project;
  onEdit: (projectId: string) => void;
  onDelete: (projectId: string) => void;
  onDuplicate: (projectId: string) => void;
  onExport: (projectId: string) => void;
}

export default function ProjectsTableRow({
  project,
  onEdit,
  onDelete,
  onDuplicate,
  onExport,
}: ProjectsTableRowProps) {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const { updateData } = useAppData();
  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleOpen = () => {
    updateData({
      projectId: project.id,
      moduleType: project.moduleType,
      projectName: project.name,
      projectLocation: project.location,
      siteAddress: project.location,
      rainfallLocation: project.rainfallLocation,
      calculationType: project.calculatorType,
      systemType: project.calculatorType === 'Infiltration' ? 'Infiltration' : 'Detention',
      knowsVolume: project.knownVolume === true ? 'yes' : 'no'
    });
    if (project.knownVolume) {
      if (project.moduleType?.toLowerCase() === 'atlancube') {
        navigate(paths.engineering.design3D(project.id));
        return;
      } else if (project.moduleType?.toLowerCase() === 'megavault') {
        navigate(paths.engineering.tankDesign(project.id));
        return;
      }
    }

    navigate(paths.engineering.stormEvent(project.id));
  };

  const statusColor = project.status === 'complete' ? 'success' : 'warning';
  const statusLabel = project.status === 'complete' ? 'Complete' : 'Draft';

  return (
    <>
      <TableRow hover>
        <TableCell>
          <Stack spacing={0.5}>
            <Typography variant="subtitle2">{project.name}</Typography>
            <Typography variant="caption" color="text.secondary">
              Created {new Date(project.createdAt).toLocaleDateString()}
            </Typography>
          </Stack>
        </TableCell>
        <TableCell>{project.location}</TableCell>
        <TableCell>{project.calculatorType}</TableCell>
        <TableCell align="center">
          <Chip label={statusLabel} color={statusColor} size="small" />
        </TableCell>
        <TableCell>{new Date(project.lastModified).toLocaleDateString()}</TableCell>
        <TableCell align="right">
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button size="small" variant="contained" onClick={handleOpen}>
              Open
            </Button>
            <IconButton size="small" onClick={handleMenuClick}>
              <Icon icon="eva:more-vertical-outline" width={20} />
            </IconButton>
          </Stack>
        </TableCell>
      </TableRow>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem
          onClick={() => {
            onEdit(project.id);
            handleMenuClose();
          }}
        >
          <Icon icon="eva:edit-outline" width={20} style={{ marginRight: 8 }} />
          Edit Project
        </MenuItem>

        <MenuItem
          onClick={() => {
            onDuplicate(project.id);
            handleMenuClose();
          }}
        >
          <Icon icon="eva:copy-outline" width={20} style={{ marginRight: 8 }} />
          Duplicate
        </MenuItem>

        <MenuItem
          onClick={() => {
            onExport(project.id);
            handleMenuClose();
          }}
        >
          <Icon icon="eva:download-outline" width={20} style={{ marginRight: 8 }} />
          Export
        </MenuItem>

        <MenuItem
          onClick={() => {
            onDelete(project.id);
            handleMenuClose();
          }}
          sx={{ color: 'error.main' }}
        >
          <Icon icon="eva:trash-2-outline" width={20} style={{ marginRight: 8 }} />
          Delete
        </MenuItem>
      </Menu>
    </>
  );
}
