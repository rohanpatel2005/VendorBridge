import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent, Chip, Button,
  Skeleton, Alert, Divider
} from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FormatQuoteOutlinedIcon from '@mui/icons-material/FormatQuoteOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useNavigate } from 'react-router-dom';
import dashboardService from '../../services/dashboardService';
import rfqService from '../../services/rfqService';
import quotationService from '../../services/quotationService';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const statusChipColors = {
  Draft: 'default', Published: 'info', 'Quotation Received': 'secondary',
  'Under Comparison': 'warning', 'Pending Approval': 'warning',
  Approved: 'success', 'PO Generated': 'info', 'Invoice Generated': 'success',
};

const quotationStatusColors = {
  draft: { bg: 'rgba(107,114,128,0.12)', color: '#9ca3af' },
  submitted: { bg: 'rgba(6,182,212,0.12)', color: '#22d3ee' },
  recommended: { bg: 'rgba(245,158,11,0.12)', color: '#fbbf24' },
  approved: { bg: 'rgba(16,185,129,0.12)', color: '#34d399' },
  rejected: { bg: 'rgba(244,63,94,0.12)', color: '#fb7185' },
};

const kpiCards = [
  {
    key: 'assignedRFQs', title: 'Assigned RFQs',
    icon: <DescriptionOutlinedIcon />, color: '#6366f1',
    gradient: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(99,102,241,0.05))',
    borderColor: 'rgba(99,102,241,0.25)',
  },
  {
    key: 'submittedQuotations', title: 'Submitted Quotations',
    icon: <FormatQuoteOutlinedIcon />, color: '#a855f7',
    gradient: 'linear-gradient(135deg, rgba(168,85,247,0.18), rgba(168,85,247,0.05))',
    borderColor: 'rgba(168,85,247,0.25)',
  },
  {
    key: 'approvedPurchaseOrders', title: 'Active POs',
    icon: <ShoppingCartOutlinedIcon />, color: '#06b6d4',
    gradient: 'linear-gradient(135deg, rgba(6,182,212,0.18), rgba(6,182,212,0.05))',
    borderColor: 'rgba(6,182,212,0.25)',
  },
  {
    key: 'generatedInvoices', title: 'My Invoices',
    icon: <ReceiptOutlinedIcon />, color: '#10b981',
    gradient: 'linear-gradient(135deg, rgba(16,185,129,0.18), rgba(16,185,129,0.05))',
    borderColor: 'rgba(16,185,129,0.25)',
  },
];

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, rfqRes, quotRes] = await Promise.all([
        dashboardService.getStats(),
        rfqService.getAll().catch(() => ({ rfqs: [] })),
        quotationService.getQuotations().catch(() => ({ quotations: [] })),
      ]);
      if (dashRes.success) setStats(dashRes.stats);
      setRfqs(rfqRes.rfqs || []);
      setQuotations(quotRes.quotations || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Map quotations by rfqId
  const quotationByRfq = quotations.reduce((acc, q) => {
    const rfqId = typeof q.rfqId === 'object' ? q.rfqId?._id : q.rfqId;
    if (rfqId) acc[rfqId] = q;
    return acc;
  }, {});

  // Quotation status summary
  const qStatusCounts = quotations.reduce((acc, q) => {
    acc[q.status] = (acc[q.status] || 0) + 1;
    return acc;
  }, {});

  const recentRfqs = rfqs.slice(0, 6);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
          <Box sx={{
            p: 1, borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.1))',
            display: 'flex',
          }}>
            <ShoppingCartOutlinedIcon sx={{ color: '#818cf8', fontSize: 24 }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
            Vendor Dashboard
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, ml: 0.5 }}>
          Overview of your RFQs, quotations, and order activity
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }} action={
          <Button size="small" color="inherit" startIcon={<RefreshIcon />} onClick={fetchData}>Retry</Button>
        }>{error}</Alert>
      )}

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {kpiCards.map((kpi) => (
          <Grid item xs={6} sm={3} key={kpi.key}>
            <Card sx={{
              background: kpi.gradient,
              border: `1px solid ${kpi.borderColor}`,
              borderRadius: '20px',
              position: 'relative', overflow: 'hidden',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: `0 20px 40px ${kpi.color}15`,
              },
              '&::before': {
                content: '""', position: 'absolute', top: 0, left: 0, right: 0,
                height: '2px', background: `linear-gradient(90deg, ${kpi.color}, transparent)`,
              },
            }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: `${kpi.color}18`, color: kpi.color, display: 'flex' }}>
                    {kpi.icon}
                  </Box>
                </Box>
                {loading ? (
                  <Box>
                    <Skeleton height={40} width="60%" sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2 }} />
                    <Skeleton height={18} width="80%" sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2, mt: 1 }} />
                  </Box>
                ) : (
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 800, color: '#fff', fontFamily: "'Outfit',sans-serif", lineHeight: 1.1 }}>
                      {stats?.[kpi.key] ?? 0}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.8, fontWeight: 500 }}>
                      {kpi.title}
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Quotation Status Summary */}
      {!loading && Object.keys(qStatusCounts).length > 0 && (
        <Paper sx={{
          p: 2.5, mb: 4, borderRadius: '16px',
          background: 'rgba(17,24,39,0.6)',
          border: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap',
        }}>
          <Typography variant="body2" sx={{ color: '#9ca3af', fontWeight: 600 }}>
            Quotation Status:
          </Typography>
          {Object.entries(qStatusCounts).map(([status, count]) => (
            <Chip
              key={status}
              label={`${status}: ${count}`}
              size="small"
              sx={{
                bgcolor: quotationStatusColors[status]?.bg || 'rgba(255,255,255,0.08)',
                color: quotationStatusColors[status]?.color || '#9ca3af',
                fontWeight: 700, fontSize: '0.75rem', textTransform: 'capitalize',
              }}
            />
          ))}
        </Paper>
      )}

      {/* My Recent RFQs */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <AccessTimeIcon sx={{ color: '#6366f1', fontSize: 20 }} />
          <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Outfit',sans-serif" }}>
            My Recent RFQs
          </Typography>
          {!loading && (
            <Chip label={rfqs.length} size="small"
              sx={{ bgcolor: 'rgba(99,102,241,0.12)', color: '#818cf8', fontWeight: 700 }} />
          )}
        </Box>
        <Button size="small" endIcon={<ArrowForwardIcon />}
          onClick={() => navigate('/my-rfqs')}
          sx={{ color: 'primary.light', textTransform: 'none', fontWeight: 600 }}>
          View All
        </Button>
      </Box>

      {loading ? (
        <Grid container spacing={2}>
          {[0, 1, 2].map((i) => (
            <Grid item xs={12} sm={6} md={4} key={i}>
              <Skeleton variant="rectangular" height={180}
                sx={{ borderRadius: '18px', bgcolor: 'rgba(255,255,255,0.04)' }} />
            </Grid>
          ))}
        </Grid>
      ) : recentRfqs.length === 0 ? (
        <Paper sx={{
          p: 4, borderRadius: '18px',
          background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)',
          textAlign: 'center',
        }}>
          <DescriptionOutlinedIcon sx={{ fontSize: 40, color: '#6366f1', mb: 1 }} />
          <Typography variant="body1" sx={{ color: '#818cf8', fontWeight: 600 }}>No RFQs assigned yet</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            RFQs assigned to you will appear here.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {recentRfqs.map((rfq) => {
            const quotation = quotationByRfq[rfq._id];
            const isDeadlinePassed = rfq.deadline && new Date(rfq.deadline) < new Date();
            return (
              <Grid item xs={12} sm={6} md={4} key={rfq._id}>
                <Paper sx={{
                  p: 3, borderRadius: '18px',
                  background: 'rgba(17,24,39,0.7)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  transition: 'all 0.25s ease',
                  height: '100%', display: 'flex', flexDirection: 'column',
                  '&:hover': {
                    borderColor: 'rgba(99,102,241,0.3)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 30px rgba(99,102,241,0.08)',
                  },
                }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                    <Chip label={rfq.status} size="small"
                      color={statusChipColors[rfq.status] || 'default'}
                      sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                    {isDeadlinePassed && (
                      <Chip label="Expired" size="small"
                        sx={{ bgcolor: 'rgba(244,63,94,0.12)', color: '#fb7185', fontWeight: 600, fontSize: '0.65rem' }} />
                    )}
                  </Box>

                  <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 700, mb: 1, lineHeight: 1.3, flexGrow: 0 }}>
                    {rfq.title}
                  </Typography>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.5 }}>
                    <AccessTimeIcon sx={{ fontSize: 13, color: '#6b7280' }} />
                    <Typography variant="caption" sx={{ color: isDeadlinePassed ? '#f43f5e' : '#9ca3af' }}>
                      Deadline: {fmtDate(rfq.deadline)}
                    </Typography>
                  </Box>

                  <Typography variant="caption" sx={{ color: '#6b7280', mb: 2, display: 'block' }}>
                    {rfq.products?.length || 0} item(s)
                  </Typography>

                  <Box sx={{ flexGrow: 1 }} />

                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.05)', mb: 2 }} />

                  {quotation ? (
                    <Button size="small" variant="outlined" fullWidth
                      onClick={() => navigate(`/submit-quotation/${rfq._id}`)}
                      sx={{
                        borderRadius: '10px', textTransform: 'none', fontWeight: 600,
                        borderColor: 'rgba(168,85,247,0.3)', color: '#c084fc',
                        '&:hover': { bgcolor: 'rgba(168,85,247,0.08)', borderColor: '#a855f7' },
                      }}>
                      View Quotation ({quotation.status})
                    </Button>
                  ) : (
                    <Button size="small" variant="contained" fullWidth
                      disabled={isDeadlinePassed}
                      onClick={() => navigate(`/submit-quotation/${rfq._id}`)}
                      sx={{
                        borderRadius: '10px', textTransform: 'none', fontWeight: 600,
                        background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                        '&:hover': { background: 'linear-gradient(135deg, #4f46e5, #9333ea)' },
                        '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,0.05)', color: '#4b5563' },
                      }}>
                      Submit Quotation
                    </Button>
                  )}
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Box>
  );
}
