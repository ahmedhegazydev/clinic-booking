import {
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonLabel,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
  type RefresherEventDetail,
} from '@ionic/react';
import { useState } from 'react';
import StateView from '../components/StateView';
import { errorText } from '../lib/errors';
import { isUpcoming, longDate, money, time } from '../lib/format';
import { cancelReminder } from '../lib/reminders';
import { useCancelMutation, useMyAppointmentsQuery } from '../store/api';
import { useAppSelector } from '../store';
import type { Appointment } from '../types';

export default function AppointmentsPage() {
  const signedIn = useAppSelector((state) => !!state.session.session);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const appointments = useMyAppointmentsQuery(undefined, { skip: !signedIn });
  const [cancel] = useCancelMutation();
  const [showAlert] = useIonAlert();
  const [showToast] = useIonToast();

  // Fixed when the screen opens; pulling to refresh re-renders with fresh data.
  const [now] = useState(() => new Date());
  const upcoming = (appointments.data ?? []).filter((a) => isUpcoming(a, now)).reverse();
  const past = (appointments.data ?? []).filter((a) => !isUpcoming(a, now));
  const shown = tab === 'upcoming' ? upcoming : past;

  const askCancel = (appointment: Appointment) =>
    showAlert({
      header: 'إلغاء الميعاد؟',
      message: `${appointment.doctorName} - ${longDate(appointment.startsAt)} ${time(appointment.startsAt)}`,
      buttons: [
        { text: 'لا', role: 'cancel' },
        {
          text: 'إلغاء الميعاد',
          role: 'destructive',
          handler: () => {
            cancel(appointment.id)
              .unwrap()
              .then(() => {
                cancelReminder(appointment.id);
                showToast({ message: 'تم إلغاء الميعاد', duration: 2000 });
              })
              .catch((error) => showToast({ message: errorText(error), duration: 3000, color: 'danger' }));
          },
        },
      ],
    });

  const refresh = async (event: CustomEvent<RefresherEventDetail>) => {
    await appointments.refetch();
    event.detail.complete();
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>مواعيدي</IonTitle>
        </IonToolbar>
        {signedIn && (
          <IonToolbar>
            <IonSegment value={tab} onIonChange={(event) => setTab(event.detail.value as 'upcoming' | 'past')}>
              <IonSegmentButton value="upcoming">
                <IonLabel>القادمة</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="past">
                <IonLabel>السابقة والملغية</IonLabel>
              </IonSegmentButton>
            </IonSegment>
          </IonToolbar>
        )}
      </IonHeader>
      <IonContent>
        {!signedIn ? (
          <div className="state">
            <p>سجّل دخولك عشان تشوف مواعيدك</p>
            <IonButton routerLink="/login?next=/appointments">تسجيل الدخول</IonButton>
          </div>
        ) : (
          <>
            <IonRefresher slot="fixed" onIonRefresh={refresh}>
              <IonRefresherContent />
            </IonRefresher>
            <StateView
              loading={appointments.isLoading}
              error={appointments.error}
              onRetry={appointments.refetch}
              empty={!appointments.isLoading && shown.length === 0}
              emptyText={tab === 'upcoming' ? 'مفيش مواعيد قادمة' : 'مفيش مواعيد سابقة'}
            />
            {shown.map((appointment) => (
              <IonCard key={appointment.id}>
                <IonCardHeader>
                  <IonCardSubtitle>
                    {longDate(appointment.startsAt)} · {time(appointment.startsAt)}
                  </IonCardSubtitle>
                  <IonCardTitle>{appointment.doctorName}</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  <p>
                    {appointment.specialtyName} · {appointment.clinicName}
                  </p>
                  <p>{appointment.clinicAddress}</p>
                  <p>الكشف {money(appointment.fee)}</p>
                  {appointment.status === 'CANCELLED' && <IonBadge color="medium">ملغي</IonBadge>}
                  {tab === 'upcoming' && (
                    <IonButton fill="outline" color="danger" size="small" onClick={() => askCancel(appointment)}>
                      إلغاء الميعاد
                    </IonButton>
                  )}
                </IonCardContent>
              </IonCard>
            ))}
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
