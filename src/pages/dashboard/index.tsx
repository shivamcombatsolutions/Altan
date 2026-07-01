// import { useState, useEffect, useCallback } from 'react';
// import { Helmet } from 'react-helmet-async';
// import { useAuthContext } from '../../auth/hooks/useAuthContext';
// import CustomerDashboardView from '../../sections/dashboard/CustomerDashboardView';
// import { getIfdRegions } from '../../api/ifd';
// import {
//   Box,
//   Typography,
//   Stack,
//   Card,
//   TextField,
//   InputAdornment,
//   MenuItem,
//   Select,
//   FormControl,
//   Button,
//   Chip,
//   IconButton,
//   Menu,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   TablePagination,
//   Skeleton,
//   Link,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogContentText,
//   DialogActions,
// } from '@mui/material';
// import { Icon } from '@iconify/react';
// import { useNavigate } from 'react-router';
// import { getProjects, deleteProject } from '../../api/projects';
// import { useAppData } from '../../context/DataContext';
// import { paths } from '../../routes/paths';

// // ----------------------------------------------------------------------

// const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
//   created:    { bg: '#e8f0fe', color: '#1a47b8' },
//   active:     { bg: '#e6f9f0', color: '#0d8a4e' },
//   submitted:  { bg: '#e8f0fe', color: '#1a47b8' },
//   draft:      { bg: '#f0f0f0', color: '#555' },
//   completed:  { bg: '#e8f4fd', color: '#0b6ea8' },
//   delayed:    { bg: '#fdecea', color: '#c0392b' },
// };

// function StatusChip({ status }: { status: string }) {
//   const key = status?.toLowerCase() ?? 'created';
//   const style = STATUS_COLORS[key] ?? STATUS_COLORS.created;
//   return (
//     <Box sx={{ display: 'inline-block', px: 1.5, py: 0.3, borderRadius: 1, bgcolor: style.bg, color: style.color, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
//       {status || 'Created'}
//     </Box>
//   );
// }

// function MiniBarChart({ color }: { color: string }) {
//   const heights = [30, 50, 40, 70, 55, 80, 65];
//   return (
//     <Box display="flex" alignItems="flex-end" gap="2px" height={32}>
//       {heights.map((h, i) => (
//         <Box key={i} sx={{ width: 6, height: `${h}%`, bgcolor: color, borderRadius: '2px 2px 0 0', opacity: 0.7 + i * 0.04 }} />
//       ))}
//     </Box>
//   );
// }

// function StatCard({ icon, iconBg, label, value, loading, chartColor }: any) {
//   return (
//     <Card sx={{ flex: '1 1 160px', minWidth: 0, p: 1.5, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
//       <Box display="flex" alignItems="flex-start" justifyContent="space-between">
//         <Box>
//           <Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1 }}>
//             <Icon icon={icon} width={20} color="#fff" />
//           </Box>
//           <Typography variant="caption" fontWeight={700} color="text.disabled" letterSpacing="0.06em" textTransform="uppercase">
//             {label}
//           </Typography>
//           <Box mt={0.5}>
//             {loading ? (
//               <Skeleton variant="text" width={60} height={40} />
//             ) : (
//               <Typography variant="h6" fontWeight={700} color="text.primary" fontSize="1.25rem">{value ?? 0}</Typography>
//             )}
//           </Box>
//         </Box>
//         <MiniBarChart color={chartColor} />
//       </Box>
//     </Card>
//   );
// }

// // ----------------------------------------------------------------------

// function StaffDashboard() {
//   const navigate = useNavigate();
//   const { updateData } = useAppData();

//   const [projects, setProjects]         = useState<any[]>([]);
//   const [loading, setLoading]           = useState(true);
//   const [statsLoading, setStatsLoading] = useState(true);
//   const [totalCount, setTotalCount]     = useState(0);
//   const [activeCount, setActiveCount]   = useState(0);
//   const [draftCount, setDraftCount]     = useState(0);
//   const [completedCount, setCompletedCount] = useState(0);
//   const [totalPages, setTotalPages]     = useState(0);

//   const [statusFilter, setStatusFilter] = useState('');
//   const [search, setSearch]             = useState('');
//   const [page, setPage]                 = useState(0); // 0-indexed (MUI), API is 1-indexed
//   const rowsPerPage                     = 8;

//   const [menuAnchor, setMenuAnchor]   = useState<null | HTMLElement>(null);
//   const [menuProject, setMenuProject] = useState<any>(null);
//   const [csvLoading, setCsvLoading]   = useState(false);
//   const [viewMode, setViewMode]       = useState<'list' | 'grid'>('list');
//   const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; projectId: string | null }>({ open: false, projectId: null });

//   // Filter UI state (no API yet — UI only for engineer/region/date)
//   const [engineerFilter, setEngineerFilter] = useState('');
//   const [regionFilter, setRegionFilter]     = useState('');
//   const [dateFrom, setDateFrom]             = useState('');
//   const [dateTo, setDateTo]                 = useState('');

//   // Fetch stat counts — one call gives us total; status-specific calls for draft/completed
//   useEffect(() => {
//     (async () => {
//       setStatsLoading(true);
//       try {
//         const [allRes, draftRes, completedRes] = await Promise.all([
//           getProjects({ page: 1, per_page: 1 }),
//           getProjects({ page: 1, per_page: 1, status: 'Draft' }),
//           getProjects({ page: 1, per_page: 1, status: 'Completed' }),
//         ]);
//         const total = allRes?.pagination?.total ?? 0;
//         setTotalCount(total);
//         setActiveCount(total); // active = same as total (all projects are active/created)
//         setDraftCount(draftRes?.pagination?.total ?? 0);
//         setCompletedCount(completedRes?.pagination?.total ?? 0);
//       } catch (e) {
//         console.error('Stats fetch error:', e);
//       } finally {
//         setStatsLoading(false);
//       }
//     })();
//   }, []);

//   // Fetch projects list (re-runs on page or filter change)
//   const fetchProjects = useCallback(async () => {
//     setLoading(true);
//     try {
//       const params: any = { page: page + 1, per_page: rowsPerPage };
//       if (statusFilter) params.status = statusFilter;
//       const res = await getProjects(params);
//       const list = Array.isArray(res) ? res : (res?.data ?? []);
//       setProjects(list);
//       const paginationTotal = res?.pagination?.total ?? list.length;
//       setTotalPages(paginationTotal);
//       // Update total/active counts from first unfiltered page fetch
//       if (!statusFilter && page === 0) {
//         setTotalCount(paginationTotal);
//         setActiveCount(paginationTotal);
//         setStatsLoading(false);
//       }
//     } catch (e) {
//       console.error('Projects fetch error:', e);
//     } finally {
//       setLoading(false);
//     }
//   }, [page, statusFilter]);

//   useEffect(() => {
//     fetchProjects();
//   }, [fetchProjects]);

