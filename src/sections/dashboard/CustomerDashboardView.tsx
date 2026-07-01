import { useState, useEffect, useCallback } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  InputAdornment,
  Skeleton,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  Link,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router';
import { getProjects, deleteProject } from '../../api/projects';
import { useAppData } from '../../context/DataContext';
import { paths } from '../../routes/paths';

// ----------------------------------------------------------------------

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  created:   { bg: '#e8f0fe', color: '#1a47b8' },
  approved:  { bg: '#e6f9f0', color: '#0d8a4e' },
  submitted: { bg: '#f3e8ff', color: '#7c3aed' },
  draft:     { bg: '#f2f2f2', color: '#555' },
  active:    { bg: '#e6f9f0', color: '#0d8a4e' },
  completed: { bg: '#e8f4fd', color: '#0b6ea8' },
  delayed:   { bg: '#fdecea', color: '#c0392b' },
};

function StatusBadge({ status }: { status: string }) {
  const key = status?.toLowerCase() ?? 'created';
  const style = STATUS_STYLE[key] ?? STATUS_STYLE.created;
  return (
    <Box sx={{ display: 'inline-block', px: 1.8, py: 0.4, borderRadius: 5, bgcolor: style.bg, color: style.color, fontSize: '0.78rem', fontWeight: 600 }}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase() : 'Created'}
    </Box>
  );
}

