import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { callOutline, locationOutline, timeOutline } from 'ionicons/icons';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StateView from '../components/StateView';
import { errorText } from '../lib/errors';
import { initials, longDate, money, time, upcomingDays } from '../lib/format';
import { scheduleReminder } from '../lib/reminders';
import { useBookMutation, useDoctorQuery, useSlotsQuery } from '../store/api';
import { useAppSelector } from '../store';

const DAYS_SHOWN = 14;

export default function DoctorPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const signedIn = useAppSelector((state) => !!state.session.session);
  const [days] = useState(() => upcomingDays(new Date(), DAYS_SHOWN));
  const [date, setDate] = useState(days[0].date);
  const [picked, setPicked] = useState<string | null>(null);

  const doctor = useDoctorQuery(id);
  const slots = useSlotsQuery({ doctorId: id, date });
  const [book, booking] = useBookMutation();
  const [showAlert] = useIonAlert();
  const [showToast] = useIonToast();

  const pickDay = (value: string) => {
    setDate(value);
    setPicked(null);
  };

  const confirm = () => {
    if (!picked || !doctor.data) return;
    if (!signedIn) {
      navigate(`/login?next=${encodeURIComponent(`/doctors/${id}`)}`);
      return;
    }
    showAlert({
      header: 'تأكيد الحجز',
      message: `${doctor.data.name}\n${longDate(picked)} الساعة ${time(picked)}\nالكشف ${money(doctor.data.fee)} (يُدفع في العيادة)`,
      buttons: [
        { text: 'رجوع', role: 'cancel' },
        {
          text: 'احجز',
          handler: () => {
            book({ doctorId: id, startsAt: picked })
              .unwrap()
              .then((appointment) => {
                // Don't wait for the notification permission prompt: the patient may leave it open.
                void scheduleReminder(appointment);
                setPicked(null);
                showToast({ message: 'تم الحجز. هنفكرك قبل الميعاد بساعة', duration: 2500, color: 'success' });
                navigate('/appointments');
              })
              .catch((error) => {
                setPicked(null);
                showToast({ message: errorText(error), duration: 3000, color: 'danger' });
              });
          },
        },
      ],
    });
  };

  const free = slots.data?.filter((slot) => slot.available) ?? [];

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/doctors" text="" />
          </IonButtons>
          <IonTitle>{doctor.data?.name ?? 'الدكتور'}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <StateView loading={doctor.isLoading} error={doctor.error} onRetry={doctor.refetch} />
        {doctor.data && (
          <>
            <div className="doctor-hero">
              <div className="avatar large">
                {doctor.data.photoUrl ? <img src={doctor.data.photoUrl} alt="" /> : <span>{initials(doctor.data.name)}</span>}
              </div>
              <h1>{doctor.data.name}</h1>
              <p>{doctor.data.title}</p>
              <p className="fee">الكشف {money(doctor.data.fee)}</p>
            </div>
            <IonList inset>
              <IonItem>
                <IonIcon icon={locationOutline} slot="start" />
                <IonLabel className="ion-text-wrap">
                  <h3>{doctor.data.clinic?.name}</h3>
                  <p>{doctor.data.clinic?.address}</p>
                </IonLabel>
              </IonItem>
              {doctor.data.clinic?.phone && (
                <IonItem href={`tel:${doctor.data.clinic.phone}`}>
                  <IonIcon icon={callOutline} slot="start" />
                  <IonLabel>{doctor.data.clinic.phone}</IonLabel>
                </IonItem>
              )}
              <IonItem>
                <IonIcon icon={timeOutline} slot="start" />
                <IonLabel>مدة الكشف {doctor.data.slotMinutes} دقيقة</IonLabel>
              </IonItem>
            </IonList>
            {doctor.data.bio && <p className="bio">{doctor.data.bio}</p>}

            <h2 className="section-title">اختار اليوم</h2>
            <div className="days">
              {days.map((day) => (
                <button key={day.date} className={day.date === date ? 'day selected' : 'day'} onClick={() => pickDay(day.date)}>
                  <strong>{day.weekday}</strong>
                  <span>{day.day}</span>
                </button>
              ))}
            </div>

            <h2 className="section-title">المواعيد المتاحة</h2>
            <StateView
              loading={slots.isFetching}
              error={slots.error}
              onRetry={slots.refetch}
              empty={!slots.isFetching && free.length === 0}
              emptyText="مفيش مواعيد متاحة في اليوم ده"
            />
            {!slots.isFetching && (
              <div className="slots">
                {slots.data?.map((slot) => (
                  <button
                    key={slot.startsAt}
                    disabled={!slot.available}
                    className={slot.startsAt === picked ? 'slot selected' : 'slot'}
                    onClick={() => setPicked(slot.startsAt)}
                  >
                    {time(slot.startsAt)}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </IonContent>
      <IonFooter>
        <IonToolbar>
          <IonButton expand="block" disabled={!picked || booking.isLoading} onClick={confirm}>
            {picked ? `احجز ${time(picked)}` : 'اختار ميعاد'}
          </IonButton>
        </IonToolbar>
      </IonFooter>
    </IonPage>
  );
}
