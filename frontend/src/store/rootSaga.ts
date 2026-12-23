import { all } from 'redux-saga/effects';
import appointmentsSaga from '../features/appointments/appointmentsSaga';
import authSaga from '../features/auth/authSaga';
import billingSaga from '../features/billing/billingSaga';
import dashboardSaga from '../features/dashboard/dashboardSaga';
import doctorsSaga from '../features/doctors/doctorsSaga';
import encountersSaga from '../features/encounters/encountersSaga';
import patientsSaga from '../features/patients/patientsSaga';
import usersSaga from '../features/users/usersSaga';

/** Starts every feature's watcher sagas. Each one listens for its own *Request actions. */
export default function* rootSaga() {
  yield all([
    authSaga(),
    patientsSaga(),
    doctorsSaga(),
    appointmentsSaga(),
    encountersSaga(),
    billingSaga(),
    dashboardSaga(),
    usersSaga(),
  ]);
}