function Sparkline({ color, points }: { color: string; points: number[] }) {
  const w = 100; const h = 40;
  const max = Math.max(...points); const min = Math.min(...points);
  const range = max - min || 1;
  const xs = points.map((_, i) => (i / (points.length - 1)) * w);
  const ys = points.map(v => h - ((v - min) / range) * (h - 6) - 3);
  const d = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
      <path d={d} stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const SPARKLINES: Record<string, number[]> = {
  total:     [4, 8, 6, 12, 10, 16, 14, 20, 18, 28],
  draft:     [2, 4, 6, 5, 8, 7, 9, 7, 8, 7],
  submitted: [1, 2, 3, 2, 4, 3, 5, 4, 5, 5],
  approved:  [2, 4, 5, 7, 9, 10, 12, 13, 15, 16],
};

function StatCard({ icon, iconColor, label, value, subtitle, sparkColor, sparkKey, loading }: any) {
  return (
    <Card sx={{ flex: 1, minWidth: 160, p: 2.5, borderRadius: 3, boxShadow: '0 1px 8px rgba(0,0,0,0.07)', display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Box display="flex" alignItems="flex-start" justifyContent="space-between">
        <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: `${iconColor}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon icon={icon} width={22} color={iconColor} />
        </Box>
        <Sparkline color={sparkColor} points={SPARKLINES[sparkKey]} />
      </Box>
      <Box mt={0.5}>
        <Typography variant="caption" color="text.disabled" fontWeight={600} letterSpacing="0.04em">{label}</Typography>
        <Box display="flex" alignItems="baseline" gap={1} mt={0.3}>
          {loading ? (
            <Skeleton variant="text" width={50} height={38} />
          ) : (
            <Typography variant="h4" fontWeight={900} color="text.primary" lineHeight={1}>{value ?? 0}</Typography>
          )}
          <Typography variant="caption" color="text.disabled" fontWeight={500}>{subtitle}</Typography>
        </Box>
      </Box>
    </Card>
  );
}

// ----------------------------------------------------------------------

const PER_PAGE = 8;

export default function CustomerDashboardView() {
  const navigate = useNavigate();
  const { updateData } = useAppData();

  const [projects, setProjects]         = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [totalCount, setTotalCount]         = useState(0);
  const [draftCount, setDraftCount]         = useState(0);
  const [submittedCount, setSubmittedCount] = useState(0);
  const [approvedCount, setApprovedCount]   = useState(0);
  const [apiTotal, setApiTotal]             = useState(0);
  const [search, setSearch]             = useState('');
  const [page, setPage]                 = useState(0);

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; projectId: string | null }>({ open: false, projectId: null });
  const [snackbar, setSnackbar]         = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  // Stat counts
  useEffect(() => {
    (async () => {
      setStatsLoading(true);
      try {
        const [draftRes, subRes, approvedRes] = await Promise.all([
          getProjects({ page: 1, per_page: 1, status: 'Draft' }),
          getProjects({ page: 1, per_page: 1, status: 'Submitted' }),
          getProjects({ page: 1, per_page: 1, status: 'Completed' }),
        ]);
        const extractTotal = (res: any) =>
          res?.pagination?.total ?? res?.meta?.total ?? res?.total ?? 0;
        setDraftCount(extractTotal(draftRes));
        setSubmittedCount(extractTotal(subRes));
        setApprovedCount(extractTotal(approvedRes));
      } catch (e) {
        console.error(e);
      } finally {
        setStatsLoading(false);
      }
    })();
  }, []);

  // Paginated list
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProjects({ page: page + 1, per_page: PER_PAGE });
      const list = Array.isArray(res) ? res : (res?.data ?? []);
      setProjects(list);
      const total = res?.pagination?.total ?? res?.meta?.total ?? res?.total ?? list.length;
      setApiTotal(total);
      if (page === 0) setTotalCount(total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  // Client-side search on current page only
  const displayed = search
    ? projects.filter(p => p.project_name?.toLowerCase().includes(search.toLowerCase()))
    : projects;

  const handleOpenProject = (p: any) => {
    updateData({
      projectId: p.id,
      projectName: p.project_name,
      calculationType: p.calculator_type || '',
      moduleType: p.product_type
        ? p.product_type.charAt(0).toUpperCase() + p.product_type.slice(1)
        : '',
    });
    if (p.volume_known) {
      if (p.product_type?.toLowerCase() === 'atlancube') { navigate(paths.engineering.design3D(p.id)); return; }
      if (p.product_type?.toLowerCase() === 'megavault') { navigate(paths.engineering.tankDesign(p.id)); return; }
    }
    navigate(paths.engineering.stormEvent(p.id));
  };

  const handleDelete = async () => {
    if (!deleteDialog.projectId) return;
    try {
      await deleteProject(deleteDialog.projectId);
      setDeleteDialog({ open: false, projectId: null });
      setSnackbar({ open: true, message: 'Project deleted successfully.', severity: 'success' });
      fetchProjects();
    } catch {
      setSnackbar({ open: true, message: 'Failed to delete project.', severity: 'error' });
    }
  };

  const totalPages = Math.ceil(apiTotal / PER_PAGE);

  return (
    <Stack spacing={3}>
      {/* Header */}
      <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1.5}>
        <Box>
          <Typography variant="h5" fontWeight={800} color="text.primary" fontSize={{ xs: '1.2rem', sm: '1.5rem' }}>Dashboard</Typography>
          <Box display="flex" alignItems="center" gap={0.5} mt={0.3}>
            <Link href="/" underline="hover" sx={{ fontSize: '0.78rem', color: 'text.secondary' }}>Home</Link>
            <Icon icon="mdi:chevron-right" width={14} color="#aaa" />
            <Typography variant="caption" color="text.disabled" fontWeight={600} letterSpacing="0.05em">Dashboard</Typography>
          </Box>
        </Box>
        <Button
          variant="contained"
          size="large"
          startIcon={<Icon icon="eva:plus-outline" width={20} />}
          onClick={() => navigate(paths.projectCreation.calculatorSelection, { state: { resetCreateFlow: true } })}
          sx={{ display: 'flex' }}
        >
          New Project
        </Button>
      </Box>

      {/* Stat Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: { xs: 1.5, md: 2.5 } }}>
        <StatCard icon="mdi:folder-open-outline"   iconColor="#4a90d9" label="Total Projects"     value={totalCount}     subtitle="All time"             sparkColor="#4a90d9" sparkKey="total"     loading={statsLoading} />
        <StatCard icon="mdi:file-document-outline" iconColor="#f39c12" label="Draft Projects"     value={draftCount}     subtitle="Not yet submitted"    sparkColor="#f39c12" sparkKey="draft"     loading={statsLoading} />
        <StatCard icon="mdi:alert-circle-outline"  iconColor="#7c3aed" label="Submitted Projects" value={submittedCount} subtitle="Awaiting approval"    sparkColor="#7c3aed" sparkKey="submitted" loading={statsLoading} />
        <StatCard icon="mdi:check-circle-outline"  iconColor="#27ae60" label="Approved Projects"  value={approvedCount}  subtitle="Completed & approved" sparkColor="#27ae60" sparkKey="approved"  loading={statsLoading} />
      </Box>

      {/* Projects Table */}
      <Card sx={{ borderRadius: 3, boxShadow: '0 1px 8px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
        {/* Toolbar */}
        <Box display="flex" alignItems="center" justifyContent="space-between" px={3} py={2} borderBottom="1px solid #f0f0f0" flexWrap="wrap" gap={1.5}>
          <Typography variant="h6" fontWeight={800}>My Projects</Typography>
          <TextField
            size="small"
            placeholder="Search projects..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><Icon icon="mdi:magnify" width={18} color="#aaa" /></InputAdornment> }}
            sx={{ width: { xs: 160, sm: 220 }, '& .MuiOutlinedInput-root': { borderRadius: 2, fontSize: '0.85rem' } }}
          />
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#fafafa' }}>
                <TableCell sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.disabled', letterSpacing: '0.06em', textTransform: 'uppercase', py: 1.5 }}>
                  Project Name
                </TableCell>
                <TableCell sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.disabled', letterSpacing: '0.06em', textTransform: 'uppercase', py: 1.5 }}>
                  Status
                </TableCell>
                <TableCell sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.disabled', letterSpacing: '0.06em', textTransform: 'uppercase', py: 1.5 }}>
                  Created Date
                </TableCell>
                <TableCell sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.disabled', letterSpacing: '0.06em', textTransform: 'uppercase', py: 1.5, width: 120 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                [1,2,3,4,5].map(i => (
                  <TableRow key={i}>
                    {[1,2,3,4].map(j => <TableCell key={j}><Skeleton variant="text" /></TableCell>)}
                  </TableRow>
                ))
              ) : displayed.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 5, color: 'text.disabled' }}>No projects found</TableCell>
                </TableRow>
              ) : (
                displayed.map(p => (
                  <TableRow
                    key={p.id}
                    hover
                    sx={{ '&:last-child td': { borderBottom: 0 }, cursor: 'pointer' }}
                    onClick={() => handleOpenProject(p)}
                  >
                    <TableCell sx={{ fontWeight: 600, fontSize: '0.875rem', py: 2 }}>{p.project_name}</TableCell>
                    <TableCell sx={{ py: 2 }}><StatusBadge status={p.status} /></TableCell>
                    <TableCell sx={{ color: 'text.secondary', fontSize: '0.85rem', py: 2 }}>
                      {p.created_at ? new Date(p.created_at).toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </TableCell>
                    <TableCell sx={{ py: 2 }} onClick={e => e.stopPropagation()}>
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="View Report" arrow>
                          <IconButton
                            size="small"
                            onClick={() => navigate(paths.engineering.reports(p.id))}
                            sx={{ color: 'text.secondary', '&:hover': { color: '#1a47b8', bgcolor: '#e8f0fe' } }}
                          >
                            <Icon icon="mdi:file-chart-outline" width={18} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Action Logs" arrow>
                          <IconButton
                            size="small"
                            onClick={() => navigate(`${paths.dashboard.management.projects.root}/${p.id}`)}
                            sx={{ color: 'text.secondary', '&:hover': { color: '#7c3aed', bgcolor: '#f3e8ff' } }}
                          >
                            <Icon icon="mdi:clipboard-text-clock-outline" width={18} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Project" arrow>
                          <IconButton
                            size="small"
                            onClick={() => setDeleteDialog({ open: true, projectId: p.id })}
                            sx={{ color: 'text.secondary', '&:hover': { color: '#c0392b', bgcolor: '#fdecea' } }}
                          >
                            <Icon icon="mdi:trash-can-outline" width={18} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        {apiTotal > 0 && (
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center"
            justifyContent="space-between" sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}
              sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Showing {page * PER_PAGE + 1}–{Math.min((page + 1) * PER_PAGE, apiTotal)} of {apiTotal} projects
            </Typography>
            <Stack direction="row" spacing={0.75} alignItems="center">
              <IconButton size="small" disabled={page === 0} onClick={() => setPage(p => p - 1)}
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, width: 32, height: 32 }}>
                <Icon icon="mdi:chevron-left" width={18} />
              </IconButton>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i).map(i => (
                <Button key={i} size="small"
                  variant={i === page ? 'contained' : 'outlined'}
                  color={i === page ? 'primary' : 'inherit'}
                  onClick={() => setPage(i)}
                  sx={{ minWidth: 36, width: 36, height: 32, fontSize: '0.78rem', fontWeight: 700,
                    borderColor: i === page ? 'primary.main' : 'divider', px: 0 }}>
                  {i + 1}
                </Button>
              ))}
              {totalPages > 5 && <Typography variant="caption" color="text.secondary">…</Typography>}
              <IconButton size="small" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, width: 32, height: 32 }}>
                <Icon icon="mdi:chevron-right" width={18} />
              </IconButton>
            </Stack>
          </Stack>
        )}
      </Card>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, projectId: null })} maxWidth="sm" fullWidth>
        <DialogTitle>Delete Project</DialogTitle>
        <DialogContent>
          <DialogContentText>Are you sure you want to delete this project? This action cannot be undone.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, projectId: null })}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar open={snackbar.open} autoHideDuration={4000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert severity={snackbar.severity} variant="filled" onClose={() => setSnackbar(s => ({ ...s, open: false }))} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
