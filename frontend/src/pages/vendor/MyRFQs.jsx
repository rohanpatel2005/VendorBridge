import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Chip, Button, TextField, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Skeleton, Alert,
  InputAdornment, IconButton, Tooltip, Grid, Divider, TablePagination
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useNavigate } from 'react-router-dom';
import rfqService from '../../services/rfqService';
import quotationService from '../../services/quotationService';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const statusChipColors = {
  Draft: 'default', Published: 'info', 'Quotation Received': 'secondary',
  'Under Comparison': 'warning', 'Pending Approval': 'warning',
  Approved: 'success', 'PO Generated': 'info', 'Invoice Generated': 'success',
};

const qStatusChip = {
  draft: { bgcolor: 'rgba(107,114,128,0.12)', color: '#9ca3af' },
  submitted: { bgcolor: 'rgba(6,182,212,0.12)', color: '#22d3ee' },
  recommended: { bgcolor: 'rgba(245,158,11,0.12)', color: '#fbbf24' },
  approved: { bgcolor: 'rgba(16,185,129,0.12)', color: '#34d399' },
  rejected: { bgcolor: 'rgba(244,63,94,0.12)', color: '#fb7185' },
};

const ALL_STATUSES = ['All', 'Draft', 'Published', 'Quotation Received', 'Under Comparison', 'Pending Approval', 'Approved', 'PO Generated', 'Invoice Generated'];

