import { IonButton, IonContent, IonHeader, IonItem, IonLabel, IonList, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { signOut, useAppDispatch, useAppSelector } from '../store';

export default function AccountPage() {
  const user = useAppSelector((state) => state.session.session?.user);
  const dispatch = useAppDispatch();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>حسابي</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {user ? (
          <>
            <IonList inset>
              <IonItem>
                <IonLabel>
                  <p>الاسم</p>
                  <h2>{user.name}</h2>
                </IonLabel>
              </IonItem>
              <IonItem>
                <IonLabel>
                  <p>رقم الموبايل</p>
                  <h2 dir="ltr">{user.phone}</h2>
                </IonLabel>
              </IonItem>
            </IonList>
            <IonButton expand="block" color="danger" fill="outline" onClick={() => signOut(dispatch)}>
              تسجيل الخروج
            </IonButton>
          </>
        ) : (
          <div className="state">
            <p>سجّل دخولك عشان تحجز وتتابع مواعيدك</p>
            <IonButton routerLink="/login?next=/account">تسجيل الدخول</IonButton>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}