//   const handleOpenProject = (p: any) => {
//     updateData({
//       projectId: p.id,
//       moduleType: p.product_type,
//       projectName: p.project_name,
//       projectLocation: p.project_address,
//       siteAddress: p.project_address,
//       rainfallLocation: p.rainfall_location_id,
//       calculationType: p.calculator_type,
//       systemType: p.calculator_type === 'Infiltration' ? 'Infiltration' : 'Detention',
//       knowsVolume: p.volume_known === true ? 'yes' : 'no',
//     });

//     if (p.volume_known) {
//       if (p.product_type?.toLowerCase() === 'atlancube') {
//         navigate(paths.engineering.design3D(p.id));
//         return;
//       } else if (p.product_type?.toLowerCase() === 'megavault') {
//         navigate(paths.engineering.tankDesign(p.id));
//         return;
//       }
//     }
//     navigate(paths.engineering.stormEvent(p.id));
//   };

//   const handleEdit = (p: any) => {
//     localStorage.setItem('atlan_current_project', JSON.stringify({
//       id: p.id, name: p.project_name, location: p.project_address,
//       rainfallLocation: p.rainfall_location_id, calculatorType: p.calculator_type,
//       knownVolume: p.volume_known, moduleType: p.product_type,
//       createdAt: p.created_at, lastModified: p.updated_at, status: p.status,
//     }));
//     localStorage.setItem('valueknownn', String(p.volume_known));
//     localStorage.setItem('CurrentProjectName', String(p.project_name));
//     navigate(paths.projectCreation.projectSetup);
//   };

//   const handleDeleteConfirm = async () => {
//     if (!deleteDialog.projectId) return;
//     try {
//       await deleteProject(deleteDialog.projectId);
//       setDeleteDialog({ open: false, projectId: null });
//       fetchProjects();
//     } catch (e) {
//       console.error('Delete error:', e);
//     }
//   };

//   // Client-side search within current page results
//   const displayed = search
//     ? projects.filter(p =>
//         p.project_name?.toLowerCase().includes(search.toLowerCase()) ||
//         p.client_name?.toLowerCase().includes(search.toLowerCase())
//       )
//     : projects;

//   // Export CSV — fetches ALL pages without pagination limit
//   const handleExportCSV = async () => {
//     setCsvLoading(true);
//     try {
//       const params: any = { page: 1, per_page: 9999 };
//       if (statusFilter) params.status = statusFilter;
//       const res = await getProjects(params);
//       const all: any[] = Array.isArray(res) ? res : (res?.data ?? []);

//       const headers = ['Project Name', 'Client', 'Product Type', 'Calculator Type', 'Status', 'Address', 'Created At', 'Updated At'];
//       const rows = all.map(p => [
//         p.project_name ?? '',
//         p.client_name ?? '',
//         p.product_type ?? '',
//         p.calculator_type ?? '',
//         p.status ?? '',
//         p.project_address ?? '',
//         p.created_at ? new Date(p.created_at).toLocaleDateString('en-AU') : '',
//         p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-AU') : '',
//       ]);

//       const csvContent = [headers, ...rows]
//         .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
//         .join('\n');

//       const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
//       const url  = URL.createObjectURL(blob);
//       const link = document.createElement('a');
//       link.href     = url;
//       link.download = `projects_${new Date().toISOString().slice(0, 10)}.csv`;
//       link.click();
//       URL.revokeObjectURL(url);
//     } catch (e) {
//       console.error('CSV export error:', e);
//     } finally {
//       setCsvLoading(false);
//     }
//   };

//   return (
//     <>
//       <Stack spacing={3}>
//         {/* Header */}
//         <Box display="flex" alignItems="center" justifyContent="space-between">
//           <Box>
//             <Typography variant="h4" fontWeight={800} color="text.primary">Dashboard</Typography>
//             <Box display="flex" alignItems="center" gap={0.5} mt={0.3}>
//               <Link href="/" underline="hover" sx={{ fontSize: '0.78rem', color: 'text.secondary' }}>Home</Link>
//               <Icon icon="mdi:chevron-right" width={14} color="#aaa" />
//               <Typography variant="caption" color="text.disabled" fontWeight={600} letterSpacing="0.05em" textTransform="uppercase">Dashboard Overview</Typography>
//             </Box>
//           </Box>
//           <Button
//             variant="contained"
//             startIcon={<Icon icon="mdi:plus" />}
//             onClick={() => navigate(paths.projectCreation.calculatorSelection)}
//             sx={{ bgcolor: '#1a47b8', borderRadius: 2, fontWeight: 700, textTransform: 'none', px: 2.5, '&:hover': { bgcolor: '#0d35a0' } }}
//           >
//             New Project
//           </Button>
//         </Box>

//         {/* Stats Cards */}
//         <Box display="flex" gap={2.5} flexWrap="wrap">
//           <StatCard icon="mdi:folder-outline"       iconBg="#4a90d9" label="Total Projects"   value={totalCount}     loading={statsLoading} chartColor="#4a90d9" />
//           <StatCard icon="mdi:check-circle-outline" iconBg="#27ae60" label="Active Projects"  value={activeCount}    loading={statsLoading} chartColor="#27ae60" />
//           <StatCard icon="mdi:file-outline"         iconBg="#f39c12" label="Draft Projects"   value={draftCount}     loading={statsLoading} chartColor="#f39c12" />
//           <StatCard icon="mdi:check-all"            iconBg="#9b59b6" label="Completed"        value={completedCount} loading={statsLoading} chartColor="#9b59b6" />
//         </Box>

//         {/* Filters */}
//         <Card sx={{ px: 2.5, py: 2, borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
//           <Box display="flex" gap={2} alignItems="flex-end" flexWrap="nowrap" overflow="auto">

//             {/* Engineer */}
//             <Box>
//               <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>Engineer</Typography>
//               <FormControl size="small">
//                 <Select
//                   value={engineerFilter}
//                   onChange={e => setEngineerFilter(e.target.value)}
//                   displayEmpty
//                   sx={{ minWidth: 148, borderRadius: 1.5, fontSize: '0.85rem', bgcolor: '#fff' }}
//                 >
//                   <MenuItem value="">All Engineers</MenuItem>
//                   <MenuItem value="__soon" disabled sx={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'text.disabled' }}>Coming soon</MenuItem>
//                 </Select>
//               </FormControl>
//             </Box>

//             {/* Region */}
//             <Box>
//               <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>Region</Typography>
//               <FormControl size="small">
//                 <Select
//                   value={regionFilter}
//                   onChange={e => setRegionFilter(e.target.value)}
//                   displayEmpty
//                   sx={{ minWidth: 148, borderRadius: 1.5, fontSize: '0.85rem', bgcolor: '#fff' }}
//                 >
//                   <MenuItem value="">All Regions</MenuItem>
//                   <MenuItem value="__soon" disabled sx={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'text.disabled' }}>Coming soon</MenuItem>
//                 </Select>
//               </FormControl>
//             </Box>

