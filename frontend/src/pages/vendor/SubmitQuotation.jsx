import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent, Chip, Button, TextField,
  Skeleton, Alert, Snackbar, Divider, CircularProgress, InputAdornment
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import { useParams, useNavigate } from 'react-router-dom';
import rfqService from '../../services/rfqService';
import quotationService from '../../services/quotationService';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(v);

export default function SubmitQuotation() {
  const { rfqId } = useParams();
  const navigate = useNavigate();

  // List mode states
  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);

  // Form mode states
  const [rfq, setRfq] = useState(null);
  const [existingQuotation, setExistingQuotation] = useState(null);
  const [form, setForm] = useState({
    pricePerUnit: '', quantity: '', deliveryTimeline: '',
    taxAmount: '', notes: '', attachmentUrl: '',
  });
  const [totalAmount, setTotalAmount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const showSnack = (message, severity = 'success') =>
    setSnack({ open: true, message, severity });

  // Auto-calculate total
  useEffect(() => {
    const price = parseFloat(form.pricePerUnit) || 0;
    const qty = parseFloat(form.quantity) || 0;
    const tax = parseFloat(form.taxAmount) || 0;
    setTotalAmount(price * qty + tax);
  }, [form.pricePerUnit, form.quantity, form.taxAmount]);

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (rfqId) {
        // Form mode: load RFQ + check for existing quotation
        const [rfqRes, quotRes] = await Promise.all([
          rfqService.getById(rfqId),
          quotationService.getQuotations({ rfqId }).catch(() => ({ quotations: [] })),
        ]);
        setRfq(rfqRes.rfq || rfqRes);
        const myQuotations = quotRes.quotations || [];
        if (myQuotations.length > 0) {
          const existing = myQuotations[0];
          setExistingQuotation(existing);
          setForm({
            pricePerUnit: existing.price?.toString() || existing.pricePerUnit?.toString() || '',
            quantity: existing.quantity?.toString() || '',
            deliveryTimeline: existing.deliveryDays?.toString() || '',
            taxAmount: existing.taxAmount?.toString() || '',
            notes: existing.notes || '',
            attachmentUrl: (existing.attachments && existing.attachments.length > 0) ? existing.attachments[0] : '',
          });
        }
      } else {
        // List mode: load all RFQs + quotations
        const [rfqRes, quotRes] = await Promise.all([
          rfqService.getAll(),
          quotationService.getQuotations().catch(() => ({ quotations: [] })),
        ]);
        setRfqs(rfqRes.rfqs || []);
        setQuotations(quotRes.quotations || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  }, [rfqId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (status) => {
    if (!form.pricePerUnit || !form.quantity || !form.deliveryTimeline) {
      showSnack('Please fill in all required fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const data = {
        rfq: rfqId,
        pricePerUnit: parseFloat(form.pricePerUnit),
        quantity: parseInt(form.quantity, 10),
        deliveryDays: parseInt(form.deliveryTimeline, 10),
        taxAmount: parseFloat(form.taxAmount) || 0,
        totalAmount,
        notes: form.notes,
        attachments: form.attachmentUrl ? [form.attachmentUrl] : [],
        status,
      };

      if (existingQuotation) {
        await quotationService.updateQuotation(existingQuotation._id, data);
        showSnack(`Quotation ${status === 'draft' ? 'saved as draft' : 'updated'} successfully!`);
      } else {
        await quotationService.submitQuotation(data);
        showSnack(`Quotation ${status === 'draft' ? 'saved as draft' : 'submitted'} successfully!`);
      }

      setTimeout(() => navigate('/my-quotations'), 1200);
    } catch (err) {
      showSnack(err.response?.data?.message || err.message || 'Failed to submit quotation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const isDeadlinePassed = rfq?.deadline && new Date(rfq.deadline) < new Date();

  // Map quotations by rfqId for list mode
  const submittedRfqIds = new Set(
    quotations.map((q) => (typeof q.rfqId === 'object' ? q.rfqId?._id : q.rfqId))
  );
  const availableRfqs = rfqs.filter((r) => !submittedRfqIds.has(r._id));

  // ─── LIST MODE ───────────────────────────────────────────────────────
  if (!rfqId) {
    return (
      <Box>
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Box sx={{
              p: 1, borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.1))',
              display: 'flex',
            }}>
              <SendOutlinedIcon sx={{ color: '#818cf8', fontSize: 24 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
              Submit Quotation
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, ml: 0.5 }}>
            Select an RFQ to submit your quotation
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }}>{error}</Alert>}

        {loading ? (
          <Grid container spacing={2}>
            {[0, 1, 2].map((i) => (
              <Grid item xs={12} sm={6} md={4} key={i}>
                <Skeleton variant="rectangular" height={180}
                  sx={{ borderRadius: '18px', bgcolor: 'rgba(255,255,255,0.04)' }} />
              </Grid>
            ))}
          </Grid>
        ) : availableRfqs.length === 0 ? (
          <Paper sx={{
            p: 4, borderRadius: '18px',
            background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)',
            textAlign: 'center',
          }}>
            <DescriptionOutlinedIcon sx={{ fontSize: 40, color: '#10b981', mb: 1 }} />
            <Typography variant="body1" sx={{ color: '#10b981', fontWeight: 600 }}>All caught up!</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              You've submitted quotations for all assigned RFQs.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {availableRfqs.map((r) => {
              const expired = r.deadline && new Date(r.deadline) < new Date();
              return (
                <Grid item xs={12} sm={6} md={4} key={r._id}>
                  <Card sx={{
                    borderRadius: '18px', background: 'rgba(17,24,39,0.7)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    cursor: expired ? 'default' : 'pointer',
                    transition: 'all 0.25s ease',
                    opacity: expired ? 0.5 : 1,
                    '&:hover': expired ? {} : {
                      borderColor: 'rgba(99,102,241,0.3)',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 8px 30px rgba(99,102,241,0.08)',
                    },
                  }}
                  onClick={() => !expired && navigate(`/submit-quotation/${r._id}`)}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                        <Chip label={r.status} size="small" color="info" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                        {expired && <Chip label="Expired" size="small" sx={{ bgcolor: 'rgba(244,63,94,0.12)', color: '#fb7185', fontWeight: 600, fontSize: '0.65rem' }} />}
                      </Box>
                      <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 700, mb: 1, lineHeight: 1.3 }}>
                        {r.title}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                        <AccessTimeIcon sx={{ fontSize: 14, color: expired ? '#f43f5e' : '#6b7280' }} />
                        <Typography variant="caption" sx={{ color: expired ? '#f43f5e' : '#9ca3af' }}>
                          Deadline: {fmtDate(r.deadline)}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ color: '#6b7280' }}>
                        {r.products?.length || 0} item(s)
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Box>
    );
  }

  // ─── FORM MODE ───────────────────────────────────────────────────────
  return (
    <Box>
      {/* Back Button + Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}
          sx={{ color: '#9ca3af', borderRadius: '10px', textTransform: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' } }}>
          Back
        </Button>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" }}>
            {existingQuotation ? 'Edit Quotation' : 'Submit Quotation'}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {existingQuotation ? 'Update your existing quotation' : 'Fill in your quotation details'}
          </Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }}>{error}</Alert>}

      {isDeadlinePassed && (
        <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mb: 3, borderRadius: '14px' }}>
          The deadline for this RFQ has passed. Submission is disabled.
        </Alert>
      )}

      {loading ? (
        <Box>
          <Skeleton variant="rectangular" height={200} sx={{ borderRadius: '18px', bgcolor: 'rgba(255,255,255,0.04)', mb: 3 }} />
          <Skeleton variant="rectangular" height={400} sx={{ borderRadius: '18px', bgcolor: 'rgba(255,255,255,0.04)' }} />
        </Box>
      ) : (
        <>
          {/* RFQ Summary */}
          {rfq && (
            <Paper sx={{
              p: 3, mb: 3, borderRadius: '18px',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(168,85,247,0.04))',
              border: '1px solid rgba(99,102,241,0.15)',
            }}>
              <Typography variant="subtitle2" sx={{ color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.72rem', mb: 1 }}>
                RFQ Details
              </Typography>
              <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, mb: 1 }}>
                {rfq.title}
              </Typography>
              {rfq.description && (
                <Typography variant="body2" sx={{ color: '#9ca3af', mb: 1.5 }}>
                  {rfq.description}
                </Typography>
              )}
              <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Deadline</Typography>
                  <Typography variant="body2" sx={{ color: isDeadlinePassed ? '#f43f5e' : '#f59e0b', fontWeight: 600 }}>
                    {fmtDate(rfq.deadline)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Items</Typography>
                  <Typography variant="body2" sx={{ color: '#d1d5db', fontWeight: 600 }}>
                    {rfq.products?.length || 0}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Status</Typography>
                  <Chip label={rfq.status} size="small" color="info" sx={{ fontWeight: 600, fontSize: '0.72rem', ml: 0 }} />
                </Box>
              </Box>
              {rfq.products?.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mb: 1.5 }} />
                  <Typography variant="caption" sx={{ color: '#6b7280', fontWeight: 600 }}>Products:</Typography>
                  {rfq.products.map((p, i) => (
                    <Box key={i} sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                      <Typography variant="body2" sx={{ color: '#d1d5db', fontWeight: 600 }}>
                        {p.name || p.productName || `Item ${i + 1}`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#6b7280' }}>
                        Qty: {p.quantity || '—'} · {p.specifications || ''}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Paper>
          )}

          {/* Quotation Form */}
          <Paper sx={{
            p: 4, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: "'Outfit',sans-serif", mb: 3 }}>
              Quotation Details
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Price Per Unit *" type="number" fullWidth
                  value={form.pricePerUnit} onChange={handleChange('pricePerUnit')}
                  disabled={isDeadlinePassed || submitting}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><AttachMoneyIcon sx={{ color: '#6b7280', fontSize: 18 }} /></InputAdornment>,
                  }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Quantity *" type="number" fullWidth
                  value={form.quantity} onChange={handleChange('quantity')}
                  disabled={isDeadlinePassed || submitting}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Delivery Timeline (days) *" type="number" fullWidth
                  value={form.deliveryTimeline} onChange={handleChange('deliveryTimeline')}
                  disabled={isDeadlinePassed || submitting}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Tax Amount" type="number" fullWidth
                  value={form.taxAmount} onChange={handleChange('taxAmount')}
                  disabled={isDeadlinePassed || submitting}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                />
              </Grid>
              <Grid item xs={12}>
                <Paper sx={{
                  p: 2.5, borderRadius: '14px',
                  background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(16,185,129,0.02))',
                  border: '1px solid rgba(16,185,129,0.2)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <Typography variant="body2" sx={{ color: '#9ca3af', fontWeight: 600 }}>
                    Total Amount (auto-calculated)
                  </Typography>
                  <Typography variant="h5" sx={{ color: '#10b981', fontWeight: 800, fontFamily: "'Outfit',sans-serif" }}>
                    {fmt(totalAmount)}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Notes" multiline rows={3} fullWidth
                  value={form.notes} onChange={handleChange('notes')}
                  disabled={isDeadlinePassed || submitting}
                  placeholder="Any additional notes or comments..."
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Attachment URL" fullWidth
                  value={form.attachmentUrl} onChange={handleChange('attachmentUrl')}
                  disabled={isDeadlinePassed || submitting}
                  placeholder="https://example.com/document.pdf"
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                />
              </Grid>
            </Grid>

            <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 3 }} />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button
                variant="outlined"
                startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <SaveOutlinedIcon />}
                onClick={() => handleSubmit('draft')}
                disabled={isDeadlinePassed || submitting}
                sx={{
                  borderRadius: '12px', textTransform: 'none', fontWeight: 600,
                  borderColor: 'rgba(255,255,255,0.15)', color: '#d1d5db', px: 3,
                  '&:hover': { borderColor: 'rgba(255,255,255,0.3)', bgcolor: 'rgba(255,255,255,0.03)' },
                }}
              >
                Save Draft
              </Button>
              <Button
                variant="contained"
                startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <SendOutlinedIcon />}
                onClick={() => handleSubmit('submitted')}
                disabled={isDeadlinePassed || submitting}
                sx={{
                  borderRadius: '12px', textTransform: 'none', fontWeight: 600, px: 3,
                  background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                  boxShadow: '0 4px 14px rgba(99,102,241,0.3)',
                  '&:hover': { background: 'linear-gradient(135deg, #4f46e5, #9333ea)' },
                }}
              >
                {existingQuotation ? 'Update Quotation' : 'Submit Quotation'}
              </Button>
            </Box>
          </Paper>
        </>
      )}

      <Snackbar open={snack.open} autoHideDuration={4000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack((s) => ({ ...s, open: false }))}
          sx={{ borderRadius: '12px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