export default function MyRFQs() {
  const navigate = useNavigate();
  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewRFQ, setViewRFQ] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rfqRes, quotRes] = await Promise.all([
        rfqService.getAll(),
        quotationService.getQuotations().catch(() => ({ quotations: [] })),
      ]);
      setRfqs(rfqRes.rfqs || []);
      setQuotations(quotRes.quotations || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load RFQs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Map quotations by rfqId
  const quotationByRfq = quotations.reduce((acc, q) => {
    const rfqId = typeof q.rfqId === 'object' ? q.rfqId?._id : q.rfqId;
    if (rfqId) acc[rfqId] = q;
    return acc;
  }, {});

  // Filter
  const filtered = rfqs.filter((r) => {
    const matchSearch = !search || r.title?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'All' || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const paginatedRfqs = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Box sx={{
              p: 1, borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.1))',
              display: 'flex',
            }}>
              <DescriptionOutlinedIcon sx={{ color: '#818cf8', fontSize: 24 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
              My RFQs
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, ml: 0.5 }}>
            RFQs assigned to you for quotation submission
          </Typography>
        </Box>
        <Tooltip title="Refresh">
          <IconButton onClick={fetchData} disabled={loading}
            sx={{ color: '#6b7280', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } }}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }} action={
          <Button size="small" color="inherit" startIcon={<RefreshIcon />} onClick={fetchData}>Retry</Button>
        }>{error}</Alert>
      )}

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField
          size="small" placeholder="Search RFQs..."
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          InputProps={{
            startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: '#6b7280', fontSize: 20 }} /></InputAdornment>,
          }}
          sx={{
            flex: 1, minWidth: 250,
            '& .MuiOutlinedInput-root': { borderRadius: '12px', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: 'rgba(99,102,241,0.4)' } },
          }}
        />
        <TextField
          select size="small" value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          label="Status"
          sx={{
            minWidth: 180,
            '& .MuiOutlinedInput-root': { borderRadius: '12px', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: 'rgba(99,102,241,0.4)' } },
          }}
        >
          {ALL_STATUSES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
      </Box>

      {/* Table */}
      <Paper sx={{
        borderRadius: '20px', background: 'rgba(17,24,39,0.6)',
        border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden',
      }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{
                '& th': {
                  bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280',
                  fontWeight: 600, fontSize: '0.78rem',
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  textTransform: 'uppercase', letterSpacing: '0.05em',
                },
              }}>
                <TableCell>RFQ Title</TableCell>
                <TableCell>Deadline</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Items</TableCell>
                <TableCell>My Quotation</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {[200, 100, 100, 50, 100, 120].map((w, j) => (
                        <TableCell key={j}>
                          <Skeleton width={w} height={18} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : paginatedRfqs.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ color: 'text.secondary', py: 6 }}>
                        <DescriptionOutlinedIcon sx={{ fontSize: 48, color: '#374151', mb: 1, display: 'block', mx: 'auto' }} />
                        <Typography variant="body1" sx={{ color: '#6b7280', fontWeight: 600 }}>No RFQs found</Typography>
                      </TableCell>
                    </TableRow>
                  )
                  : paginatedRfqs.map((rfq) => {
                    const quotation = quotationByRfq[rfq._id];
                    const isDeadlinePassed = rfq.deadline && new Date(rfq.deadline) < new Date();
                    return (
                      <TableRow key={rfq._id} sx={{
                        transition: 'background 0.2s',
                        '&:hover': { bgcolor: 'rgba(99,102,241,0.04)' },
                        '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.8 },
                      }}>
                        <TableCell>
                          <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: 600, fontSize: '0.85rem' }}>
                            {rfq.title}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <AccessTimeIcon sx={{ fontSize: 14, color: isDeadlinePassed ? '#f43f5e' : '#6b7280' }} />
                            <Typography variant="body2" sx={{ color: isDeadlinePassed ? '#f43f5e' : '#9ca3af', fontSize: '0.83rem' }}>
                              {fmtDate(rfq.deadline)}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip label={rfq.status} size="small" color={statusChipColors[rfq.status] || 'default'}
                            sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                        </TableCell>
                        <TableCell align="center">
                          <Typography variant="body2" sx={{ color: '#9ca3af' }}>
                            {rfq.products?.length || 0}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {quotation ? (
                            <Chip label={quotation.status} size="small"
                              sx={{
                                ...qStatusChip[quotation.status],
                                fontWeight: 700, fontSize: '0.72rem', textTransform: 'capitalize',
                              }} />
                          ) : (
                            <Typography variant="caption" sx={{ color: '#4b5563' }}>Not submitted</Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                            <Tooltip title="View Details">
                              <IconButton size="small" onClick={() => setViewRFQ(rfq)}
                                sx={{ color: '#6b7280', '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' } }}>
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            {!quotation && !isDeadlinePassed && (
                              <Tooltip title="Submit Quotation">
                                <IconButton size="small"
                                  onClick={() => navigate(`/submit-quotation/${rfq._id}`)}
                                  sx={{ color: '#6b7280', '&:hover': { color: '#10b981', bgcolor: 'rgba(16,185,129,0.1)' } }}>
                                  <SendOutlinedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                            {quotation && (quotation.status === 'draft' || (quotation.status === 'submitted' && !isDeadlinePassed)) && (
                              <Tooltip title="Edit Quotation">
                                <IconButton size="small"
                                  onClick={() => navigate(`/submit-quotation/${rfq._id}`)}
                                  sx={{ color: '#6b7280', '&:hover': { color: '#f59e0b', bgcolor: 'rgba(245,158,11,0.1)' } }}>
                                  <EditOutlinedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })
              }
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div" count={filtered.length}
          page={page} onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
          rowsPerPageOptions={[5, 10, 25]}
          sx={{
            borderTop: '1px solid rgba(255,255,255,0.05)', color: '#9ca3af',
            '& .MuiTablePagination-select': { color: '#d1d5db' },
            '& .MuiIconButton-root': { color: '#6b7280', '&:hover': { color: '#fff' }, '&.Mui-disabled': { color: '#374151' } },
          }}
        />
      </Paper>

      {/* View Dialog */}
      <Dialog open={!!viewRFQ} onClose={() => setViewRFQ(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewRFQ && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {viewRFQ.title}
            <Chip label={viewRFQ.status} size="small" color={statusChipColors[viewRFQ.status] || 'default'} sx={{ fontWeight: 600 }} />
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={1.5}>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Description</Typography>
                <Typography variant="body2" sx={{ color: '#d1d5db' }}>{viewRFQ.description || 'No description'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Deadline</Typography>
                <Typography sx={{ color: '#f59e0b', fontWeight: 600 }}>{fmtDate(viewRFQ.deadline)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Items</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewRFQ.products?.length || 0}</Typography>
              </Grid>
              {viewRFQ.products?.length > 0 && (
                <Grid item xs={12}>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 1 }} />
                  <Typography variant="subtitle2" sx={{ color: '#9ca3af', fontWeight: 600, mb: 1 }}>Products</Typography>
                  {viewRFQ.products.map((p, i) => (
                    <Paper key={i} sx={{ p: 1.5, mb: 1, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                      <Typography variant="body2" sx={{ color: '#d1d5db', fontWeight: 600 }}>
                        {p.name || p.productName || `Item ${i + 1}`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#6b7280' }}>
                        Qty: {p.quantity || '—'} · {p.specifications || p.description || ''}
                      </Typography>
                    </Paper>
                  ))}
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setViewRFQ(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
            {!quotationByRfq[viewRFQ._id] && !(viewRFQ.deadline && new Date(viewRFQ.deadline) < new Date()) && (
              <Button variant="contained" onClick={() => { setViewRFQ(null); navigate(`/submit-quotation/${viewRFQ._id}`); }}
                sx={{ borderRadius: '10px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', '&:hover': { background: 'linear-gradient(135deg, #4f46e5, #9333ea)' } }}>
                Submit Quotation
              </Button>
            )}
          </DialogActions>
        </>)}
      </Dialog>
    </Box>
  );
}