//             {/* Status */}
//             <Box>
//               <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>Status</Typography>
//               <FormControl size="small">
//                 <Select
//                   value={statusFilter}
//                   onChange={e => { setStatusFilter(e.target.value); setPage(0); }}
//                   displayEmpty
//                   sx={{ minWidth: 148, borderRadius: 1.5, fontSize: '0.85rem', bgcolor: '#fff' }}
//                 >
//                   <MenuItem value="">All Statuses</MenuItem>
//                   <MenuItem value="Created">Created</MenuItem>
//                   <MenuItem value="Active">Active</MenuItem>
//                   <MenuItem value="Draft">Draft</MenuItem>
//                   <MenuItem value="Submitted">Submitted</MenuItem>
//                   <MenuItem value="Completed">Completed</MenuItem>
//                   <MenuItem value="Delayed">Delayed</MenuItem>
//                 </Select>
//               </FormControl>
//             </Box>

//             {/* Date Range — single combined field */}
//             <Box>
//               <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>Date Range</Typography>
//               <Box
//                 sx={{
//                   display: 'flex',
//                   alignItems: 'center',
//                   border: '1px solid',
//                   borderColor: 'rgba(0,0,0,0.23)',
//                   borderRadius: 1.5,
//                   px: 1.2,
//                   height: 40,
//                   gap: 0.8,
//                   bgcolor: '#fff',
//                   '&:focus-within': { borderColor: 'primary.main', borderWidth: '2px' },
//                   minWidth: 190,
//                 }}
//               >
//                 <Icon icon="mdi:calendar-outline" width={17} color="#9a9a9a" />
//                 <input
//                   type="date"
//                   value={dateFrom}
//                   onChange={e => setDateFrom(e.target.value)}
//                   max={dateTo || undefined}
//                   style={{
//                     border: 'none', outline: 'none', fontSize: '0.82rem',
//                     color: dateFrom ? '#1a1a1a' : '#9a9a9a',
//                     width: 94, background: 'transparent', cursor: 'pointer',
//                   }}
//                 />
//                 <Typography sx={{ fontSize: '0.78rem', color: '#bbb', userSelect: 'none' }}>–</Typography>
//                 <input
//                   type="date"
//                   value={dateTo}
//                   onChange={e => setDateTo(e.target.value)}
//                   min={dateFrom || undefined}
//                   style={{
//                     border: 'none', outline: 'none', fontSize: '0.82rem',
//                     color: dateTo ? '#1a1a1a' : '#9a9a9a',
//                     width: 94, background: 'transparent', cursor: 'pointer',
//                   }}
//                 />
//                 {(dateFrom || dateTo) && (
//                   <IconButton size="small" onClick={() => { setDateFrom(''); setDateTo(''); }} sx={{ p: 0.2, ml: 0.3 }}>
//                     <Icon icon="mdi:close" width={14} color="#bbb" />
//                   </IconButton>
//                 )}
//               </Box>
//             </Box>

//             {/* Search */}
//             <Box sx={{ flex: 1, minWidth: 160 }}>
//               <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>&nbsp;</Typography>
//               <TextField
//                 size="small"
//                 placeholder="Search projects..."
//                 value={search}
//                 onChange={e => setSearch(e.target.value)}
//                 fullWidth
//                 InputProps={{
//                   startAdornment: <InputAdornment position="start"><Icon icon="mdi:magnify" width={18} color="#bbb" /></InputAdornment>,
//                 }}
//                 sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, fontSize: '0.85rem', bgcolor: '#fff' } }}
//               />
//             </Box>
//           </Box>
//         </Card>

//         {/* Projects Table */}
//         <Card sx={{ borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
//           {/* Table / Grid header */}
//           <Box display="flex" alignItems="center" justifyContent="space-between" px={3} py={2} borderBottom="1px solid #f0f0f0">
//             <Box display="flex" alignItems="center" gap={1.5}>
//               <Typography variant="h6" fontWeight={800}>Projects</Typography>
//               <Chip label={`${totalPages} Total`} size="small" sx={{ bgcolor: '#f0f0f0', fontWeight: 600, fontSize: '0.75rem' }} />
//             </Box>

//             {/* View toggle */}
//             <Box display="flex" alignItems="center" gap={0.5} sx={{ border: '1px solid #e0e0e0', borderRadius: 1.5, p: 0.4 }}>
//               <IconButton
//                 size="small"
//                 onClick={() => setViewMode('list')}
//                 sx={{
//                   borderRadius: 1,
//                   px: 1,
//                   bgcolor: viewMode === 'list' ? '#1a47b8' : 'transparent',
//                   color: viewMode === 'list' ? '#fff' : 'text.secondary',
//                   '&:hover': { bgcolor: viewMode === 'list' ? '#0d35a0' : 'action.hover' },
//                 }}
//               >
//                 <Icon icon="mdi:format-list-bulleted" width={18} />
//               </IconButton>
//               <IconButton
//                 size="small"
//                 onClick={() => setViewMode('grid')}
//                 sx={{
//                   borderRadius: 1,
//                   px: 1,
//                   bgcolor: viewMode === 'grid' ? '#1a47b8' : 'transparent',
//                   color: viewMode === 'grid' ? '#fff' : 'text.secondary',
//                   '&:hover': { bgcolor: viewMode === 'grid' ? '#0d35a0' : 'action.hover' },
//                 }}
//               >
//                 <Icon icon="mdi:view-grid-outline" width={18} />
//               </IconButton>
//             </Box>
//           </Box>

//           {/* LIST VIEW */}
//           {viewMode === 'list' && (
//             <>
//               <TableContainer>
//                 <Table>
//                   <TableHead>
//                     <TableRow sx={{ bgcolor: '#fafafa' }}>
//                       {['Project Name', 'Client', 'Product Type', 'Calculator', 'Status', 'Updated'].map(col => (
//                         <TableCell key={col} sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.disabled', letterSpacing: '0.06em', textTransform: 'uppercase', py: 1.5 }}>
//                           {col}
//                         </TableCell>
//                       ))}
//                       <TableCell />
//                     </TableRow>
//                   </TableHead>
//                   <TableBody>
//                     {loading ? (
//                       [1,2,3,4,5].map(i => (
//                         <TableRow key={i}>
//                           {[1,2,3,4,5,6,7].map(j => <TableCell key={j}><Skeleton variant="text" /></TableCell>)}
//                         </TableRow>
//                       ))
//                     ) : displayed.length === 0 ? (
//                       <TableRow>
//                         <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.disabled' }}>No projects found</TableCell>
//                       </TableRow>
//                     ) : displayed.map(p => (
//                       <TableRow key={p.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
//                         <TableCell sx={{ fontWeight: 700, fontSize: '0.875rem' }}>
//                         <Typography
//                           component="span"
//                           fontWeight={700}
//                           fontSize="0.875rem"
//                           onClick={() => handleOpenProject(p)}
//                           sx={{ cursor: 'pointer', '&:hover': { color: '#1a47b8', textDecoration: 'underline' } }}
//                         >
//                           {p.project_name}
//                         </Typography>
//                       </TableCell>
//                         <TableCell sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>{p.client_name || '—'}</TableCell>
//                         <TableCell sx={{ fontSize: '0.85rem', textTransform: 'capitalize' }}>{p.product_type || '—'}</TableCell>
//                         <TableCell sx={{ fontSize: '0.85rem' }}>{p.calculator_type || '—'}</TableCell>
//                         <TableCell><StatusChip status={p.status} /></TableCell>
//                         <TableCell sx={{ color: 'text.secondary', fontSize: '0.82rem' }}>
//                           {p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
//                         </TableCell>
//                         <TableCell align="right">
//                           <IconButton size="small" onClick={e => { setMenuAnchor(e.currentTarget); setMenuProject(p); }}>
//                             <Icon icon="mdi:dots-vertical" width={18} />
//                           </IconButton>
//                         </TableCell>
//                       </TableRow>
//                     ))}
//                   </TableBody>
//                 </Table>
//               </TableContainer>

