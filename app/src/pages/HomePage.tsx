import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonRow,
  IonSearchbar,
  IonTitle,
  IonToolbar,
  type RefresherEventDetail,
} from '@ionic/react';
import { useNavigate } from 'react-router-dom';
import StateView from '../components/StateView';
import { specialtyIcon } from '../components/specialtyIcon';
import { useArticlesQuery, useSpecialtiesQuery } from '../store/api';

export default function HomePage() {
  const navigate = useNavigate();
  const specialties = useSpecialtiesQuery();
  const articles = useArticlesQuery();

  const refresh = async (event: CustomEvent<RefresherEventDetail>) => {
    await Promise.all([specialties.refetch(), articles.refetch()]);
    event.detail.complete();
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>احجز دكتورك</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={refresh}>
          <IonRefresherContent />
        </IonRefresher>
        <IonSearchbar
          placeholder="ابحث باسم الدكتور أو المنطقة"
          onKeyDown={(event) => {
            const value = (event.target as HTMLIonSearchbarElement).value?.trim();
            if (event.key === 'Enter' && value) navigate(`/doctors?q=${encodeURIComponent(value)}`);
          }}
        />

        <h2 className="section-title">التخصصات</h2>
        <StateView loading={specialties.isLoading} error={specialties.error} onRetry={specialties.refetch} />
        <IonGrid>
          <IonRow>
            {specialties.data?.map((specialty) => (
              <IonCol size="4" key={specialty.slug}>
                <button className="specialty" onClick={() => navigate(`/doctors?specialty=${specialty.slug}`)}>
                  <IonIcon icon={specialtyIcon(specialty.icon)} />
                  <span>{specialty.name}</span>
                </button>
              </IonCol>
            ))}
          </IonRow>
        </IonGrid>

        <h2 className="section-title">نصائح طبية</h2>
        <StateView loading={articles.isLoading} error={articles.error} empty={articles.data?.length === 0} />
        {articles.data?.map((article) => (
          <IonCard key={article.slug} routerLink={`/articles/${article.slug}`} button>
            <IonCardHeader>
              {article.specialty && <IonCardSubtitle>{article.specialty.name}</IonCardSubtitle>}
              <IonCardTitle>{article.title}</IonCardTitle>
            </IonCardHeader>
            <IonCardContent>{article.summary}</IonCardContent>
          </IonCard>
        ))}
      </IonContent>
    </IonPage>
  );
}
