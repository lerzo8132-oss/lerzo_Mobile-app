// ─────────────────────────────────────────────
//  Lerzo Premium Design System
//  Slate / Navy / Charcoal Enterprise Aesthetic
// ─────────────────────────────────────────────

export const Colors = {
  // Primary — Navy Blue
  primary:        '#1E3A8A',
  primaryLight:   '#F0F4FF',
  primaryMid:     '#C7D2FE',
  primaryDark:    '#0F172A',

  // Accent — Elegant Purple
  accent:         '#6B21A8',
  accentLight:    '#F3E8FF',
  accentMid:      '#E9D5FF',

  // Warning — Warm Amber
  warning:        '#D97706',
  warningLight:   '#FEF3C7',
  warningMid:     '#FDE68A',

  // Info — Slate Blue
  info:           '#2563EB',
  infoLight:      '#EFF6FF',
  infoMid:        '#BFDBFE',

  // Neutrals
  white:          '#FFFFFF',
  bg:             '#F3F4F6',        // Soft Silver page background
  surface:        '#FFFFFF',        // Card surface
  surfaceAlt:     '#E2E8F0',        // Subtle divider grey

  border:         '#E2E8F0',
  borderStrong:   '#CBD5E1',

  textPrimary:    '#0F172A',        // Charcoal near-black
  textSecondary:  '#475569',        // Slate dark gray
  textTertiary:   '#94A3B8',        // Muted gray
  textOnColor:    '#FFFFFF',

  // Muted status colors (no bright/neon colors)
  presentBg:      '#ECFDF5',
  presentText:    '#047857',        // Premium forest green
  absentBg:       '#FEF2F2',
  absentText:     '#B91C1C',        // Muted ruby red
  lateBg:         '#FFFBEB',
  lateText:       '#D97706',
  pendingBg:      '#EFF6FF',
  pendingText:    '#1D4ED8',
};

export const Font = {
  family: 'Nunito',

  size: {
    xs:   11,
    sm:   12,
    md:   14,
    base: 15,
    lg:   17,
    xl:   20,
    '2xl': 24,
    '3xl': 28,
  },

  weight: {
    regular:     '400' as const,
    medium:      '600' as const,
    bold:        '700' as const,
    extraBold:   '800' as const,
    black:       '900' as const,
  },
};

export const Radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  '2xl': 24,
  full: 999,
};

export const Shadow = {
  card: {
    shadowColor:   '#0F172A',
    shadowOffset:  { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius:  8,
    elevation:     2,
  },
  strong: {
    shadowColor:   '#0F172A',
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius:  16,
    elevation:     4,
  },
};

export const Spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  base: 16,
  lg:  20,
  xl:  24,
  '2xl': 32,
};