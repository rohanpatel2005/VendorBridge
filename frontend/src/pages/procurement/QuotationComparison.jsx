import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Select, MenuItem, FormControl, InputLabel,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, Button, Rating, Tooltip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, Snackbar, Alert, CircularProgress, Skeleton
} from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import SortIcon from '@mui/icons-material/Sort';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import rfqService from '../../services/rfqService';
import quotationService from '../../services/quotationService';

const fmt = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

export default function QuotationComparison() {
  const [rfqs, setRfqs] = useState([]);
  const [rfqsLoading, setRfqsLoading] = useState(true);
  const [selectedRFQId, setSelectedRFQId] = useState('');
  const [quotations, setQuotations] = useState([]);
  const [quotLoading, setQuotLoading] = useState(false);
  const [sortBy, setSortBy] = useState('totalCost');
  const [sortDir, setSortDir] = useState('asc');

  const [recommendDialog, setRecommendDialog] = useState(null);
  const [recommending, setRecommending] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const showSnack = (message, severity = 'success') => setSnack({ open: true, message, severity });

  // Fetch RFQs
  useEffect(() => {
    const fetchRFQs = async () => {
      try {
        const data = await rfqService.getAll({ limit: 200 });
        const eligible = (data.rfqs || []).filter(r =>
          ['Open', 'Closed', 'Quotation Received', 'Evaluation', 'Published'].includes(r.status)
        );
        setRfqs(eligible);
      } catch {
        showSnack('Failed to load RFQs', 'error');
      } finally {
        setRfqsLoading(false);
      }
    };
    fetchRFQs();
  }, []);

  // Fetch quotations for selected RFQ
  const fetchQuotations = useCallback(async () => {
    if (!selectedRFQId) return;
    setQuotLoading(true);
    try {
      const res = await quotationService.compareQuotations(selectedRFQId);
      setQuotations(res.data?.quotations || res.data || []);
    } catch {
      setQuotations([]);
      showSnack('Failed to load quotations for comparison', 'error');
    } finally {
      setQuotLoading(false);
    }
  }, [selectedRFQId]);

  useEffect(() => {
    fetchQuotations();
  }, [fetchQuotations]);

  // Sort quotations
  const sorted = [...quotations].sort((a, b) => {
    let valA, valB;
    switch (sortBy) {
      case 'totalCost': valA = a.totalAmount || 0; valB = b.totalAmount || 0; break;
      case 'deliveryDays': valA = a.deliveryDays || 999; valB = b.deliveryDays || 999; break;
      case 'rating': valA = a.vendor?.rating || 0; valB = b.vendor?.rating || 0; break;
      case 'pricePerUnit': valA = a.pricePerUnit || 0; valB = b.pricePerUnit || 0; break;
      default: valA = a.totalAmount || 0; valB = b.totalAmount || 0;
    }
    return sortDir === 'asc' ? valA - valB : valB - valA;
  });

  // Find best price and fastest delivery
  const bestPrice = sorted.length > 0 ? sorted.reduce((min, q) => (q.totalAmount || Infinity) < (min.totalAmount || Infinity) ? q : min) : null;
  const fastestDelivery = sorted.length > 0 ? sorted.reduce((min, q) => (q.deliveryDays || Infinity) < (min.deliveryDays || Infinity) ? q : min) : null;

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  };

  const handleRecommend = async () => {
    if (!recommendDialog) return;
    setRecommending(true);
    try {
      await quotationService.recommendQuotation(recommendDialog._id);
      showSnack(`Quotation from ${recommendDialog.vendor?.name} recommended!`);
      setRecommendDialog(null);
      fetchQuotations();
    } catch (err) {
      showSnack(err.response?.data?.message || 'Failed to recommend quotation.', 'error');
    } finally {
      setRecommending(false);
    }
  };

  const SortHeader = ({ label, field }) => (
    <TableCell
      onClick={() => handleSort(field)}
      sx={{
        cursor: 'pointer', userSelect: 'none',
        bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280',
        fontWeight: 600, fontSize: '0.78rem',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        '&:hover': { color: '#fff' },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {label}
        {sortBy === field && <SortIcon sx={{ fontSize: 14, transform: sortDir === 'desc' ? 'rotate(180deg)' : 'none' }} />}
      </Box>
    </TableCell>
  );

  return (
    <Box sx={{ '@keyframes fadeInUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } } }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4, animation: 'fadeInUp 0.5s ease' }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
            Quotation Comparison
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Compare vendor quotations side by side and recommend the best option
          </Typography>
        </Box>
      </Box>

      {/* RFQ Selector */}
      <Paper sx={{
        p: 3, borderRadius: '20px', mb: 3,
        background: 'rgba(17,24,39,0.6)',
        border: '1px solid rgba(255,255,255,0.06)',
        animation: 'fadeInUp 0.5s ease 0.1s both',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <CompareArrowsIcon sx={{ color: '#a855f7', fontSize: 24 }} />
          <FormControl sx={{ minWidth: 400 }} size="small">
            <InputLabel>Select RFQ to Compare</InputLabel>
            <Select
              value={selectedRFQId}
              onChange={e => setSelectedRFQId(e.target.value)}
              label="Select RFQ to Compare"
              sx={{ borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.03)' }}
            >
              {rfqsLoading ? (
                <MenuItem disabled>Loading…</MenuItem>
              ) : rfqs.length === 0 ? (
                <MenuItem disabled>No eligible RFQs</MenuItem>
              ) : (
                rfqs.map(rfq => (
                  <MenuItem key={rfq._id} value={rfq._id}>
                    {rfq.title} — <Chip label={rfq.status} size="small" sx={{ ml: 1, fontSize: '0.68rem', height: 20 }} />
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>
        </Box>
      </Paper>

      {/* Summary Cards */}
      {selectedRFQId && sorted.length > 0 && (
        <Grid container spacing={2.5} sx={{ mb: 3, animation: 'fadeInUp 0.5s ease 0.2s both' }}>
          <Grid item xs={12} sm={6}>
            <Paper sx={{
              p: 2.5, borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(16,185,129,0.05))',
              border: '1px solid rgba(16,185,129,0.2)',
              display: 'flex', alignItems: 'center', gap: 2,
            }}>
              <EmojiEventsIcon sx={{ color: '#10b981', fontSize: 32 }} />
              <Box>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Best Price</Typography>
                <Typography variant="subtitle1" sx={{ color: '#10b981', fontWeight: 700 }}>
                  {bestPrice?.vendor?.name || '—'} — {fmt(bestPrice?.totalAmount || 0)}
                </Typography>
              </Box>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Paper sx={{
              p: 2.5, borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(6,182,212,0.1), rgba(6,182,212,0.05))',
              border: '1px solid rgba(6,182,212,0.2)',
              display: 'flex', alignItems: 'center', gap: 2,
            }}>
              <LocalShippingIcon sx={{ color: '#06b6d4', fontSize: 32 }} />
              <Box>
                <Typography variant="caption" sx={{ color: '#6b7280' }}>Fastest Delivery</Typography>
                <Typography variant="subtitle1" sx={{ color: '#06b6d4', fontWeight: 700 }}>
                  {fastestDelivery?.vendor?.name || '—'} — {fastestDelivery?.deliveryDays || '—'} days
                </Typography>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* Comparison Table */}
      {selectedRFQId && (
        <Paper sx={{
          borderRadius: '20px',
          background: 'rgba(17,24,39,0.6)',
          border: '1px solid rgba(255,255,255,0.06)',
          overflow: 'hidden',
          animation: 'fadeInUp 0.5s ease 0.3s both',
        }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    Vendor
                  </TableCell>
                  <SortHeader label="Price/Unit" field="pricePerUnit" />
                  <TableCell sx={{ bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    Quantity
                  </TableCell>
                  <TableCell sx={{ bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    Tax
                  </TableCell>
                  <SortHeader label="Total Cost" field="totalCost" />
                  <SortHeader label="Delivery Days" field="deliveryDays" />
                  <SortHeader label="Rating" field="rating" />
                  <TableCell sx={{ bgcolor: 'rgba(255,255,255,0.02)', color: '#6b7280', fontWeight: 600, fontSize: '0.78rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }} align="right">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {quotLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <TableCell key={j}><Skeleton width={80} sx={{ bgcolor: 'rgba(255,255,255,0.05)' }} /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : sorted.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6, color: '#6b7280' }}>
                      <CompareArrowsIcon sx={{ fontSize: 40, color: '#374151', mb: 1, display: 'block', mx: 'auto' }} />
                      No quotations submitted yet for this RFQ.
                    </TableCell>
                  </TableRow>
                ) : (
                  sorted.map((q) => {
                    const isBestPrice = bestPrice && q._id === bestPrice._id;
                    const isFastest = fastestDelivery && q._id === fastestDelivery._id;
                    return (
                      <TableRow
                        key={q._id}
                        sx={{
                          '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' },
                          '& td': { borderBottom: '1px solid rgba(255,255,255,0.04)', py: 2 },
                          ...(isBestPrice && { background: 'rgba(16,185,129,0.04)', borderLeft: '3px solid #10b981' }),
                          ...(isFastest && !isBestPrice && { background: 'rgba(6,182,212,0.04)', borderLeft: '3px solid #06b6d4' }),
                        }}
                      >
                        <TableCell>
                          <Box>
                            <Typography variant="subtitle2" sx={{ color: '#fff', fontWeight: 600 }}>
                              {q.vendor?.name}
                              {isBestPrice && <Chip label="Best Price" size="small" sx={{ ml: 1, height: 18, fontSize: '0.65rem', bgcolor: 'rgba(16,185,129,0.15)', color: '#10b981', fontWeight: 700 }} />}
                              {isFastest && !isBestPrice && <Chip label="Fastest" size="small" sx={{ ml: 1, height: 18, fontSize: '0.65rem', bgcolor: 'rgba(6,182,212,0.15)', color: '#06b6d4', fontWeight: 700 }} />}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ color: '#d1d5db', fontWeight: 600 }}>{fmt(q.pricePerUnit || 0)}</TableCell>
                        <TableCell sx={{ color: '#d1d5db' }}>{q.quantity}</TableCell>
                        <TableCell sx={{ color: '#f59e0b' }}>{fmt(q.taxAmount || 0)}</TableCell>
                        <TableCell sx={{ color: isBestPrice ? '#10b981' : '#fff', fontWeight: 700, fontSize: '0.95rem' }}>
                          {fmt(q.totalAmount || 0)}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={`${q.deliveryDays || '—'} days`}
                            size="small"
                            sx={{
                              fontWeight: 600, fontSize: '0.75rem',
                              bgcolor: isFastest ? 'rgba(6,182,212,0.15)' : 'rgba(255,255,255,0.06)',
                              color: isFastest ? '#06b6d4' : '#d1d5db',
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Rating value={q.vendor?.rating || 0} readOnly precision={0.1} size="small"
                              sx={{ '& .MuiRating-iconFilled': { color: '#f59e0b' } }} />
                            <Typography variant="caption" sx={{ color: '#f59e0b', fontWeight: 700 }}>
                              {q.vendor?.rating?.toFixed(1) || '—'}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="Recommend this quotation">
                            <Button
                              size="small"
                              startIcon={<ThumbUpIcon sx={{ fontSize: 16 }} />}
                              onClick={() => setRecommendDialog(q)}
                              disabled={q.recommended}
                              sx={{
                                borderRadius: '10px',
                                fontSize: '0.75rem',
                                textTransform: 'none',
                                color: q.recommended ? '#10b981' : '#818cf8',
                                bgcolor: q.recommended ? 'rgba(16,185,129,0.1)' : 'rgba(99,102,241,0.08)',
                                '&:hover': { bgcolor: 'rgba(99,102,241,0.15)' },
                              }}
                            >
                              {q.recommended ? 'Recommended' : 'Recommend'}
                            </Button>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Recommend Confirmation Dialog */}
      <Dialog open={!!recommendDialog} onClose={() => setRecommendDialog(null)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: '#111827', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px' } }}>
        <DialogTitle sx={{ color: '#fff', fontFamily: "'Outfit',sans-serif", fontWeight: 700 }}>Recommend Quotation</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#9ca3af' }}>
            Recommend the quotation from <strong style={{ color: '#fff' }}>{recommendDialog?.vendor?.name}</strong> for{' '}
            <strong style={{ color: '#10b981' }}>{fmt(recommendDialog?.totalAmount || 0)}</strong>?
          </Typography>
          <Typography variant="caption" sx={{ color: '#6b7280', mt: 1, display: 'block' }}>
            This will flag the quotation as recommended for approval.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setRecommendDialog(null)} sx={{ color: 'text.secondary', borderRadius: '10px' }}>Cancel</Button>
          <Button onClick={handleRecommend} variant="contained" disabled={recommending}
            sx={{ borderRadius: '10px', background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}>
            {recommending ? <CircularProgress size={18} color="inherit" /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Toast */}
      <Snackbar open={snack.open} autoHideDuration={4000} onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack(s => ({ ...s, open: false }))} sx={{ borderRadius: '12px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
