import { IonBackButton, IonButtons, IonContent, IonHeader, IonNote, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { useParams } from 'react-router-dom';
import StateView from '../components/StateView';
import { longDate } from '../lib/format';
import { Markdown } from '../lib/markdown';
import { useArticleQuery } from '../store/api';

export default function ArticlePage() {
  const { slug = '' } = useParams();
  const article = useArticleQuery(slug);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" text="" />
          </IonButtons>
          <IonTitle>نصيحة طبية</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding article">
        <StateView loading={article.isLoading} error={article.error} onRetry={article.refetch} />
        {article.data && (
          <>
            {article.data.coverUrl && <img className="cover" src={article.data.coverUrl} alt="" />}
            <h1>{article.data.title}</h1>
            <IonNote>
              {article.data.specialty?.name} · {longDate(article.data.publishedAt)}
            </IonNote>
            <Markdown source={article.data.body} />
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
