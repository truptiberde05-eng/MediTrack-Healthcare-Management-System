import { CssBaseline, ThemeProvider } from '@mui/material';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { sessionExpired } from './features/auth/authSlice';
import { setUnauthorizedHandler } from './services/apiClient';
import { store } from './store';
import theme from './theme';

// When any API call is answered with 401, log the user out (see apiClient.ts).
setUnauthorizedHandler(() => store.dispatch(sessionExpired()));

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ThemeProvider>
    </Provider>
  </StrictMode>,
);
