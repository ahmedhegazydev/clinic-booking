import { Capacitor } from '@capacitor/core';

// The Android emulator reaches the computer's localhost through 10.0.2.2.
const defaultApi = Capacitor.getPlatform() === 'android' ? 'http://10.0.2.2:3100' : 'http://localhost:3100';

export const API_URL: string = import.meta.env.VITE_API_URL || defaultApi;

// Times are shown in the clinics' time zone, whatever the phone's zone is.
export const CLINIC_TIME_ZONE = 'Africa/Cairo';

export const REMINDER_MINUTES_BEFORE = 60;