//               <TablePagination
//                 component="div"
//                 count={totalPages}
//                 page={page}
//                 rowsPerPage={rowsPerPage}
//                 rowsPerPageOptions={[8]}
//                 onPageChange={(_, p) => setPage(p)}
//                 labelDisplayedRows={({ from, to, count }) => `Showing ${from}–${to} of ${count} projects`}
//                 sx={{ borderTop: '1px solid #f0f0f0', fontSize: '0.8rem' }}
//               />
//             </>
//           )}

//           {/* GRID VIEW */}
//           {viewMode === 'grid' && (
//             <>
//               {loading ? (
//                 <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: 'repeat(auto-fill, minmax(240px, 1fr))' }} gap={2.5} p={3}>
//                   {[1,2,3,4,5,6].map(i => <Skeleton key={i} variant="rounded" height={160} sx={{ borderRadius: 2 }} />)}
//                 </Box>
//               ) : displayed.length === 0 ? (
//                 <Box py={6} textAlign="center" color="text.disabled">No projects found</Box>
//               ) : (
//                 <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: 'repeat(auto-fill, minmax(240px, 1fr))' }} gap={2.5} p={3}>
//                   {displayed.map(p => (
//                     <Card
//                       key={p.id}
//                       variant="outlined"
//                       onClick={() => handleOpenProject(p)}
//                       sx={{ p: 2.5, borderRadius: 2.5, cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.2s', '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.12)', transform: 'translateY(-2px)' } }}
//                     >
//                       {/* Card header */}
//                       <Box display="flex" alignItems="flex-start" justifyContent="space-between" mb={1.5}>
//                         <Box
//                           sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: '#e8f0fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
//                         >
//                           <Icon icon="mdi:folder-outline" width={20} color="#1a47b8" />
//                         </Box>
//                         <Box display="flex" alignItems="center" gap={0.5}>
//                           <StatusChip status={p.status} />
//                           <IconButton size="small" onClick={e => { e.stopPropagation(); setMenuAnchor(e.currentTarget); setMenuProject(p); }}>
//                             <Icon icon="mdi:dots-vertical" width={16} />
//                           </IconButton>
//                         </Box>
//                       </Box>

//                       <Typography fontWeight={700} fontSize="0.92rem" mb={0.4} noWrap title={p.project_name}>
//                         {p.project_name}
//                       </Typography>
//                       <Typography fontSize="0.8rem" color="text.secondary" mb={1.5} noWrap>
//                         {p.client_name || '—'}
//                       </Typography>

//                       <Box display="flex" gap={1} flexWrap="wrap" mb={1.5}>
//                         {p.product_type && (
//                           <Box sx={{ px: 1.2, py: 0.3, borderRadius: 1, bgcolor: '#f5f5f5', fontSize: '0.72rem', fontWeight: 600, color: '#555', textTransform: 'capitalize' }}>
//                             {p.product_type}
//                           </Box>
//                         )}
//                         {p.calculator_type && (
//                           <Box sx={{ px: 1.2, py: 0.3, borderRadius: 1, bgcolor: '#f5f5f5', fontSize: '0.72rem', fontWeight: 600, color: '#555' }}>
//                             {p.calculator_type}
//                           </Box>
//                         )}
//                       </Box>

//                       <Box display="flex" alignItems="center" gap={0.6}>
//                         <Icon icon="mdi:clock-outline" width={13} color="#bbb" />
//                         <Typography fontSize="0.75rem" color="text.disabled">
//                           {p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
//                         </Typography>
//                       </Box>
//                     </Card>
//                   ))}
//                 </Box>
//               )}

//               <TablePagination
//                 component="div"
//                 count={totalPages}
//                 page={page}
//                 rowsPerPage={rowsPerPage}
//                 rowsPerPageOptions={[8]}
//                 onPageChange={(_, p) => setPage(p)}
//                 labelDisplayedRows={({ from, to, count }) => `Showing ${from}–${to} of ${count} projects`}
//                 sx={{ borderTop: '1px solid #f0f0f0', fontSize: '0.8rem' }}
//               />
//             </>
//           )}
//         </Card>
//       </Stack>

//       {/* Row action menu */}
//       <Menu
//         anchorEl={menuAnchor}
//         open={Boolean(menuAnchor)}
//         onClose={() => setMenuAnchor(null)}
//         transformOrigin={{ horizontal: 'right', vertical: 'top' }}
//         anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
//       >
//         <MenuItem onClick={() => { handleEdit(menuProject); setMenuAnchor(null); }}>
//           <Icon icon="eva:edit-outline" width={18} style={{ marginRight: 8 }} />
//           Edit Project
//         </MenuItem>
//         <MenuItem
//           onClick={() => { setDeleteDialog({ open: true, projectId: menuProject?.id }); setMenuAnchor(null); }}
//           sx={{ color: 'error.main' }}
//         >
//           <Icon icon="eva:trash-2-outline" width={18} style={{ marginRight: 8 }} />
//           Delete Project
//         </MenuItem>
//       </Menu>

//       {/* Delete confirmation dialog */}
//       <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, projectId: null })} maxWidth="xs" fullWidth>
//         <DialogTitle fontWeight={700}>Delete Project</DialogTitle>
//         <DialogContent>
//           <DialogContentText>
//             Are you sure you want to delete this project? This action cannot be undone and all project data will be permanently removed.
//           </DialogContentText>
//         </DialogContent>
//         <DialogActions sx={{ px: 3, pb: 2 }}>
//           <Button onClick={() => setDeleteDialog({ open: false, projectId: null })}>Cancel</Button>
//           <Button onClick={handleDeleteConfirm} color="error" variant="contained">Delete</Button>
//         </DialogActions>
//       </Dialog>
//     </>
//   );
// }

// // ----------------------------------------------------------------------

