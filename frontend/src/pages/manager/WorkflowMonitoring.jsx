import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Skeleton, Alert,
  InputAdornment, IconButton, Tooltip, Divider
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import DraftsOutlinedIcon from '@mui/icons-material/DraftsOutlined';
import PublishOutlinedIcon from '@mui/icons-material/PublishOutlined';
import FormatQuoteOutlinedIcon from '@mui/icons-material/FormatQuoteOutlined';
import CompareArrowsOutlinedIcon from '@mui/icons-material/CompareArrowsOutlined';
import HourglassEmptyOutlinedIcon from '@mui/icons-material/HourglassEmptyOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import rfqService from '../../services/rfqService';

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const PIPELINE_STAGES = [
  { key: 'Draft', label: 'Draft', icon: <DraftsOutlinedIcon />, color: '#6b7280' },
  { key: 'Published', label: 'Published', icon: <PublishOutlinedIcon />, color: '#06b6d4' },
  { key: 'Quotation Received', label: 'Quotation Received', icon: <FormatQuoteOutlinedIcon />, color: '#a855f7' },
  { key: 'Under Comparison', label: 'Under Comparison', icon: <CompareArrowsOutlinedIcon />, color: '#f59e0b' },
  { key: 'Pending Approval', label: 'Pending Approval', icon: <HourglassEmptyOutlinedIcon />, color: '#f59e0b' },
  { key: 'Approved', label: 'Approved', icon: <CheckCircleOutlinedIcon />, color: '#10b981' },
  { key: 'PO Generated', label: 'PO Generated', icon: <LocalShippingOutlinedIcon />, color: '#06b6d4' },
  { key: 'Invoice Generated', label: 'Invoice Generated', icon: <ReceiptOutlinedIcon />, color: '#10b981' },
];

const statusChipColors = {
  Draft: 'default',
  Published: 'info',
  'Quotation Received': 'secondary',
  'Under Comparison': 'warning',
  'Pending Approval': 'warning',
  Approved: 'success',
  'PO Generated': 'info',
  'Invoice Generated': 'success',
};

const ALL_STATUSES = ['All', ...PIPELINE_STAGES.map(s => s.key)];

