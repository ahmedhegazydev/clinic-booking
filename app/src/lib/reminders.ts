import { LocalNotifications } from '@capacitor/local-notifications';
import { REMINDER_MINUTES_BEFORE } from '../config';
import type { Appointment } from '../types';
import { time } from './format';

// A local notification one hour before the visit. It works offline and needs no push server.
export async function scheduleReminder(appointment: Appointment) {
  const at = new Date(new Date(appointment.startsAt).getTime() - REMINDER_MINUTES_BEFORE * 60_000);
  if (at <= new Date()) return;
  try {
    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: appointment.id,
          title: 'ميعادك بعد ساعة',
          body: `${appointment.doctorName} الساعة ${time(appointment.startsAt)} في ${appointment.clinicName}`,
          schedule: { at, allowWhileIdle: true },
        },
      ],
    });
  } catch {
    // Reminders are a convenience; booking must not fail because of them.
  }
}

export async function cancelReminder(appointmentId: number) {
  try {
    await LocalNotifications.cancel({ notifications: [{ id: appointmentId }] });
  } catch {
    // ignore
  }
}