// export default function DashboardPage() {
//   const { user } = useAuthContext();

//   return (
//     <>
//       <Helmet>
//         <title>Dashboard | Atlan Stormwater</title>
//       </Helmet>
//       {user?.role === 'customer' ? <CustomerDashboardView /> : <StaffDashboard />}
//     </>
//   );
// }





////new for filter


import { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuthContext } from '../../auth/hooks/useAuthContext';
import CustomerDashboardView from '../../sections/dashboard/CustomerDashboardView';
import { getIfdRegions } from '../../api/ifd';
import { getEngineers, EngineerItem } from '../../api/internalUsers';
import {
  Box,
  Typography,
  Stack,
  Card,
  TextField,
  InputAdornment,
  MenuItem,
  Select,
  FormControl,
  Button,
  Chip,
  IconButton,
  Menu,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Skeleton,
  Link,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router';
import { getProjects, deleteProject, GetProjectsParams } from '../../api/projects';
import { useAppData } from '../../context/DataContext';
import { paths } from '../../routes/paths';

// ----------------------------------------------------------------------

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  created:    { bg: '#e8f0fe', color: '#1a47b8' },
  active:     { bg: '#e6f9f0', color: '#0d8a4e' },
  submitted:  { bg: '#e8f0fe', color: '#1a47b8' },
  draft:      { bg: '#f0f0f0', color: '#555' },
  completed:  { bg: '#e8f4fd', color: '#0b6ea8' },
  delayed:    { bg: '#fdecea', color: '#c0392b' },
};

type IfdRegionOption = {
  id: string;
  name: string;
};

