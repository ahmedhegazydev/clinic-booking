import {
  IonChip,
  IonContent,
  IonHeader,
  IonLabel,
  IonList,
  IonPage,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useSearchParams } from 'react-router-dom';
import DoctorCard from '../components/DoctorCard';
import StateView from '../components/StateView';
import { useDoctorsQuery, useSpecialtiesQuery } from '../store/api';

export default function DoctorsPage() {
  // Filters live in the URL, so the home screen can link straight to "/doctors?specialty=dentistry".
  const [params, setParams] = useSearchParams();
  const specialty = params.get('specialty') ?? undefined;
  const q = params.get('q') ?? undefined;
  const specialties = useSpecialtiesQuery();
  const doctors = useDoctorsQuery({ specialty, q });

  const setFilter = (key: 'specialty' | 'q', value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>الدكاترة</IonTitle>
        </IonToolbar>
        <IonToolbar>
          <IonSearchbar
            value={q ?? ''}
            debounce={400}
            placeholder="ابحث باسم الدكتور أو المنطقة"
            onIonInput={(event) => setFilter('q', event.detail.value?.trim() || undefined)}
          />
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="chips">
          <IonChip outline={!!specialty} color="primary" onClick={() => setFilter('specialty')}>
            <IonLabel>الكل</IonLabel>
          </IonChip>
          {specialties.data?.map((item) => (
            <IonChip
              key={item.slug}
              color="primary"
              outline={specialty !== item.slug}
              onClick={() => setFilter('specialty', item.slug)}
            >
              <IonLabel>{item.name}</IonLabel>
            </IonChip>
          ))}
        </div>
        <StateView
          loading={doctors.isFetching && !doctors.data}
          error={doctors.error}
          onRetry={doctors.refetch}
          empty={doctors.data?.length === 0}
          emptyText="مفيش دكاترة بالمواصفات دي"
        />
        <IonList>
          {doctors.data?.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </IonList>
      </IonContent>
    </IonPage>
  );
}
