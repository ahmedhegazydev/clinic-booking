import { IonButton, IonSpinner, IonText } from '@ionic/react';
import { errorText } from '../lib/errors';

type Props = { loading?: boolean; error?: unknown; empty?: boolean; emptyText?: string; onRetry?: () => void };

// Loading / error / empty placeholder used by every list screen. Renders nothing when there's data.
export default function StateView({ loading, error, empty, emptyText = 'مفيش نتائج', onRetry }: Props) {
  if (loading) {
    return (
      <div className="state">
        <IonSpinner />
      </div>
    );
  }
  if (error) {
    return (
      <div className="state">
        <IonText color="danger">{errorText(error)}</IonText>
        {onRetry && (
          <IonButton fill="outline" size="small" onClick={onRetry}>
            حاول تاني
          </IonButton>
        )}
      </div>
    );
  }
  if (empty) {
    return (
      <div className="state">
        <IonText color="medium">{emptyText}</IonText>
      </div>
    );
  }
  return null;
}