function StatusChip({ status }: { status: string }) {
  const key = status?.toLowerCase() ?? 'created';
  const style = STATUS_COLORS[key] ?? STATUS_COLORS.created;
  return (
    <Box sx={{ display: 'inline-block', px: 1.5, py: 0.3, borderRadius: 1, bgcolor: style.bg, color: style.color, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
      {status || 'Created'}
    </Box>
  );
}

function MiniBarChart({ color }: { color: string }) {
  const heights = [30, 50, 40, 70, 55, 80, 65];
  return (
    <Box display="flex" alignItems="flex-end" gap="2px" height={32}>
      {heights.map((h, i) => (
        <Box key={i} sx={{ width: 6, height: `${h}%`, bgcolor: color, borderRadius: '2px 2px 0 0', opacity: 0.7 + i * 0.04 }} />
      ))}
    </Box>
  );
}

function StatCard({ icon, iconBg, label, value, loading, chartColor }: any) {
  return (
    <Card sx={{ flex: '1 1 160px', minWidth: 0, p: 1.5, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
      <Box display="flex" alignItems="flex-start" justifyContent="space-between">
        <Box>
          <Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1 }}>
            <Icon icon={icon} width={20} color="#fff" />
          </Box>
          <Typography variant="caption" fontWeight={700} color="text.disabled" letterSpacing="0.06em" textTransform="uppercase">
            {label}
          </Typography>
          <Box mt={0.5}>
            {loading ? (
              <Skeleton variant="text" width={60} height={40} />
            ) : (
              <Typography variant="h6" fontWeight={700} color="text.primary" fontSize="1.25rem">{value ?? 0}</Typography>
            )}
          </Box>
        </Box>
        <MiniBarChart color={chartColor} />
      </Box>
    </Card>
  );
}

// ----------------------------------------------------------------------

function StaffDashboard() {
  const navigate = useNavigate();
  const { updateData } = useAppData();

  const [projects, setProjects]         = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [totalCount, setTotalCount]     = useState(0);
  const [activeCount, setActiveCount]   = useState(0);
  const [draftCount, setDraftCount]     = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [totalPages, setTotalPages]     = useState(0);

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch]             = useState('');
  const [page, setPage]                 = useState(0);
  const rowsPerPage                     = 8;

  const [menuAnchor, setMenuAnchor]   = useState<null | HTMLElement>(null);
  const [menuProject, setMenuProject] = useState<any>(null);
  const [csvLoading, setCsvLoading]   = useState(false);
  const [viewMode, setViewMode]       = useState<'list' | 'grid'>('list');
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; projectId: string | null }>({ open: false, projectId: null });

  const [engineerFilter, setEngineerFilter] = useState('');
  const [regionFilter, setRegionFilter]     = useState('');
  const [dateFrom, setDateFrom]             = useState('');
  const [dateTo, setDateTo]                 = useState('');
  const [engineerOptions, setEngineerOptions] = useState<EngineerItem[]>([]);

  const [ifdRegions, setIfdRegions]         = useState<IfdRegionOption[]>([]);
  const [regionsLoading, setRegionsLoading] = useState(false);

  const hasActiveListFilters = Boolean(statusFilter || regionFilter || dateFrom || dateTo);

  const buildFilterParams = useCallback((): Pick<GetProjectsParams, 'status' | 'ifd_region_id' | 'date_from' | 'date_to'> => {
    const params: Pick<GetProjectsParams, 'status' | 'ifd_region_id' | 'date_from' | 'date_to'> = {};
    if (statusFilter) params.status = statusFilter;
    if (regionFilter) params.ifd_region_id = regionFilter;
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    return params;
  }, [statusFilter, regionFilter, dateFrom, dateTo]);

  useEffect(() => {
    (async () => {
      setRegionsLoading(true);
      try {
        const allRegions: any[] = [];
        let currentPage = 1;
        let hasNext = true;
        while (hasNext) {
          const json = await getIfdRegions(currentPage);
          const regionArray = Array.isArray(json) ? json : (json?.data ?? json?.regions ?? []);
          allRegions.push(...regionArray);
          hasNext = json?.pagination?.has_next ?? false;
          currentPage += 1;
        }

        const mapped: IfdRegionOption[] = allRegions
          .map((region: any) => ({
            id: region.region_id,
            name: String(region.region_name ?? '').trim(),
          }))
          .filter((region: IfdRegionOption) => region.id && region.name)
          .sort((a: IfdRegionOption, b: IfdRegionOption) =>
            a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
          );

        setIfdRegions(mapped);
      } catch (e) {
        console.error('IFD regions fetch error:', e);
      } finally {
        setRegionsLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    getEngineers()
      .then(setEngineerOptions)
      .catch((err) => console.error('Failed to load engineers', err));
  }, []);

  useEffect(() => {
    (async () => {
      setStatsLoading(true);
      try {
        const [allRes, draftRes, completedRes] = await Promise.all([
          getProjects({ page: 1, per_page: 1 }),
          getProjects({ page: 1, per_page: 1, status: 'Draft' }),
          getProjects({ page: 1, per_page: 1, status: 'Completed' }),
        ]);
        const total = allRes?.pagination?.total ?? 0;
        setTotalCount(total);
        setActiveCount(total);
        setDraftCount(draftRes?.pagination?.total ?? 0);
        setCompletedCount(completedRes?.pagination?.total ?? 0);
      } catch (e) {
        console.error('Stats fetch error:', e);
      } finally {
        setStatsLoading(false);
      }
    })();
  }, []);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params: GetProjectsParams = {
        page: page + 1,
        per_page: rowsPerPage,
        ...buildFilterParams(),
      };

      const res = await getProjects(params);
      const list = Array.isArray(res) ? res : (res?.data ?? []);
      setProjects(list);
      const paginationTotal = res?.pagination?.total ?? list.length;
      setTotalPages(paginationTotal);

      if (!hasActiveListFilters && page === 0) {
        setTotalCount(paginationTotal);
        setActiveCount(paginationTotal);
        setStatsLoading(false);
      }
    } catch (e) {
      console.error('Projects fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [page, buildFilterParams, hasActiveListFilters]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleOpenProject = (p: any) => {
    updateData({
      projectId: p.id,
      moduleType: p.product_type,
      projectName: p.project_name,
      projectLocation: p.project_address,
      siteAddress: p.project_address,
      rainfallLocation: p.rainfall_location_id,
      calculationType: p.calculator_type,
      systemType: p.calculator_type === 'Infiltration' ? 'Infiltration' : 'Detention',
      knowsVolume: p.volume_known === true ? 'yes' : 'no',
    });

    if (p.volume_known) {
      if (p.product_type?.toLowerCase() === 'atlancube') {
        navigate(paths.engineering.design3D(p.id));
        return;
      }
      if (p.product_type?.toLowerCase() === 'megavault') {
        navigate(paths.engineering.tankDesign(p.id));
        return;
      }
    }
    navigate(paths.engineering.stormEvent(p.id));
  };

  const handleEdit = (p: any) => {
    localStorage.setItem('atlan_current_project', JSON.stringify({
      id: p.id,
      name: p.project_name,
      location: p.project_address,
      rainfallLocation: p.rainfall_location_id,
      calculatorType: p.calculator_type,
      knownVolume: p.volume_known,
      moduleType: p.product_type,
      createdAt: p.created_at,
      lastModified: p.updated_at,
      status: p.status,
    }));
    localStorage.setItem('valueknownn', String(p.volume_known));
    localStorage.setItem('CurrentProjectName', String(p.project_name));
    navigate(paths.projectCreation.projectSetup);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.projectId) return;
    try {
      await deleteProject(deleteDialog.projectId);
      setDeleteDialog({ open: false, projectId: null });
      fetchProjects();
    } catch (e) {
      console.error('Delete error:', e);
    }
  };

  const displayed = search
    ? projects.filter((p) =>
        p.project_name?.toLowerCase().includes(search.toLowerCase()) ||
        p.client_name?.toLowerCase().includes(search.toLowerCase())
      )
    : projects;

  const handleExportCSV = async () => {
    setCsvLoading(true);
    try {
      const params: GetProjectsParams = {
        page: 1,
        per_page: 9999,
        ...buildFilterParams(),
      };

      const res = await getProjects(params);
      const all: any[] = Array.isArray(res) ? res : (res?.data ?? []);

      const headers = ['Project Name', 'Client', 'Product Type', 'Calculator Type', 'Status', 'Address', 'Created At', 'Updated At'];
      const rows = all.map((p) => [
        p.project_name ?? '',
        p.client_name ?? '',
        p.product_type ?? '',
        p.calculator_type ?? '',
        p.status ?? '',
        p.project_address ?? '',
        p.created_at ? new Date(p.created_at).toLocaleDateString('en-AU') : '',
        p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-AU') : '',
      ]);

      const csvContent = [headers, ...rows]
        .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `projects_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('CSV export error:', e);
    } finally {
      setCsvLoading(false);
    }
  };

  return (
    <>
      <Stack spacing={2}>
        <Box display="flex" alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" flexWrap="wrap" gap={1.5}>
          <Box>
            <Typography variant="h5" fontWeight={700} color="text.primary" fontSize={{ xs: '1.2rem', sm: '1.5rem' }}>Dashboard</Typography>
            <Box display="flex" alignItems="center" gap={0.5} mt={0.3}>
              <Link href="/" underline="hover" sx={{ fontSize: '0.78rem', color: 'text.secondary' }}>Home</Link>
              <Icon icon="mdi:chevron-right" width={14} color="#aaa" />
              <Typography variant="caption" color="text.disabled" fontWeight={600} letterSpacing="0.05em" textTransform="uppercase">
                Dashboard Overview
              </Typography>
            </Box>
          </Box>
          <Button
            variant="contained"
            startIcon={<Icon icon="eva:plus-outline" width={20} />}
            onClick={() => navigate(paths.projectCreation.calculatorSelection, { state: { resetCreateFlow: true } })}
            size="large"
            sx={{ display: 'flex' }}
          >
            New Project
          </Button>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: { xs: 1.5, md: 2.5 } }}>
          <StatCard icon="mdi:folder-outline"       iconBg="#4a90d9" label="Total Projects"   value={totalCount}     loading={statsLoading} chartColor="#4a90d9" />
          <StatCard icon="mdi:check-circle-outline" iconBg="#27ae60" label="Active Projects"  value={activeCount}    loading={statsLoading} chartColor="#27ae60" />
          <StatCard icon="mdi:file-outline"         iconBg="#f39c12" label="Draft Projects"   value={draftCount}     loading={statsLoading} chartColor="#f39c12" />
          <StatCard icon="mdi:check-all"            iconBg="#9b59b6" label="Completed"        value={completedCount} loading={statsLoading} chartColor="#9b59b6" />
        </Box>

        <Card sx={{ px: 2.5, py: 2, borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <Box display="flex" gap={2} alignItems="flex-end" flexWrap="wrap">
            <Box>
              <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>
                Engineer
              </Typography>
              <FormControl size="small">
                <Select
                  value={engineerFilter}
                  onChange={(e) => setEngineerFilter(e.target.value)}
                  displayEmpty
                  sx={{ minWidth: { xs: 120, sm: 148 }, width: '100%', borderRadius: 1.5, fontSize: '0.85rem', bgcolor: '#fff' }}
                >
                  <MenuItem value="">All Engineers</MenuItem>
                  {engineerOptions.map((eng) => (
                    <MenuItem key={eng.id} value={eng.id}>{eng.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Box>
              <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>
                Region
              </Typography>
              <FormControl size="small">
                <Select
                  value={regionFilter}
                  onChange={(e) => {
                    setRegionFilter(e.target.value);
                    setPage(0);
                  }}
                  displayEmpty
                  disabled={regionsLoading}
                  sx={{ minWidth: { xs: 140, sm: 200 }, width: '100%', borderRadius: 1.5, fontSize: '0.85rem', bgcolor: '#fff' }}
                  MenuProps={{ PaperProps: { sx: { maxHeight: 320 } } }}
                >
                  <MenuItem value="">All Regions</MenuItem>
                  {regionsLoading ? (
                    <MenuItem value="__loading" disabled sx={{ fontStyle: 'italic', fontSize: '0.8rem' }}>
                      Loading regions...
                    </MenuItem>
                  ) : (
                    ifdRegions.map((region) => (
                      <MenuItem key={region.id} value={region.id}>
                        {region.name}
                      </MenuItem>
                    ))
                  )}
                </Select>
              </FormControl>
            </Box>

            <Box>
              <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>
                Status
              </Typography>
              <FormControl size="small">
                <Select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(0);
                  }}
                  displayEmpty
                  sx={{ minWidth: { xs: 120, sm: 148 }, width: '100%', borderRadius: 1.5, fontSize: '0.85rem', bgcolor: '#fff' }}
                >
                  <MenuItem value="">All Statuses</MenuItem>
                  <MenuItem value="Created">Created</MenuItem>
                  <MenuItem value="Active">Active</MenuItem>
                  <MenuItem value="Draft">Draft</MenuItem>
                  <MenuItem value="Submitted">Submitted</MenuItem>
                  <MenuItem value="Completed">Completed</MenuItem>
                  <MenuItem value="Delayed">Delayed</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <Box>
              <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>
                Date Range
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  border: '1px solid',
                  borderColor: 'rgba(0,0,0,0.23)',
                  borderRadius: 1.5,
                  px: 1.2,
                  height: 40,
                  gap: 0.8,
                  bgcolor: '#fff',
                  '&:focus-within': { borderColor: 'primary.main', borderWidth: '2px' },
                  minWidth: { xs: 160, sm: 190 },
                }}
              >
                <Icon icon="mdi:calendar-outline" width={17} color="#9a9a9a" />
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(0);
                  }}
                  max={dateTo || undefined}
                  style={{
                    border: 'none',
                    outline: 'none',
                    fontSize: '0.82rem',
                    color: dateFrom ? '#1a1a1a' : '#9a9a9a',
                    width: 94,
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                />
                <Typography sx={{ fontSize: '0.78rem', color: '#bbb', userSelect: 'none' }}>–</Typography>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(0);
                  }}
                  min={dateFrom || undefined}
                  style={{
                    border: 'none',
                    outline: 'none',
                    fontSize: '0.82rem',
                    color: dateTo ? '#1a1a1a' : '#9a9a9a',
                    width: 94,
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                />
                {(dateFrom || dateTo) && (
                  <IconButton
                    size="small"
                    onClick={() => {
                      setDateFrom('');
                      setDateTo('');
                      setPage(0);
                    }}
                    sx={{ p: 0.2, ml: 0.3 }}
                  >
                    <Icon icon="mdi:close" width={14} color="#bbb" />
                  </IconButton>
                )}
              </Box>
            </Box>

            <Box sx={{ flex: 1, minWidth: { xs: '100%', sm: 160 } }}>
              <Typography variant="caption" fontWeight={700} color="text.disabled" textTransform="uppercase" letterSpacing="0.07em" display="block" mb={0.6}>
                &nbsp;
              </Typography>
              <TextField
                size="small"
                placeholder="Search projects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Icon icon="mdi:magnify" width={18} color="#bbb" />
                    </InputAdornment>
                  ),
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, fontSize: '0.85rem', bgcolor: '#fff' } }}
              />
            </Box>
          </Box>
        </Card>

        <Card sx={{ borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <Box display="flex" alignItems="center" justifyContent="space-between" px={3} py={2} borderBottom="1px solid #f0f0f0">
            <Box display="flex" alignItems="center" gap={1.5}>
              <Typography variant="h6" fontWeight={800}>Projects</Typography>
              <Chip label={`${totalPages} Total`} size="small" sx={{ bgcolor: '#f0f0f0', fontWeight: 600, fontSize: '0.75rem' }} />
            </Box>

            <Box display="flex" alignItems="center" gap={0.5} sx={{ border: '1px solid #e0e0e0', borderRadius: 1.5, p: 0.4 }}>
              <IconButton
                size="small"
                onClick={() => setViewMode('list')}
                sx={{
                  borderRadius: 1,
                  px: 1,
                  bgcolor: viewMode === 'list' ? '#1a47b8' : 'transparent',
                  color: viewMode === 'list' ? '#fff' : 'text.secondary',
                  '&:hover': { bgcolor: viewMode === 'list' ? '#0d35a0' : 'action.hover' },
                }}
              >
                <Icon icon="mdi:format-list-bulleted" width={18} />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => setViewMode('grid')}
                sx={{
                  borderRadius: 1,
                  px: 1,
                  bgcolor: viewMode === 'grid' ? '#1a47b8' : 'transparent',
                  color: viewMode === 'grid' ? '#fff' : 'text.secondary',
                  '&:hover': { bgcolor: viewMode === 'grid' ? '#0d35a0' : 'action.hover' },
                }}
              >
                <Icon icon="mdi:view-grid-outline" width={18} />
              </IconButton>
            </Box>
          </Box>

          {viewMode === 'list' && (
            <>
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#fafafa' }}>
                      {['Project Name', 'Client', 'Product Type', 'Calculator', 'Status', 'Updated'].map((col) => (
                        <TableCell key={col} sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.disabled', letterSpacing: '0.06em', textTransform: 'uppercase', py: 1.5 }}>
                          {col}
                        </TableCell>
                      ))}
                      <TableCell />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading ? (
                      [1, 2, 3, 4, 5].map((i) => (
                        <TableRow key={i}>
                          {[1, 2, 3, 4, 5, 6, 7].map((j) => (
                            <TableCell key={j}><Skeleton variant="text" /></TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : displayed.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.disabled' }}>
                          No projects found
                        </TableCell>
                      </TableRow>
                    ) : (
                      displayed.map((p) => (
                        <TableRow key={p.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.875rem' }}>
                            <Typography
                              component="span"
                              fontWeight={700}
                              fontSize="0.875rem"
                              onClick={() => handleOpenProject(p)}
                              sx={{ cursor: 'pointer', '&:hover': { color: '#1a47b8', textDecoration: 'underline' } }}
                            >
                              {p.project_name}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>{p.client_name || '—'}</TableCell>
                          <TableCell sx={{ fontSize: '0.85rem', textTransform: 'capitalize' }}>{p.product_type || '—'}</TableCell>
                          <TableCell sx={{ fontSize: '0.85rem' }}>{p.calculator_type || '—'}</TableCell>
                          <TableCell><StatusChip status={p.status} /></TableCell>
                          <TableCell sx={{ color: 'text.secondary', fontSize: '0.82rem' }}>
                            {p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                          </TableCell>
                          <TableCell align="right">
                            <IconButton size="small" onClick={(e) => { setMenuAnchor(e.currentTarget); setMenuProject(p); }}>
                              <Icon icon="mdi:dots-vertical" width={18} />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {totalPages > 0 && (
                <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center"
                  justifyContent="space-between" sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}
                    sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Showing {page * rowsPerPage + 1}–{Math.min((page + 1) * rowsPerPage, totalPages)} of {totalPages} projects
                  </Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <IconButton size="small" disabled={page === 0} onClick={() => setPage((p) => p - 1)}
                      sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, width: 32, height: 32 }}>
                      <Icon icon="mdi:chevron-left" width={18} />
                    </IconButton>
                    {Array.from({ length: Math.min(Math.ceil(totalPages / rowsPerPage), 5) }, (_, i) => i).map((i) => (
                      <Button key={i} size="small"
                        variant={i === page ? 'contained' : 'outlined'}
                        color={i === page ? 'primary' : 'inherit'}
                        onClick={() => setPage(i)}
                        sx={{ minWidth: 36, width: 36, height: 32, fontSize: '0.78rem', fontWeight: 700,
                          borderColor: i === page ? 'primary.main' : 'divider', px: 0 }}>
                        {i + 1}
                      </Button>
                    ))}
                    {Math.ceil(totalPages / rowsPerPage) > 5 && (
                      <Typography variant="caption" color="text.secondary">…</Typography>
                    )}
                    <IconButton size="small" disabled={page >= Math.ceil(totalPages / rowsPerPage) - 1} onClick={() => setPage((p) => p + 1)}
                      sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, width: 32, height: 32 }}>
                      <Icon icon="mdi:chevron-right" width={18} />
                    </IconButton>
                  </Stack>
                </Stack>
              )}
            </>
          )}

          {viewMode === 'grid' && (
            <>
              {loading ? (
                <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: 'repeat(auto-fill, minmax(240px, 1fr))' }} gap={2.5} p={3}>
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <Skeleton key={i} variant="rounded" height={160} sx={{ borderRadius: 2 }} />
                  ))}
                </Box>
              ) : displayed.length === 0 ? (
                <Box py={6} textAlign="center" color="text.disabled">No projects found</Box>
              ) : (
                <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: 'repeat(auto-fill, minmax(240px, 1fr))' }} gap={2.5} p={3}>
                  {displayed.map((p) => (
                    <Card
                      key={p.id}
                      variant="outlined"
                      onClick={() => handleOpenProject(p)}
                      sx={{
                        p: 2.5,
                        borderRadius: 2.5,
                        cursor: 'pointer',
                        transition: 'box-shadow 0.2s, transform 0.2s',
                        '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.12)', transform: 'translateY(-2px)' },
                      }}
                    >
                      <Box display="flex" alignItems="flex-start" justifyContent="space-between" mb={1.5}>
                        <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: '#e8f0fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Icon icon="mdi:folder-outline" width={20} color="#1a47b8" />
                        </Box>
                        <Box display="flex" alignItems="center" gap={0.5}>
                          <StatusChip status={p.status} />
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuAnchor(e.currentTarget);
                              setMenuProject(p);
                            }}
                          >
                            <Icon icon="mdi:dots-vertical" width={16} />
                          </IconButton>
                        </Box>
                      </Box>

                      <Typography fontWeight={700} fontSize="0.92rem" mb={0.4} noWrap title={p.project_name}>
                        {p.project_name}
                      </Typography>
                      <Typography fontSize="0.8rem" color="text.secondary" mb={1.5} noWrap>
                        {p.client_name || '—'}
                      </Typography>

                      <Box display="flex" gap={1} flexWrap="wrap" mb={1.5}>
                        {p.product_type && (
                          <Box sx={{ px: 1.2, py: 0.3, borderRadius: 1, bgcolor: '#f5f5f5', fontSize: '0.72rem', fontWeight: 600, color: '#555', textTransform: 'capitalize' }}>
                            {p.product_type}
                          </Box>
                        )}
                        {p.calculator_type && (
                          <Box sx={{ px: 1.2, py: 0.3, borderRadius: 1, bgcolor: '#f5f5f5', fontSize: '0.72rem', fontWeight: 600, color: '#555' }}>
                            {p.calculator_type}
                          </Box>
                        )}
                      </Box>

                      <Box display="flex" alignItems="center" gap={0.6}>
                        <Icon icon="mdi:clock-outline" width={13} color="#bbb" />
                        <Typography fontSize="0.75rem" color="text.disabled">
                          {p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                        </Typography>
                      </Box>
                    </Card>
                  ))}
                </Box>
              )}

              {totalPages > 0 && (
                <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center"
                  justifyContent="space-between" sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}
                    sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Showing {page * rowsPerPage + 1}–{Math.min((page + 1) * rowsPerPage, totalPages)} of {totalPages} projects
                  </Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <IconButton size="small" disabled={page === 0} onClick={() => setPage((p) => p - 1)}
                      sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, width: 32, height: 32 }}>
                      <Icon icon="mdi:chevron-left" width={18} />
                    </IconButton>
                    {Array.from({ length: Math.min(Math.ceil(totalPages / rowsPerPage), 5) }, (_, i) => i).map((i) => (
                      <Button key={i} size="small"
                        variant={i === page ? 'contained' : 'outlined'}
                        color={i === page ? 'primary' : 'inherit'}
                        onClick={() => setPage(i)}
                        sx={{ minWidth: 36, width: 36, height: 32, fontSize: '0.78rem', fontWeight: 700,
                          borderColor: i === page ? 'primary.main' : 'divider', px: 0 }}>
                        {i + 1}
                      </Button>
                    ))}
                    {Math.ceil(totalPages / rowsPerPage) > 5 && (
                      <Typography variant="caption" color="text.secondary">…</Typography>
                    )}
                    <IconButton size="small" disabled={page >= Math.ceil(totalPages / rowsPerPage) - 1} onClick={() => setPage((p) => p + 1)}
                      sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, width: 32, height: 32 }}>
                      <Icon icon="mdi:chevron-right" width={18} />
                    </IconButton>
                  </Stack>
                </Stack>
              )}
            </>
          )}
        </Card>
      </Stack>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem onClick={() => { handleEdit(menuProject); setMenuAnchor(null); }}>
          <Icon icon="eva:edit-outline" width={18} style={{ marginRight: 8 }} />
          Edit Project
        </MenuItem>
        <MenuItem
          onClick={() => { setDeleteDialog({ open: true, projectId: menuProject?.id }); setMenuAnchor(null); }}
          sx={{ color: 'error.main' }}
        >
          <Icon icon="eva:trash-2-outline" width={18} style={{ marginRight: 8 }} />
          Delete Project
        </MenuItem>
      </Menu>

      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, projectId: null })} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Delete Project</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this project? This action cannot be undone and all project data will be permanently removed.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteDialog({ open: false, projectId: null })}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default function DashboardPage() {
  const { user } = useAuthContext();

  return (
    <>
      <Helmet>
        <title>Dashboard | Atlan Stormwater</title>
      </Helmet>
      {user?.role === 'customer' ? <CustomerDashboardView /> : <StaffDashboard />}
    </>
  );
}