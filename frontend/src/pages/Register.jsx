import React, { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  TextField,
  Button,
  Box,
  Typography,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
  Link,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import useAuth from '../hooks/useAuth';
import AuthLayout from '../layouts/AuthLayout';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  // States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Vendor'); // Default role as Vendor
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Toggle password visibility
  const handleClickShowPassword = () => setShowPassword(!showPassword);

  // Validate form locally
  const validateForm = () => {
    const errors = {};

    if (!name || name.trim() === '') {
      errors.name = 'Name is required';
    }

    if (!email) {
      errors.email = 'Email is required';
    } else {
      const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
      if (!emailRegex.test(email)) {
        errors.email = 'Please enter a valid email address';
      }
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    if (!role) {
      errors.role = 'Role is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const result = await register(name, email, password, role);
      if (result.success) {
        navigate('/'); // Redirect to dashboard/home
      } else {
        // Handle server errors
        if (result.errors) {
          if (typeof result.errors === 'object') {
            setFieldErrors(result.errors);
            // If there's a general message, set it
            if (result.errors.message) {
              setFormError(result.errors.message);
            }
          } else {
            setFormError(result.errors);
          }
        } else {
          setFormError('Registration failed. Please review the details provided.');
        }
      }
    } catch (err) {
      setFormError('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Register an account on VendorBridge ERP"
    >
      {formError && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '12px' }}>
          {formError}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit} noValidate>
        {/* Full Name */}
        <TextField
          margin="normal"
          required
          id="name"
          label="Full Name"
          name="name"
          autoComplete="name"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={!!fieldErrors.name}
          helperText={fieldErrors.name}
          sx={{ mb: 2 }}
        />

        {/* Email Address */}
        <TextField
          margin="normal"
          required
          id="email"
          label="Email Address"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={!!fieldErrors.email}
          helperText={fieldErrors.email}
          sx={{ mb: 2 }}
        />

        {/* Password */}
        <TextField
          margin="normal"
          required
          name="password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          id="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={!!fieldErrors.password}
          helperText={fieldErrors.password}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label="toggle password visibility"
                  onClick={handleClickShowPassword}
                  edge="end"
                >
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
          sx={{ mb: 2 }}
        />

        {/* Role Select Dropdown */}
        <FormControl fullWidth margin="normal" error={!!fieldErrors.role} sx={{ mb: 4 }}>
          <InputLabel id="role-label">System Role</InputLabel>
          <Select
            labelId="role-label"
            id="role"
            value={role}
            label="System Role"
            onChange={(e) => setRole(e.target.value)}
          >
            <MenuItem value="Vendor">Vendor</MenuItem>
            <MenuItem value="Procurement Officer">Procurement Officer</MenuItem>
            <MenuItem value="Manager">Manager</MenuItem>
            <MenuItem value="Admin">Admin</MenuItem>
          </Select>
          {fieldErrors.role && <FormHelperText>{fieldErrors.role}</FormHelperText>}
        </FormControl>

        {/* Submit button */}
        <Button
          type="submit"
          fullWidth
          variant="contained"
          size="large"
          disabled={isSubmitting}
          startIcon={!isSubmitting && <PersonAddIcon />}
          sx={{ mb: 3, py: 1.5 }}
        >
          {isSubmitting ? <CircularProgress size={24} color="inherit" /> : 'Create Account'}
        </Button>

        {/* Login navigation link */}
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Already have an account?{' '}
            <Link
              component={RouterLink}
              to="/login"
              sx={{
                color: 'primary.light',
                textDecoration: 'none',
                fontWeight: 600,
                '&:hover': { textDecoration: 'underline' },
              }}
            >
              Sign In
            </Link>
          </Typography>
        </Box>
      </Box>
    </AuthLayout>
  );
};

export default Register;
