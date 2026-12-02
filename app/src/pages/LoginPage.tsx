import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { errorText } from '../lib/errors';
import { useLoginMutation, useRegisterMutation } from '../store/api';
import { signIn, useAppDispatch } from '../store';

export default function LoginPage() {
  const [params] = useSearchParams();
  const next = params.get('next') ?? '/home';
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', phone: '', password: '' });
  const [login, loginState] = useLoginMutation();
  const [register, registerState] = useRegisterMutation();
  const busy = loginState.isLoading || registerState.isLoading;
  const error = mode === 'login' ? loginState.error : registerState.error;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const request =
      mode === 'login'
        ? login({ phone: form.phone.trim(), password: form.password })
        : register({ name: form.name.trim(), phone: form.phone.trim(), password: form.password });
    const session = await request.unwrap().catch(() => null);
    if (!session) return;
    await signIn(dispatch, session);
    navigate(next, { replace: true });
  };

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onIonInput: (event: CustomEvent<{ value?: string | null }>) => setForm({ ...form, [key]: event.detail.value ?? '' }),
  });

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" text="" />
          </IonButtons>
          <IonTitle>{mode === 'login' ? 'تسجيل الدخول' : 'حساب جديد'}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <IonSegment value={mode} onIonChange={(event) => setMode(event.detail.value as 'login' | 'register')}>
          <IonSegmentButton value="login">
            <IonLabel>دخول</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="register">
            <IonLabel>حساب جديد</IonLabel>
          </IonSegmentButton>
        </IonSegment>
        <form onSubmit={submit}>
          <IonList>
            {mode === 'register' && (
              <IonItem>
                <IonInput label="الاسم" labelPlacement="stacked" autocomplete="name" required {...field('name')} />
              </IonItem>
            )}
            <IonItem>
              <IonInput
                label="رقم الموبايل"
                labelPlacement="stacked"
                type="tel"
                inputmode="tel"
                placeholder="01xxxxxxxxx"
                autocomplete="tel"
                required
                {...field('phone')}
              />
            </IonItem>
            <IonItem>
              <IonInput
                label="كلمة السر"
                labelPlacement="stacked"
                type="password"
                autocomplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                {...field('password')}
              />
            </IonItem>
          </IonList>
          {error && (
            <IonText color="danger">
              <p>{errorText(error)}</p>
            </IonText>
          )}
          <IonButton expand="block" type="submit" disabled={busy}>
            {mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
          </IonButton>
        </form>
      </IonContent>
    </IonPage>
  );
}
