import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { saveSession } from '../lib/session-storage';
import { api } from './api';
import session, { signedIn, signedOut } from './session';

export const store = configureStore({
  reducer: { session, [api.reducerPath]: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export async function signIn(dispatch: AppDispatch, session: Parameters<typeof signedIn>[0]) {
  await saveSession(session);
  dispatch(signedIn(session));
}

export async function signOut(dispatch: AppDispatch) {
  await saveSession(null);
  dispatch(signedOut());
  // Drop cached patient data, so the next account doesn't see it.
  dispatch(api.util.resetApiState());
}
