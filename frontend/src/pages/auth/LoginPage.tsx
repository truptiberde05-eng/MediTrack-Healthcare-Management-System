import { yupResolver } from '@hookform/resolvers/yup';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { Alert, Box, Button, Chip, CircularProgress, IconButton, InputAdornment, Paper, Typography } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation } from 'react-router-dom';
import { ControlledTextField } from '../../components/common/FormFields';
import { loginRequest } from '../../features/auth/authSlice';
import { homeFor } from '../../routes/permissions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { loginSchema, type LoginFormValues } from '../../validation/schemas';

/** Demo logins (the passwords are the ones YOU set in backend/config/application.properties). */
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@meditrack.com' },
  { label: 'Doctor', email: 'doctor@meditrack.com' },
  { label: 'Receptionist', email: 'reception@meditrack.com' },
];

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { user, loginStatus, loginError } = useAppSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);

  const { control, handleSubmit, setValue } = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  });

  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/login' ? from : homeFor(user.role)} replace />;
  }

  const loading = loginStatus === 'loading';
  const onSubmit = (values: LoginFormValues) => dispatch(loginRequest({ email: values.email.trim(), password: values.password }));

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' }, bgcolor: 'background.default' }}>
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'center',
          px: 8,
          color: 'common.white',
          background: (theme) => `linear-gradient(145deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 55%, ${theme.palette.secondary.main} 120%)`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4 }}>
          <Box sx={{ width: 48, height: 48, borderRadius: 2.5, bgcolor: 'rgba(255,255,255,0.18)', display: 'grid', placeItems: 'center' }}>
            <LocalHospitalIcon />
          </Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            MediTrack
          </Typography>
        </Box>
        <Typography variant="h4" sx={{ maxWidth: 480, mb: 2 }}>
          One place for patients, appointments, clinical notes and billing.
        </Typography>
        <Typography sx={{ maxWidth: 460, opacity: 0.85 }}>
          A clinic management system with role-based access for administrators, doctors and receptionists.
        </Typography>
        <Typography variant="caption" sx={{ mt: 6, opacity: 0.75 }}>
          Demo project. All data is fictional.
        </Typography>
      </Box>

      <Box sx={{ display: 'grid', placeItems: 'center', p: { xs: 2, sm: 4 } }}>
        <Paper variant="outlined" sx={{ p: { xs: 3, sm: 5 }, width: '100%', maxWidth: 440, borderRadius: 4 }}>
          <Typography variant="h5" component="h1" sx={{ mb: 0.5 }}>
            Sign in
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Use your MediTrack account to continue.
          </Typography>

          {loginError && (
            <Alert severity="error" sx={{ mb: 2 }} role="alert">
              {loginError}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={{ display: 'grid', gap: 2 }}>
            <ControlledTextField<LoginFormValues> name="email" control={control} label="Email" type="email" autoComplete="username" autoFocus />
            <ControlledTextField<LoginFormValues>
              name="password"
              control={control}
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((v) => !v)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button type="submit" variant="contained" size="large" disabled={loading} startIcon={loading ? <CircularProgress size={18} color="inherit" /> : undefined}>
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </Box>

          <Box sx={{ mt: 3 }}>
            <Typography variant="caption" color="text.secondary">
              Demo accounts (click to fill the email):
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
              {DEMO_ACCOUNTS.map((account) => (
                <Chip
                  key={account.email}
                  label={account.label}
                  size="small"
                  variant="outlined"
                  onClick={() => setValue('email', account.email, { shouldValidate: true })}
                />
              ))}
            </Box>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
