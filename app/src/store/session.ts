import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Session } from '../types';

type SessionState = { session: Session | null; restored: boolean };

const initialState: SessionState = { session: null, restored: false };

const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    // Called once at startup with whatever secure storage had.
    restored(state, action: PayloadAction<Session | null>) {
      state.session = action.payload;
      state.restored = true;
    },
    signedIn(state, action: PayloadAction<Session>) {
      state.session = action.payload;
    },
    signedOut(state) {
      state.session = null;
    },
  },
});

export const { restored, signedIn, signedOut } = sessionSlice.actions;
export default sessionSlice.reducer;
