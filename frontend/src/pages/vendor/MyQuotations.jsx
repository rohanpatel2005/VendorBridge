import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Chip, Button, TextField, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Skeleton, Alert,
  InputAdornment, IconButton, Tooltip, Grid, Divider
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FormatQuoteOutlinedIcon from '@mui/icons-material/FormatQuoteOutlined';
import { useNavigate } from 'react-router-dom';
import quotationService from '../../services/quotationService';

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const statusConfig = {
  draft: { bgcolor: 'rgba(107,114,128,0.12)', color: '#9ca3af', chipColor: 'default' },
  submitted: { bgcolor: 'rgba(6,182,212,0.12)', color: '#22d3ee', chipColor: 'info' },
  recommended: { bgcolor: 'rgba(245,158,11,0.12)', color: '#fbbf24', chipColor: 'warning' },
  approved: { bgcolor: 'rgba(16,185,129,0.12)', color: '#34d399', chipColor: 'success' },
  rejected: { bgcolor: 'rgba(244,63,94,0.12)', color: '#fb7185', chipColor: 'error' },
};

const ALL_STATUSES = ['All', 'draft', 'submitted', 'recommended', 'approved', 'rejected'];

export default function MyQuotations() {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewItem, setViewItem] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await quotationService.getQuotations();
      setQuotations(res.quotations || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load quotations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = quotations.filter((q) => {
    const rfqTitle = typeof q.rfqId === 'object' ? q.rfqId?.title : '';
    const matchSearch = !search || rfqTitle?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'All' || q.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Box sx={{
              p: 1, borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(168,85,247,0.2), rgba(99,102,241,0.1))',
              display: 'flex',
            }}>
              <FormatQuoteOutlinedIcon sx={{ color: '#c084fc', fontSize: 24 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
              My Quotations
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, ml: 0.5 }}>
            Track and manage your submitted quotations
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
          size="small" placeholder="Search by RFQ title..."
          value={search} onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: '#6b7280', fontSize: 20 }} /></InputAdornment>,
          }}
          sx={{
            flex: 1, minWidth: 250,
            '& .MuiOutlinedInput-root': { borderRadius: '12px', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: 'rgba(168,85,247,0.4)' } },
          }}
        />
        <TextField
          select size="small" value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          label="Status"
          sx={{
            minWidth: 160,
            '& .MuiOutlinedInput-root': { borderRadius: '12px', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: 'rgba(168,85,247,0.4)' } },
          }}
        >
          {ALL_STATUSES.map((s) => (
            <MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>
              {s === 'All' ? 'All' : s}
            </MenuItem>
          ))}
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
                <TableCell>Price/Unit</TableCell>
                <TableCell>Quantity</TableCell>
                <TableCell>Total Amount</TableCell>
                <TableCell>Delivery (days)</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Submitted</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      {[200, 80, 60, 100, 70, 80, 90, 80].map((w, j) => (
                        <TableCell key={j}>
                          <Skeleton width={w} height={18} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : filtered.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ color: 'text.secondary', py: 6 }}>
                        <FormatQuoteOutlinedIcon sx={{ fontSize: 48, color: '#374151', mb: 1, display: 'block', mx: 'auto' }} />
                        <Typography variant="body1" sx={{ color: '#6b7280', fontWeight: 600 }}>No quotations found</Typography>
                        <Typography variant="caption" sx={{ color: '#4b5563' }}>
                          Submit a quotation from the RFQs page
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )
                  : filtered.map((q) => {
                    const rfqTitle = typeof q.rfqId === 'object' ? q.rfqId?.title : q.rfqId;
                    const rfqIdStr = typeof q.rfqId === 'object' ? q.rfqId?._id : q.rfqId;
                    const deadline = typeof q.rfqId === 'object' ? q.rfqId?.deadline : null;
                    const isDeadlinePassed = deadline && new Date(deadline) < new Date();
                    const canEdit = (q.status === 'draft' || (q.status === 'submitted' && !isDeadlinePassed));
                    const sc = statusConfig[q.status] || statusConfig.draft;

                    return (
                      <TableRow key={q._id} sx={{
                        transition: 'background 0.2s',
                        '&:hover': { bgcolor: 'rgba(168,85,247,0.04)' },
                        '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.8 },
                      }}>
                        <TableCell>
                          <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: 600, fontSize: '0.85rem' }}>
                            {rfqTitle || 'N/A'}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ color: '#d1d5db', fontWeight: 600 }}>
                          {fmt(q.pricePerUnit || 0)}
                        </TableCell>
                        <TableCell sx={{ color: '#9ca3af' }}>
                          {q.quantity || '—'}
                        </TableCell>
                        <TableCell sx={{ color: '#10b981', fontWeight: 700 }}>
                          {fmt(q.totalAmount || 0)}
                        </TableCell>
                        <TableCell sx={{ color: '#9ca3af' }}>
                          {q.deliveryTimeline || '—'}
                        </TableCell>
                        <TableCell>
                          <Chip label={q.status} size="small"
                            sx={{ bgcolor: sc.bgcolor, color: sc.color, fontWeight: 700, fontSize: '0.72rem', textTransform: 'capitalize' }} />
                        </TableCell>
                        <TableCell sx={{ color: '#6b7280', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                          {fmtDate(q.createdAt)}
                        </TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                            <Tooltip title="View Details">
                              <IconButton size="small" onClick={() => setViewItem(q)}
                                sx={{ color: '#6b7280', '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' } }}>
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            {canEdit && (
                              <Tooltip title="Edit Quotation">
                                <IconButton size="small"
                                  onClick={() => navigate(`/submit-quotation/${rfqIdStr}`)}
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
      </Paper>

      {/* View Dialog */}
      <Dialog open={!!viewItem} onClose={() => setViewItem(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewItem && (<>
          <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            Quotation Details
            <Chip label={viewItem.status} size="small"
              sx={{
                bgcolor: statusConfig[viewItem.status]?.bgcolor,
                color: statusConfig[viewItem.status]?.color,
                fontWeight: 700, textTransform: 'capitalize',
              }} />
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>RFQ Title</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>
                  {typeof viewItem.rfqId === 'object' ? viewItem.rfqId?.title : viewItem.rfqId || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Price Per Unit</Typography>
                <Typography sx={{ color: '#d1d5db', fontWeight: 600 }}>{fmt(viewItem.pricePerUnit || 0)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Quantity</Typography>
                <Typography sx={{ color: '#d1d5db', fontWeight: 600 }}>{viewItem.quantity || '—'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Tax Amount</Typography>
                <Typography sx={{ color: '#d1d5db' }}>{fmt(viewItem.taxAmount || 0)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Total Amount</Typography>
                <Typography sx={{ color: '#10b981', fontWeight: 700, fontSize: '1.1rem' }}>{fmt(viewItem.totalAmount || 0)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Delivery Timeline</Typography>
                <Typography sx={{ color: '#d1d5db', fontWeight: 600 }}>{viewItem.deliveryTimeline ? `${viewItem.deliveryTimeline} days` : '—'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Submitted</Typography>
                <Typography sx={{ color: '#d1d5db' }}>{fmtDate(viewItem.createdAt)}</Typography>
              </Grid>
              {viewItem.notes && (
                <Grid item xs={12}>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 0.5 }} />
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Notes</Typography>
                  <Typography variant="body2" sx={{ color: '#9ca3af', mt: 0.5 }}>{viewItem.notes}</Typography>
                </Grid>
              )}
              {viewItem.attachmentUrl && (
                <Grid item xs={12}>
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Attachment</Typography>
                  <Typography variant="body2" sx={{ color: '#818cf8', mt: 0.3 }}>
                    <a href={viewItem.attachmentUrl} target="_blank" rel="noopener noreferrer"
                      style={{ color: '#818cf8' }}>
                      {viewItem.attachmentUrl}
                    </a>
                  </Typography>
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setViewItem(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
          </DialogActions>
        </>)}
      </Dialog>
    </Box>
  );
}
