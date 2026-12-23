import { createTheme } from '@mui/material/styles';

/** Light healthcare theme: white / light-grey surfaces with professional blue and teal accents. */
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#0F6CBD', dark: '#0B4F8A', light: '#4C97D6', contrastText: '#FFFFFF' },
    secondary: { main: '#0E9F8E', dark: '#0A776A', light: '#4CC2B3', contrastText: '#FFFFFF' },
    success: { main: '#2E7D32' },
    warning: { main: '#ED8B00' },
    error: { main: '#D32F2F' },
    info: { main: '#0288D1' },
    background: { default: '#F4F7FA', paper: '#FFFFFF' },
    text: { primary: '#1B2A3A', secondary: '#5B6B7B' },
    divider: '#E3E9EF',
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.01em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: '1px solid #E3E9EF', borderRadius: 14 } },
    },
    MuiPaper: { styleOverrides: { outlined: { borderColor: '#E3E9EF' } } },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, color: '#5B6B7B', backgroundColor: '#F8FAFC', whiteSpace: 'nowrap' },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { '&:last-child td': { borderBottom: 0 } } },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 16 } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
  },
});

export default theme;
