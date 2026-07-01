import {
  Card,
  CardContent,
  Box,
  Typography,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Button,
  Avatar,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { paths } from '../../../routes/paths';
import { Project } from '../types';
import { useAppData } from '../../../context/DataContext';

// ----------------------------------------------------------------------

interface ProjectCardProps {
  project: Project;
  onEdit: (projectId: string) => void;
  onDelete: (projectId: string) => void;
  onDuplicate: (projectId: string) => void;
  onExport: (projectId: string) => void;
}

export default function ProjectCard({
  project,
  onEdit,
  onDelete,
  onDuplicate,
  onExport,
}: ProjectCardProps) {
  const navigate = useNavigate();
  const { data, updateData } = useAppData();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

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
    } else {
      navigate(paths.engineering.stormEvent(project.id));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'success';
      case 'draft':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'complete':
        return 'Complete';
      case 'draft':
        return 'Draft';
      default:
        return 'Unknown';
    }
  };

  return (
    <Card
      sx={{
        height: '100%',
        transition: 'all 0.3s ease-in-out',
        '&:hover': {
          boxShadow: (theme) => theme.shadows[8],
          transform: 'translateY(-4px)',
        },
      }}
    >
      <CardContent sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" mb={2}>
          <Avatar
            sx={{
              bgcolor: 'primary.lighter',
              color: 'primary.main',
              width: 48,
              height: 48,
            }}
          >
            <Icon icon="eva:droplet-outline" width={24} />
          </Avatar>

          <Stack direction="row" alignItems="center" spacing={1}>
            <Chip
              label={getStatusLabel(project.status)}
              color={getStatusColor(project.status) as any}
              size="small"
              variant="filled"
            />

            <IconButton
              size="small"
              onClick={handleMenuClick}
              sx={{ color: 'text.secondary' }}
            >
              <Icon icon="eva:more-vertical-outline" width={20} />
            </IconButton>
          </Stack>
        </Stack>

        {/* Project Info */}
        <Box sx={{ flexGrow: 1, mb: 3 }}>
          <Typography
            variant="h6"
            fontWeight={600}
            sx={{
              mb: 1,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {project.name}
          </Typography>

          <Stack spacing={1}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Icon icon="eva:pin-outline" width={16} color="text.secondary" />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {project.location}
              </Typography>
            </Stack>

            <Stack direction="row" alignItems="center" spacing={1}>
              <Icon icon="eva:calendar-outline" width={16} color="text.secondary" />
              <Typography variant="body2" color="text.secondary">
                Modified {new Date(project.lastModified).toLocaleDateString()}
              </Typography>
            </Stack>

            <Stack direction="row" alignItems="center" spacing={1}>
              <Icon icon="eva:cube-outline" width={16} color="text.secondary" />
              <Typography variant="body2" color="text.secondary">
                {project.calculatorType}
              </Typography>
            </Stack>
          </Stack>
        </Box>

        {/* Actions */}
        <Button
          fullWidth
          variant="contained"
          onClick={handleOpen}
          endIcon={<Icon icon="eva:arrow-forward-outline" width={16} />}
        >
          Open Project
        </Button>

        {/* Menu */}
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

          {/* <MenuItem
            onClick={() => {
              onDuplicate(project.id);
              handleMenuClose();
            }}
          >
            <Icon icon="eva:copy-outline" width={20} style={{ marginRight: 8 }} />
            Duplicate
          </MenuItem> */}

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
      </CardContent>
    </Card>
  );
}
