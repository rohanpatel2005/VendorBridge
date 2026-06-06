import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Switch, TextField, Button,
  Divider, Snackbar, Alert, FormControlLabel, Select, MenuItem,
  FormControl, InputLabel
} from '@mui/material';
import {
  SettingsOutlined, NotificationsOutlined, PaletteOutlined, SaveOutlined
} from '@mui/icons-material';

const defaultSettings = {
  // General
  companyName: 'VendorBridge ERP',
  currency: 'INR',
  dateFormat: 'DD/MM/YYYY',
  timezone: 'Asia/Kolkata',
  // Notifications
  emailNotifications: true,
  pushNotifications: true,
  rfqAlerts: true,
  approvalAlerts: true,
  invoiceAlerts: true,
  // Display
  compactMode: false,
  animationsEnabled: true,
  showWelcomeBanner: true,
};

export default function Settings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('vendorbridge_settings');
    if (saved) {
      try {
        setSettings(prev => ({ ...prev, ...JSON.parse(saved) }));
      } catch { /* ignore */ }
    }
  }, []);

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    localStorage.setItem('vendorbridge_settings', JSON.stringify(settings));
    setSnack({ open: true, message: 'Settings saved successfully!', severity: 'success' });
  };

  const handleReset = () => {
    setSettings(defaultSettings);
    localStorage.removeItem('vendorbridge_settings');
    setSnack({ open: true, message: 'Settings reset to defaults.', severity: 'info' });
  };

  const SectionHeader = ({ icon, title, subtitle }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
      <Box sx={{
        width: 40, height: 40, borderRadius: '10px', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.1))',
      }}>
        {React.cloneElement(icon, { sx: { color: '#818cf8', fontSize: 20 } })}
      </Box>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>{title}</Typography>
        <Typography variant="caption" sx={{ color: '#6b7280' }}>{subtitle}</Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ '@keyframes fadeInUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } } }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4, animation: 'fadeInUp 0.5s ease' }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>Settings</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Configure system preferences and notifications</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button onClick={handleReset} variant="outlined"
            sx={{ borderRadius: '12px', borderColor: 'rgba(255,255,255,0.15)', color: '#9ca3af', '&:hover': { borderColor: '#f43f5e', color: '#f43f5e' } }}>
            Reset
          </Button>
          <Button onClick={handleSave} variant="contained" startIcon={<SaveOutlined />}
            sx={{ borderRadius: '12px', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 4px 14px rgba(99,102,241,0.35)' }}>
            Save Changes
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* General Settings */}
        <Grid item xs={12} md={6}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.5s ease 0.1s both',
          }}>
            <SectionHeader icon={<SettingsOutlined />} title="General Settings" subtitle="Basic application configuration" />
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField label="Company Name" fullWidth value={settings.companyName}
                  onChange={e => handleChange('companyName', e.target.value)} size="small"
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth size="small">
                  <InputLabel>Currency</InputLabel>
                  <Select value={settings.currency} onChange={e => handleChange('currency', e.target.value)} label="Currency" sx={{ borderRadius: '10px' }}>
                    <MenuItem value="INR">INR (₹)</MenuItem>
                    <MenuItem value="USD">USD ($)</MenuItem>
                    <MenuItem value="EUR">EUR (€)</MenuItem>
                    <MenuItem value="GBP">GBP (£)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth size="small">
                  <InputLabel>Date Format</InputLabel>
                  <Select value={settings.dateFormat} onChange={e => handleChange('dateFormat', e.target.value)} label="Date Format" sx={{ borderRadius: '10px' }}>
                    <MenuItem value="DD/MM/YYYY">DD/MM/YYYY</MenuItem>
                    <MenuItem value="MM/DD/YYYY">MM/DD/YYYY</MenuItem>
                    <MenuItem value="YYYY-MM-DD">YYYY-MM-DD</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth size="small">
                  <InputLabel>Timezone</InputLabel>
                  <Select value={settings.timezone} onChange={e => handleChange('timezone', e.target.value)} label="Timezone" sx={{ borderRadius: '10px' }}>
                    <MenuItem value="Asia/Kolkata">Asia/Kolkata (IST)</MenuItem>
                    <MenuItem value="America/New_York">America/New_York (EST)</MenuItem>
                    <MenuItem value="Europe/London">Europe/London (GMT)</MenuItem>
                    <MenuItem value="Asia/Tokyo">Asia/Tokyo (JST)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Notification Preferences */}
        <Grid item xs={12} md={6}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.5s ease 0.2s both',
          }}>
            <SectionHeader icon={<NotificationsOutlined />} title="Notification Preferences" subtitle="Control how you receive alerts" />
            {[
              { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive alerts via email' },
              { key: 'pushNotifications', label: 'Push Notifications', desc: 'Browser push notifications' },
              { key: 'rfqAlerts', label: 'RFQ Alerts', desc: 'Notify on new RFQ activity' },
              { key: 'approvalAlerts', label: 'Approval Alerts', desc: 'Notify on approval updates' },
              { key: 'invoiceAlerts', label: 'Invoice Alerts', desc: 'Notify on invoice events' },
            ].map((item, i) => (
              <React.Fragment key={item.key}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
                  <Box>
                    <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: 500 }}>{item.label}</Typography>
                    <Typography variant="caption" sx={{ color: '#6b7280' }}>{item.desc}</Typography>
                  </Box>
                  <Switch
                    checked={settings[item.key]}
                    onChange={(e) => handleChange(item.key, e.target.checked)}
                    sx={{
                      '& .MuiSwitch-switchBase.Mui-checked': { color: '#6366f1' },
                      '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: '#6366f1' },
                    }}
                  />
                </Box>
                {i < 4 && <Divider sx={{ borderColor: 'rgba(255,255,255,0.04)' }} />}
              </React.Fragment>
            ))}
          </Paper>
        </Grid>

        {/* Display Settings */}
        <Grid item xs={12}>
          <Paper sx={{
            p: 3, borderRadius: '20px',
            background: 'rgba(17,24,39,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeInUp 0.5s ease 0.3s both',
          }}>
            <SectionHeader icon={<PaletteOutlined />} title="Display Settings" subtitle="Customize the look and feel" />
            <Grid container spacing={3}>
              {[
                { key: 'compactMode', label: 'Compact Mode', desc: 'Use tighter spacing across the interface' },
                { key: 'animationsEnabled', label: 'Animations', desc: 'Enable smooth transitions and micro-animations' },
                { key: 'showWelcomeBanner', label: 'Welcome Banner', desc: 'Show welcome message on dashboard' },
              ].map((item) => (
                <Grid item xs={12} sm={4} key={item.key}>
                  <Paper sx={{
                    p: 2.5, borderRadius: '14px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    transition: 'border-color 0.2s',
                    '&:hover': { borderColor: 'rgba(99,102,241,0.3)' },
                  }}>
                    <FormControlLabel
                      control={
                        <Switch checked={settings[item.key]} onChange={(e) => handleChange(item.key, e.target.checked)}
                          sx={{
                            '& .MuiSwitch-switchBase.Mui-checked': { color: '#a855f7' },
                            '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: '#a855f7' },
                          }} />
                      }
                      label=""
                      sx={{ m: 0, mb: 1 }}
                    />
                    <Typography variant="body2" sx={{ color: '#f3f4f6', fontWeight: 600 }}>{item.label}</Typography>
                    <Typography variant="caption" sx={{ color: '#6b7280' }}>{item.desc}</Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* Toast */}
      <Snackbar open={snack.open} autoHideDuration={3500} onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack(s => ({ ...s, open: false }))} sx={{ borderRadius: '12px' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
