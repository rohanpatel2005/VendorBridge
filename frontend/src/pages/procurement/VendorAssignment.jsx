import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, TextField, InputAdornment, Chip,
  Button, List, ListItem, ListItemButton, ListItemText, Autocomplete,
  Divider, Snackbar, Alert, CircularProgress, Skeleton
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PublishIcon from '@mui/icons-material/Publish';
import SaveIcon from '@mui/icons-material/Save';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import rfqService from '../../services/rfqService';
import vendorService from '../../services/vendorService';

const statusColors = { Open: 'success', Closed: 'error', Draft: 'default', Published: 'info' };

export default function VendorAssignment() {
  const [rfqs, setRfqs] = useState([]);
  const [rfqsLoading, setRfqsLoading] = useState(true);
  const [selectedRFQ, setSelectedRFQ] = useState(null);
  const [rfqSearch, setRfqSearch] = useState('');

  const [vendors, setVendors] = useState([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [selectedVendors, setSelectedVendors] = useState([]);

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const showSnack = (message, severity = 'success') => setSnack({ open: true, message, severity });

  // Fetch RFQs
  const fetchRFQs = useCallback(async () => {
    setRfqsLoading(true);
    try {
      const data = await rfqService.getAll({ limit: 100 });
      setRfqs(data.rfqs || []);
    } catch {
      showSnack('Failed to load RFQs', 'error');
    } finally {
      setRfqsLoading(false);
    }
  }, []);

  // Fetch all vendors
  const fetchVendors = useCallback(async () => {
    setVendorsLoading(true);
    try {
      const data = await vendorService.getAll({ limit: 200, status: 'Active' });
      setVendors(data.vendors || []);
    } catch {
      showSnack('Failed to load vendors', 'error');
    } finally {
      setVendorsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRFQs();
    fetchVendors();
  }, [fetchRFQs, fetchVendors]);

  // Select an RFQ
  const handleSelectRFQ = (rfq) => {
    setSelectedRFQ(rfq);
    // Pre-populate assigned vendors
    const assigned = rfq.assignedVendors || [];
    const vendorObjs = vendors.filter(v => assigned.includes(v._id) || assigned.some(av => av._id === v._id));
    setSelectedVendors(vendorObjs);
  };

  // Save vendor assignment
  const handleSaveAssignment = async () => {
    if (!selectedRFQ) return;
    setSaving(true);
    try {
      await rfqService.assignVendors(selectedRFQ._id, selectedVendors.map(v => v._id));
      showSnack('Vendors assigned successfully!');
      fetchRFQs();
    } catch (err) {
      showSnack(err.response?.data?.message || 'Failed to assign vendors.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Publish RFQ
  const handlePublish = async () => {
    if (!selectedRFQ || selectedVendors.length === 0) {
      showSnack('Assign at least one vendor before publishing.', 'warning');
      return;
    }
    setPublishing(true);
    try {
      // Save vendors first, then publish
      await rfqService.assignVendors(selectedRFQ._id, selectedVendors.map(v => v._id));
      await rfqService.publishRFQ(selectedRFQ._id);
      showSnack('RFQ published and sent to vendors!');
      fetchRFQs();
      setSelectedRFQ(null);
    } catch (err) {
      showSnack(err.response?.data?.message || 'Failed to publish RFQ.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const filteredRFQs = rfqs.filter(r =>
    r.title?.toLowerCase().includes(rfqSearch.toLowerCase())
  );

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  return (
    <Box sx={{ '@keyframes fadeInUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } } }}>
      {/* Header */}
      <Box sx={{ mb: 4, animation: 'fadeInUp 0.5s ease' }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
          Vendor Assignment
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Assign vendors to RFQs and publish for bidding
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Left: RFQ List */}
        <Grid item xs={12} md={5}>
          <Paper sx={{
            borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            overflow: 'hidden',
            animation: 'fadeInUp 0.5s ease 0.1s both',
          }}>
            <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 2 }}>
                Select RFQ
              </Typography>
              <TextField
                placeholder="Search RFQs…"
                value={rfqSearch}
                onChange={e => setRfqSearch(e.target.value)}
                size="small"
                fullWidth
                InputProps={{
                  startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: '#6b7280', fontSize: 18 }} /></InputAdornment>
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.03)' } }}
              />
            </Box>
            <List sx={{ maxHeight: 500, overflowY: 'auto', py: 0 }}>
              {rfqsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <ListItem key={i} sx={{ px: 2.5, py: 2 }}>
                    <Skeleton variant="text" width="100%" height={30} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
                  </ListItem>
                ))
              ) : filteredRFQs.length === 0 ? (
                <Box sx={{ p: 4, textAlign: 'center' }}>
                  <DescriptionOutlinedIcon sx={{ fontSize: 40, color: '#374151', mb: 1 }} />
                  <Typography variant="body2" sx={{ color: '#6b7280' }}>No RFQs found</Typography>
                </Box>
              ) : (
                filteredRFQs.map(rfq => (
                  <ListItem key={rfq._id} disablePadding>
                    <ListItemButton
                      selected={selectedRFQ?._id === rfq._id}
                      onClick={() => handleSelectRFQ(rfq)}
                      sx={{
                        px: 2.5, py: 2,
                        borderBottom: '1px solid rgba(255,255,255,0.04)',
                        '&.Mui-selected': {
                          bgcolor: 'rgba(99,102,241,0.08)',
                          borderLeft: '3px solid #6366f1',
                        },
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.03)' },
                      }}
                    >
                      <ListItemText
                        primary={rfq.title}
                        secondary={`Qty: ${rfq.quantity} • ${fmtDate(rfq.deadline)} • ${rfq.assignedVendors?.length || 0} vendors`}
                        primaryTypographyProps={{ color: '#f3f4f6', fontWeight: 600, fontSize: '0.9rem' }}
                        secondaryTypographyProps={{ color: '#6b7280', fontSize: '0.78rem' }}
                      />
                      <Chip label={rfq.status} size="small" color={statusColors[rfq.status]} sx={{ fontWeight: 600, fontSize: '0.68rem', ml: 1 }} />
                    </ListItemButton>
                  </ListItem>
                ))
              )}
            </List>
          </Paper>
        </Grid>

        {/* Right: Assignment Panel */}
        <Grid item xs={12} md={7}>
          {selectedRFQ ? (
            <Paper sx={{
              borderRadius: '20px',
              background: 'rgba(17,24,39,0.6)',
              border: '1px solid rgba(255,255,255,0.06)',
              p: 3,
              animation: 'fadeInUp 0.3s ease',
            }}>
              {/* RFQ Details */}
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif", mb: 0.5 }}>
                {selectedRFQ.title}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Chip label={selectedRFQ.status} size="small" color={statusColors[selectedRFQ.status]} sx={{ fontWeight: 600 }} />
                <Chip label={`Qty: ${selectedRFQ.quantity}`} size="small" sx={{ bgcolor: 'rgba(99,102,241,0.1)', color: '#818cf8', fontWeight: 600 }} />
              </Box>

              {selectedRFQ.description && (
                <Typography variant="body2" sx={{ color: '#9ca3af', mb: 2 }}>
                  {selectedRFQ.description}
                </Typography>
              )}

              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Deadline</Typography>
                  <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: 600 }}>{fmtDate(selectedRFQ.deadline)}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" sx={{ color: '#6b7280' }}>Created By</Typography>
                  <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: 600 }}>{selectedRFQ.createdBy?.name || '—'}</Typography>
                </Grid>
              </Grid>

              {/* Product Items */}
              {selectedRFQ.productItems?.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="caption" sx={{ color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', mb: 1 }}>
                    Product Items
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selectedRFQ.productItems.map((item, i) => (
                      <Chip key={i} label={`${item.name} (×${item.quantity} ${item.unit})`} size="small"
                        sx={{ bgcolor: 'rgba(99,102,241,0.1)', color: '#818cf8', fontSize: '0.75rem' }} />
                    ))}
                  </Box>
                </Box>
              )}

              <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 3 }} />

              {/* Vendor Assignment */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <GroupAddIcon sx={{ color: '#a855f7', fontSize: 20 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>
                  Assign Vendors
                </Typography>
              </Box>

              <Autocomplete
                multiple
                options={vendors}
                value={selectedVendors}
                onChange={(_, newValue) => setSelectedVendors(newValue)}
                getOptionLabel={(option) => `${option.name} (${option.category || 'General'})`}
                isOptionEqualToValue={(option, value) => option._id === value._id}
                loading={vendorsLoading}
                renderTags={(value, getTagProps) =>
                  value.map((vendor, index) => (
                    <Chip
                      key={vendor._id}
                      label={vendor.name}
                      size="small"
                      {...getTagProps({ index })}
                      sx={{
                        bgcolor: 'rgba(99,102,241,0.15)',
                        color: '#818cf8',
                        fontWeight: 600,
                        '& .MuiChip-deleteIcon': { color: '#818cf8', '&:hover': { color: '#f43f5e' } },
                      }}
                    />
                  ))
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    placeholder="Search and select vendors…"
                    size="small"
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                  />
                )}
                sx={{ mb: 3 }}
              />

              {/* Action Buttons */}
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  variant="outlined"
                  startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                  onClick={handleSaveAssignment}
                  disabled={saving || publishing}
                  sx={{
                    borderRadius: '12px',
                    borderColor: 'rgba(99,102,241,0.4)',
                    color: '#818cf8',
                    '&:hover': { borderColor: '#6366f1', bgcolor: 'rgba(99,102,241,0.08)' },
                    flex: 1,
                  }}
                >
                  Save Assignment
                </Button>
                {selectedVendors.length > 0 && (selectedRFQ.status === 'Draft' || selectedRFQ.status === 'Open') && (
                  <Button
                    variant="contained"
                    startIcon={publishing ? <CircularProgress size={16} color="inherit" /> : <PublishIcon />}
                    onClick={handlePublish}
                    disabled={saving || publishing}
                    sx={{
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #a855f7, #9333ea)',
                      boxShadow: '0 4px 14px rgba(168,85,247,0.35)',
                      flex: 1,
                    }}
                  >
                    Publish RFQ
                  </Button>
                )}
              </Box>
            </Paper>
          ) : (
            <Paper sx={{
              borderRadius: '20px',
              background: 'rgba(17,24,39,0.6)',
              border: '1px solid rgba(255,255,255,0.06)',
              p: 6, textAlign: 'center',
              animation: 'fadeInUp 0.5s ease 0.2s both',
            }}>
              <GroupAddIcon sx={{ fontSize: 60, color: '#374151', mb: 2 }} />
              <Typography variant="h6" sx={{ color: '#6b7280', fontWeight: 600, mb: 1 }}>
                Select an RFQ
              </Typography>
              <Typography variant="body2" sx={{ color: '#4b5563' }}>
                Choose an RFQ from the left panel to assign vendors
              </Typography>
            </Paper>
          )}
        </Grid>
      </Grid>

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
