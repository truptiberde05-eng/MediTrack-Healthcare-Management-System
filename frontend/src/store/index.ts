import { combineReducers, configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import appointments from '../features/appointments/appointmentsSlice';
import auth from '../features/auth/authSlice';
import billing from '../features/billing/billingSlice';
import dashboard from '../features/dashboard/dashboardSlice';
import doctors from '../features/doctors/doctorsSlice';
import encounters from '../features/encounters/encountersSlice';
import patients from '../features/patients/patientsSlice';
import ui from '../features/ui/uiSlice';
import users from '../features/users/usersSlice';
import rootSaga from './rootSaga';

export const rootReducer = combineReducers({
  auth,
  patients,
  doctors,
  appointments,
  encounters,
  billing,
  dashboard,
  users,
  ui,
});

export type RootState = ReturnType<typeof rootReducer>;

/** A factory (instead of one global store) so that tests can create a fresh store each time. */
export function setupStore(preloadedState?: Partial<RootState>) {
  const sagaMiddleware = createSagaMiddleware();
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware({ thunk: false }).concat(sagaMiddleware),
  });
  sagaMiddleware.run(rootSaga);
  return store;
}

export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];

export const store = setupStore();
