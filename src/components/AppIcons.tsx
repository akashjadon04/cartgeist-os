import React from 'react';
import type { SecretProviderKey } from '@/lib/types';

export function CartGeistLogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="CartGeist OS mark"
    >
      <rect width="32" height="32" rx="8" fill="#141413" />
      <rect x="6" y="6" width="8" height="8" rx="2" fill="#059669" />
      <rect x="18" y="6" width="8" height="8" rx="2" fill="#F8F7F4" fillOpacity="0.88" />
      <rect x="6" y="18" width="8" height="8" rx="2" fill="#F8F7F4" fillOpacity="0.88" />
      <path d="M18 22H26M22 18V26" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function OperatorAvatarSvg({
  initials = 'AJ',
  size = 34,
  variant = 'operator',
}: {
  initials?: string;
  size?: number;
  variant?: 'operator' | 'agent' | 'supervisor';
}) {
  const palette =
    variant === 'supervisor'
      ? { bg: '#141413', ring: '#059669', text: '#F8F7F4' }
      : variant === 'agent'
        ? { bg: '#ECFDF5', ring: '#059669', text: '#065F46' }
        : { bg: '#EFECE4', ring: '#D1CBC0', text: '#141413' };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label={initials}
    >
      <rect x="1" y="1" width="34" height="34" rx="10" fill={palette.bg} stroke={palette.ring} strokeWidth="1.5" />
      <text
        x="18"
        y="22"
        textAnchor="middle"
        fill={palette.text}
        fontSize="12.5"
        fontWeight="700"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {initials.slice(0, 2).toUpperCase()}
      </text>
    </svg>
  );
}

export function ProviderGlyph({ provider, size = 28 }: { provider: SecretProviderKey; size?: number }) {
  const styles: Record<SecretProviderKey, { bg: string; fg: string; glyph: string }> = {
    Shopify: { bg: '#ECFDF5', fg: '#059669', glyph: 'S' },
    HubSpot: { bg: '#FFF7ED', fg: '#C2410C', glyph: 'H' },
    'Meta Ads': { bg: '#EFF6FF', fg: '#1D4ED8', glyph: 'M' },
    'Google Ads': { bg: '#FEF3C7', fg: '#B45309', glyph: 'G' },
    n8n: { bg: '#FEF2F2', fg: '#B91C1C', glyph: 'n8' },
    Mailchimp: { bg: '#FEF9C3', fg: '#854D0E', glyph: 'MC' },
    Zendesk: { bg: '#F0FDF4', fg: '#15803D', glyph: 'ZD' },
    OpenRouter: { bg: '#F5F5F4', fg: '#141413', glyph: 'OR' },
    Slack: { bg: '#FDF2F8', fg: '#9D174D', glyph: 'SL' },
    'Google Drive': { bg: '#ECFDF5', fg: '#047857', glyph: 'GD' },
  };

  const s = styles[provider] ?? { bg: '#F2EFE8', fg: '#141413', glyph: 'CG' };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label={`${provider} icon`}
    >
      <rect x="1" y="1" width="30" height="30" rx="8" fill={s.bg} stroke="#E6E2D8" strokeWidth="1.2" />
      <text
        x="16"
        y="20"
        textAnchor="middle"
        fill={s.fg}
        fontSize={s.glyph.length > 1 ? '10.5' : '13'}
        fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, monospace"
      >
        {s.glyph}
      </text>
    </svg>
  );
}
