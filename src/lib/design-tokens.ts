/**
 * Cockpit Experience 2.0 — Tokens centralizados.
 * Espelho tipado das variáveis CSS (`--cx-*`) definidas em `src/app/globals.css`.
 */

export const CX_COLORS = {
  identity: {
    carbon: '#18191B',
    gold: '#F2B900',
    goldHover: '#FFC933',
    goldSoft: '#FFF6D6',
    cloud: '#F5F6F8',
    pure: '#FFFFFF',
    slate: '#69717D',
    mist: '#E3E6EA',
  },
  dark: {
    surface: '#222427',
    elevated: '#2C2E32',
    border: '#383A3D',
    mutedText: '#A5A8AD',
  },
  semantic: {
    success: '#087F5B',
    error: '#C93636',
    info: '#3169B3',
  },
} as const

export const CX_TYPOGRAPHY = {
  display: { size: '32px', weight: 700, family: 'Plus Jakarta Sans' },
  pageTitle: { size: '24px', weight: 700, family: 'Plus Jakarta Sans' },
  sectionTitle: { size: '20px', weight: 600, family: 'Plus Jakarta Sans' },
  label: { size: '16px', weight: 600, family: 'Inter' },
  body: { size: '15px', weight: 400, family: 'Inter' },
  caption: { size: '12px', weight: 500, family: 'Inter' },
} as const

export const CX_GEOMETRY = {
  spacingUnitPx: 4,
  mobileGutterPx: 20,
  minTouchTargetPx: 48,
  radius: {
    card: '16px',
    input: '12px',
    button: '12px',
    buttonLg: '14px',
  },
} as const

export const CX_MOTION = {
  touchMs: 120,
  microMs: 200,
  uiMs: 250,
  enterMs: 380,
  introTotalMs: 760,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const