export default function WorkflowMonitoring() {
  const [rfqs, setRfqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewRFQ, setViewRFQ] = useState(null);

  const fetchRFQs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await rfqService.getAll();
      setRfqs(data.rfqs || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load RFQs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRFQs(); }, [fetchRFQs]);

  // Count RFQs per stage
  const stageCounts = PIPELINE_STAGES.reduce((acc, stage) => {
    acc[stage.key] = rfqs.filter(r => r.status === stage.key).length;
    return acc;
  }, {});

  // Filter
  const filtered = rfqs.filter((r) => {
    const matchSearch = !search || r.title?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'All' || r.status === statusFilter;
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
              background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(99,102,241,0.1))',
              display: 'flex',
            }}>
              <MonitorHeartOutlinedIcon sx={{ color: '#22d3ee', fontSize: 24 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
              Workflow Monitoring
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, ml: 0.5 }}>
            Track RFQ pipeline stages and monitor procurement workflow progress
          </Typography>
        </Box>
        <Tooltip title="Refresh">
          <IconButton onClick={fetchRFQs} disabled={loading}
            sx={{ color: '#6b7280', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } }}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }} action={
          <Button size="small" color="inherit" startIcon={<RefreshIcon />} onClick={fetchRFQs}>Retry</Button>
        }>{error}</Alert>
      )}

      {/* Pipeline Visualization */}
      <Paper sx={{
        p: 3, mb: 4, borderRadius: '20px',
        background: 'rgba(17,24,39,0.6)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.06)',
        overflowX: 'auto',
      }}>
        <Typography variant="subtitle2" sx={{ color: '#6b7280', mb: 2.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.72rem' }}>
          RFQ Pipeline
        </Typography>
        <Box sx={{
          display: 'flex', alignItems: 'center', gap: 0,
          minWidth: 'max-content', py: 1,
        }}>
          {PIPELINE_STAGES.map((stage, index) => {
            const count = stageCounts[stage.key] || 0;
            const isActive = count > 0;
            return (
              <React.Fragment key={stage.key}>
                <Box sx={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  minWidth: 110, position: 'relative',
                }}>
                  {/* Stage Box */}
                  <Box sx={{
                    width: 100, p: 1.5, borderRadius: '14px',
                    background: isActive
                      ? `linear-gradient(135deg, ${stage.color}20, ${stage.color}08)`
                      : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${isActive ? `${stage.color}40` : 'rgba(255,255,255,0.06)'}`,
                    textAlign: 'center',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer',
                    '&:hover': {
                      borderColor: `${stage.color}60`,
                      transform: 'translateY(-2px)',
                      boxShadow: isActive ? `0 8px 24px ${stage.color}20` : 'none',
                    },
                    ...(isActive && {
                      boxShadow: `0 0 20px ${stage.color}12, inset 0 0 20px ${stage.color}06`,
                    }),
                  }}
                  onClick={() => setStatusFilter(stage.key)}
                  >
                    <Box sx={{
                      color: isActive ? stage.color : '#4b5563',
                      mb: 0.5, display: 'flex', justifyContent: 'center',
                      '& svg': { fontSize: 20 },
                    }}>
                      {stage.icon}
                    </Box>
                    <Typography variant="caption" sx={{
                      color: isActive ? '#d1d5db' : '#4b5563',
                      fontWeight: 600, fontSize: '0.65rem',
                      lineHeight: 1.2, display: 'block',
                    }}>
                      {stage.label}
                    </Typography>
                    <Chip
                      label={count}
                      size="small"
                      sx={{
                        mt: 0.8, height: 20, minWidth: 28,
                        bgcolor: isActive ? `${stage.color}20` : 'rgba(255,255,255,0.04)',
                        color: isActive ? stage.color : '#4b5563',
                        fontWeight: 800, fontSize: '0.72rem',
                      }}
                    />
                  </Box>
                </Box>
                {/* Connector Arrow */}
                {index < PIPELINE_STAGES.length - 1 && (
                  <Box sx={{
                    display: 'flex', alignItems: 'center',
                    px: 0.5, color: '#2d3748',
                  }}>
                    <Box sx={{
                      width: 20, height: '1px',
                      background: `linear-gradient(90deg, ${PIPELINE_STAGES[index].color}30, ${PIPELINE_STAGES[index + 1].color}30)`,
                    }} />
                    <ArrowForwardIosIcon sx={{ fontSize: 10, color: '#374151' }} />
                  </Box>
                )}
              </React.Fragment>
            );
          })}
        </Box>
      </Paper>

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Search RFQs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#6b7280', fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
          sx={{
            flex: 1, minWidth: 250,
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
              '&:hover fieldset': { borderColor: 'rgba(99,102,241,0.4)' },
            },
          }}
        />
        <TextField
          select size="small" value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          label="Status"
          sx={{
            minWidth: 180,
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
              '&:hover fieldset': { borderColor: 'rgba(99,102,241,0.4)' },
            },
          }}
        >
          {ALL_STATUSES.map((s) => (
            <MenuItem key={s} value={s}>{s}</MenuItem>
          ))}
        </TextField>
        {statusFilter !== 'All' && (
          <Chip
            label={`Showing: ${statusFilter}`}
            size="small"
            onDelete={() => setStatusFilter('All')}
            color={statusChipColors[statusFilter] || 'default'}
            sx={{ fontWeight: 600, alignSelf: 'center' }}
          />
        )}
      </Box>

      {/* RFQ Table */}
      <Paper sx={{
        borderRadius: '20px',
        background: 'rgba(17,24,39,0.6)',
        border: '1px solid rgba(255,255,255,0.06)',
        overflow: 'hidden',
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
                <TableCell>Created</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Vendors</TableCell>
                <TableCell align="center">Quotations</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {[200, 100, 110, 60, 60, 60].map((w, j) => (
                        <TableCell key={j}>
                          <Skeleton width={w} height={18}
                            sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : filtered.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ color: 'text.secondary', py: 6 }}>
                        <Typography variant="body1" sx={{ color: '#6b7280', fontWeight: 600 }}>
                          No RFQs found
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#4b5563' }}>
                          {search || statusFilter !== 'All' ? 'Try adjusting your filters' : 'RFQs will appear here once created'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )
                  : filtered.map((rfq) => (
                    <TableRow key={rfq._id}
                      sx={{
                        transition: 'background 0.2s',
                        '&:hover': { bgcolor: 'rgba(99,102,241,0.04)' },
                        '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 1.8 },
                      }}>
                      <TableCell>
                        <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: 600, fontSize: '0.85rem' }}>
                          {rfq.title}
                        </Typography>
                        {rfq.description && (
                          <Typography variant="caption" sx={{
                            color: '#6b7280', display: 'block',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 280,
                          }}>
                            {rfq.description}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ color: '#6b7280', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {fmtDate(rfq.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={rfq.status}
                          size="small"
                          color={statusChipColors[rfq.status] || 'default'}
                          sx={{ fontWeight: 600, fontSize: '0.72rem' }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={rfq.assignedVendors?.length || 0}
                          size="small"
                          sx={{
                            bgcolor: 'rgba(99,102,241,0.12)', color: '#818cf8',
                            fontWeight: 700, minWidth: 32,
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={rfq.quotations?.length || 0}
                          size="small"
                          sx={{
                            bgcolor: 'rgba(168,85,247,0.12)', color: '#c084fc',
                            fontWeight: 700, minWidth: 32,
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="View Details">
                          <IconButton size="small" onClick={() => setViewRFQ(rfq)}
                            sx={{
                              color: '#6b7280',
                              '&:hover': { color: '#06b6d4', bgcolor: 'rgba(6,182,212,0.1)' },
                            }}>
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
              }
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* View RFQ Dialog */}
      <Dialog open={!!viewRFQ} onClose={() => setViewRFQ(null)} maxWidth="md" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        {viewRFQ && (<>
          <DialogTitle sx={{
            color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            {viewRFQ.title}
            <Chip label={viewRFQ.status} size="small" color={statusChipColors[viewRFQ.status] || 'default'} sx={{ fontWeight: 600 }} />
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Description</Typography>
                <Typography variant="body2" sx={{ color: '#d1d5db', mt: 0.3 }}>
                  {viewRFQ.description || 'No description provided'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Created</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>{fmtDate(viewRFQ.createdAt)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Deadline</Typography>
                <Typography sx={{ color: '#f59e0b', fontWeight: 600 }}>{fmtDate(viewRFQ.deadline)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Assigned Vendors</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewRFQ.assignedVendors?.length || 0}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Quotations Received</Typography>
                <Typography sx={{ color: '#fff', fontWeight: 600 }}>{viewRFQ.quotations?.length || 0}</Typography>
              </Grid>

              {/* Products */}
              {viewRFQ.products?.length > 0 && (
                <Grid item xs={12}>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 1 }} />
                  <Typography variant="subtitle2" sx={{ color: '#9ca3af', fontWeight: 600, mb: 1 }}>
                    Products / Items
                  </Typography>
                  <TableContainer component={Paper} sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ '& th': { color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.05)' } }}>
                          <TableCell>Item</TableCell>
                          <TableCell>Quantity</TableCell>
                          <TableCell>Unit</TableCell>
                          <TableCell>Specifications</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {viewRFQ.products.map((p, i) => (
                          <TableRow key={i} sx={{ '& td': { borderBottom: '1px solid rgba(255,255,255,0.03)', color: '#d1d5db', fontSize: '0.83rem' } }}>
                            <TableCell sx={{ fontWeight: 600 }}>{p.name || p.productName || `Item ${i + 1}`}</TableCell>
                            <TableCell>{p.quantity || '—'}</TableCell>
                            <TableCell>{p.unit || '—'}</TableCell>
                            <TableCell sx={{ color: '#9ca3af' }}>{p.specifications || p.description || '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
              )}

              {/* Quotation summaries */}
              {viewRFQ.quotations?.length > 0 && (
                <Grid item xs={12}>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 1 }} />
                  <Typography variant="subtitle2" sx={{ color: '#9ca3af', fontWeight: 600, mb: 1 }}>
                    Quotations
                  </Typography>
                  <Grid container spacing={1}>
                    {viewRFQ.quotations.map((q, i) => (
                      <Grid item xs={12} sm={6} key={q._id || i}>
                        <Paper sx={{
                          p: 2, borderRadius: '12px',
                          bgcolor: 'rgba(255,255,255,0.02)',
                          border: '1px solid rgba(255,255,255,0.05)',
                        }}>
                          <Typography variant="body2" sx={{ color: '#d1d5db', fontWeight: 600 }}>
                            {q.vendorId?.name || q.vendor || `Vendor ${i + 1}`}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#6b7280' }}>
                            {fmt(q.totalAmount || q.price || 0)} · {q.deliveryTimeline || '?'} days
                          </Typography>
                          <Chip label={q.status || 'submitted'} size="small" sx={{ ml: 1, fontWeight: 600, fontSize: '0.65rem' }} />
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setViewRFQ(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Close</Button>
          </DialogActions>
        </>)}
      </Dialog>
    </Box>
  );
}
