import { IonAvatar, IonItem, IonLabel, IonNote } from '@ionic/react';
import { initials, money } from '../lib/format';
import type { Doctor } from '../types';

export default function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <IonItem routerLink={`/doctors/${doctor.id}`} detail>
      <IonAvatar slot="start" className="avatar">
        {doctor.photoUrl ? <img src={doctor.photoUrl} alt="" /> : <span>{initials(doctor.name)}</span>}
      </IonAvatar>
      <IonLabel>
        <h2>{doctor.name}</h2>
        <p>{doctor.title}</p>
        <p>
          {doctor.specialty?.name} · {doctor.clinic?.area}
        </p>
      </IonLabel>
      <IonNote slot="end" color="primary">
        {money(doctor.fee)}
      </IonNote>
    </IonItem>
  );
}
