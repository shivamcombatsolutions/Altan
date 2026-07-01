import { MouseEvent, ReactNode, useState } from 'react';
import {
  Box,
  IconButton,
  Popover,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Icon } from '@iconify/react';

type ExpandableInfoPanelProps = {
  title: string;
  summary?: string;
  children: ReactNode;
  defaultExpanded?: boolean;
};

export default function ExpandableInfoPanel({
  title,
  summary,
  children,
}: ExpandableInfoPanelProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const handleOpen = (event: MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);

  return (
    <>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
      >
        <Stack direction="row" spacing={0.5} alignItems="center">
          <Tooltip title="View guide">
            <IconButton
              size="small"
              color="primary"
              onClick={handleOpen}
              sx={{
                border: '1px solid',
                borderColor: open ? 'primary.main' : 'divider',
              }}
            >
              <Icon icon="eva:info-outline" width={18} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        PaperProps={{
          sx: {
            mt: 1,
            width: 'min(480px, calc(100vw - 32px))',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'primary.light',
            boxShadow: (theme) => theme.shadows[8],
          },
        }}
      >
        <Box sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: 'primary.lighter',
                  color: 'primary.main',
                  flexShrink: 0,
                }}
              >
                <Icon icon="eva:info-outline" width={18} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" fontWeight={700}>
                  {title}
                </Typography>
                {summary && (
                  <Typography variant="body2" color="text.secondary">
                    {summary}
                  </Typography>
                )}
              </Box>
            </Stack>

            <Box>{children}</Box>
          </Stack>
        </Box>
      </Popover>
    </>
  );
}
