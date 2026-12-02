import { IonApp, IonIcon, IonLabel, IonRouterOutlet, IonSpinner, IonTabBar, IonTabButton, IonTabs } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { calendarOutline, homeOutline, medkitOutline, personOutline } from 'ionicons/icons';
import { useEffect } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { loadSession } from './lib/session-storage';
import AccountPage from './pages/AccountPage';
import AppointmentsPage from './pages/AppointmentsPage';
import ArticlePage from './pages/ArticlePage';
import DoctorPage from './pages/DoctorPage';
import DoctorsPage from './pages/DoctorsPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import { useAppDispatch, useAppSelector } from './store';
import { restored } from './store/session';

export default function App() {
  const dispatch = useAppDispatch();
  const ready = useAppSelector((state) => state.session.restored);

  // Restore the saved login before showing anything, so signed-in users never see a login flash.
  useEffect(() => {
    loadSession().then((session) => dispatch(restored(session)));
  }, [dispatch]);

  if (!ready) {
    return (
      <IonApp>
        <div className="state">
          <IonSpinner />
        </div>
      </IonApp>
    );
  }

  return (
    <IonApp>
      <IonReactRouter>
        <IonTabs>
          <IonRouterOutlet>
            <Route path="/home" element={<HomePage />} />
            <Route path="/doctors" element={<DoctorsPage />} />
            <Route path="/doctors/:id" element={<DoctorPage />} />
            <Route path="/articles/:slug" element={<ArticlePage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Navigate to="/home" replace />} />
          </IonRouterOutlet>
          <IonTabBar slot="bottom">
            <IonTabButton tab="home" href="/home">
              <IonIcon icon={homeOutline} />
              <IonLabel>الرئيسية</IonLabel>
            </IonTabButton>
            <IonTabButton tab="doctors" href="/doctors">
              <IonIcon icon={medkitOutline} />
              <IonLabel>الدكاترة</IonLabel>
            </IonTabButton>
            <IonTabButton tab="appointments" href="/appointments">
              <IonIcon icon={calendarOutline} />
              <IonLabel>مواعيدي</IonLabel>
            </IonTabButton>
            <IonTabButton tab="account" href="/account">
              <IonIcon icon={personOutline} />
              <IonLabel>حسابي</IonLabel>
            </IonTabButton>
          </IonTabBar>
        </IonTabs>
      </IonReactRouter>
    </IonApp>
  );
}
