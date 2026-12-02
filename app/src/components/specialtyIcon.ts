import { body, colorFilter, female, happy, happyOutline, medical, medkit } from 'ionicons/icons';

// Strapi stores an icon name per specialty; unknown names fall back to a generic icon.
const ICONS: Record<string, string> = { medkit, happy, 'happy-outline': happyOutline, 'color-filter': colorFilter, body, female };

export const specialtyIcon = (name: string | null) => (name && ICONS[name]) || medical;
