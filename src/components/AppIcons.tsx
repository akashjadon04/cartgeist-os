import React from 'react';
import {
  BarChart3,
  Bot,
  Brain,
  Cpu,
  Globe2,
  Headphones,
  Layers,
  LineChart,
  Mail,
  MessageSquare,
  Network,
  Rocket,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Target,
  Telescope,
  Users,
  Workflow,
  Zap,
  Wrench,
} from 'lucide-react';
import type { SecretProviderKey } from '@/lib/types';

export const OG_PRIMARY = '#0056D2';

const AGENT_GRADIENTS = [
  'from-violet-600 to-fuchsia-500',
  'from-sky-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-blue-600 to-cyan-500',
  'from-indigo-600 to-violet-500',
  'from-teal-500 to-emerald-600',
];

const AGENT_ICONS = [
  Bot,
  Brain,
  Sparkles,
  Zap,
  Cpu,
  Network,
  Workflow,
  LineChart,
  ShoppingBag,
  MessageSquare,
  Mail,
  Search,
  Target,
  Users,
  Headphones,
  BarChart3,
  Globe2,
  Shield,
  Telescope,
  Rocket,
  Layers,
];

export function hashIdentifier(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function CartGeistLogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="CartGeist OS mark"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="7" fill="#0B1222" />
      <rect x="6" y="6" width="8.5" height="8.5" rx="2" fill="#0056D2" />
      <rect x="17.5" y="6" width="8.5" height="8.5" rx="2" fill="#F8FAFC" fillOpacity="0.92" />
      <rect x="6" y="17.5" width="8.5" height="8.5" rx="2" fill="#F8FAFC" fillOpacity="0.92" />
      <path d="M18 22H26M22 18V26" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function AgentGlyph({
  agentName,
  size = 'md',
  className = '',
}: {
  agentName: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const hash = hashIdentifier(agentName || 'agent');
  const gradient = AGENT_GRADIENTS[hash % AGENT_GRADIENTS.length];
  const Icon = AGENT_ICONS[hash % AGENT_ICONS.length];

  const boxClass =
    size === 'sm'
      ? 'h-9 w-9 rounded-xl'
      : size === 'lg'
        ? 'h-14 w-14 rounded-xl'
        : size === 'xl'
          ? 'h-20 w-20 rounded-2xl'
          : 'h-12 w-12 rounded-xl';
  const iconClass =
    size === 'sm'
      ? 'h-4 w-4'
      : size === 'lg'
        ? 'h-7 w-7'
        : size === 'xl'
          ? 'h-10 w-10'
          : 'h-5 w-5';

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br ${gradient} text-white shadow-sm ring-1 ring-black/5 dark:ring-white/15 ${boxClass} ${className}`}
    >
      <Icon className={iconClass} strokeWidth={1.85} />
    </div>
  );
}

export function ToolBrandIcon({
  toolName,
  size = 32,
}: {
  toolName: string;
  size?: number;
}) {
  const hay = toolName.toLowerCase();
  const brand: { bg: string; fg: string; glyph: string } = hay.includes('shopify')
    ? { bg: '#DCFCE7', fg: '#15803D', glyph: 'S' }
    : hay.includes('hubspot')
      ? { bg: '#FFEDD5', fg: '#C2410C', glyph: 'HS' }
      : hay.includes('meta') || hay.includes('facebook') || hay.includes('instagram')
        ? { bg: '#DBEAFE', fg: '#1D4ED8', glyph: 'M' }
        : hay.includes('google') || hay.includes('ga4') || hay.includes('drive')
          ? { bg: '#FEF3C7', fg: '#B45309', glyph: 'G' }
          : hay.includes('zendesk')
            ? { bg: '#DCFCE7', fg: '#166534', glyph: 'ZD' }
            : hay.includes('mailchimp') || hay.includes('brevo')
              ? { bg: '#FEF9C3', fg: '#854D0E', glyph: 'EM' }
              : hay.includes('n8n') || hay.includes('workflow')
                ? { bg: '#FFE4E6', fg: '#BE123C', glyph: 'n8' }
                : hay.includes('slack')
                  ? { bg: '#FCE7F3', fg: '#9D174D', glyph: '#' }
                  : hay.includes('stripe')
                    ? { bg: '#E0E7FF', fg: '#4338CA', glyph: 'ST' }
                    : { bg: '#E2E8F0', fg: '#1E293B', glyph: '' };

  if (!brand.glyph) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex shrink-0 items-center justify-center rounded-lg border border-border-lm dark:border-border bg-bg-lm dark:bg-bg-light text-primary-lm dark:text-primary"
      >
        <Wrench className="h-3.5 w-3.5" />
      </div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label={`${toolName} badge`}
    >
      <rect x="1" y="1" width="30" height="30" rx="8" fill={brand.bg} stroke="#CBD5E1" strokeWidth="1" />
      <text
        x="16"
        y="20"
        textAnchor="middle"
        fill={brand.fg}
        fontSize={brand.glyph.length > 1 ? '10' : '12.5'}
        fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, monospace"
      >
        {brand.glyph}
      </text>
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
      ? { bg: '#0B1222', ring: '#0056D2', text: '#F8FAFC' }
      : variant === 'agent'
        ? { bg: '#DBEAFE', ring: '#0056D2', text: '#1E3A8A' }
        : { bg: '#E2E8F0', ring: '#64748B', text: '#0F172A' };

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
        fontFamily="Manrope, ui-sans-serif, system-ui, sans-serif"
      >
        {initials.slice(0, 2).toUpperCase()}
      </text>
    </svg>
  );
}

export function ProviderGlyph({ provider, size = 28 }: { provider: SecretProviderKey; size?: number }) {
  const styles: Record<SecretProviderKey, { bg: string; fg: string; glyph: string }> = {
    Shopify: { bg: '#DCFCE7', fg: '#15803D', glyph: 'S' },
    HubSpot: { bg: '#FFEDD5', fg: '#C2410C', glyph: 'H' },
    'Meta Ads': { bg: '#DBEAFE', fg: '#1D4ED8', glyph: 'M' },
    'Google Ads': { bg: '#FEF3C7', fg: '#B45309', glyph: 'G' },
    n8n: { bg: '#FFE4E6', fg: '#BE123C', glyph: 'n8' },
    Mailchimp: { bg: '#FEF9C3', fg: '#854D0E', glyph: 'MC' },
    Zendesk: { bg: '#DCFCE7', fg: '#166534', glyph: 'ZD' },
    OpenRouter: { bg: '#E2E8F0', fg: '#0F172A', glyph: 'OR' },
    Slack: { bg: '#FCE7F3', fg: '#9D174D', glyph: 'SL' },
    'Google Drive': { bg: '#E0F2FE', fg: '#0369A1', glyph: 'GD' },
  };

  const s = styles[provider] ?? { bg: '#E2E8F0', fg: '#0F172A', glyph: 'CG' };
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
      <rect x="1" y="1" width="30" height="30" rx="8" fill={s.bg} stroke="#CBD5E1" strokeWidth="1.2" />
      <text
        x="16"
        y="20"
        textAnchor="middle"
        fill={s.fg}
        fontSize={s.glyph.length > 1 ? '10.5' : '13'}
        fontWeight="700"
        fontFamily="IBM Plex Mono, ui-monospace, SFMono-Regular, monospace"
      >
        {s.glyph}
      </text>
    </svg>
  );
}

export function SignInArtworkSvg() {
  return (
    <svg
      viewBox="0 0 600 680"
      className="h-full w-full object-cover"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cg-auth-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#090D1F" />
          <stop offset="48%" stopColor="#0F1B4C" />
          <stop offset="100%" stopColor="#0056D2" />
        </linearGradient>
        <radialGradient id="cg-auth-glow1" cx="0.28" cy="0.32" r="0.55">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0056D2" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cg-auth-glow2" cx="0.78" cy="0.74" r="0.5">
          <stop offset="0%" stopColor="#818CF8" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#090D1F" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="680" fill="url(#cg-auth-bg)" />
      <rect width="600" height="680" fill="url(#cg-auth-glow1)" />
      <rect width="600" height="680" fill="url(#cg-auth-glow2)" />

      {/* Architectural Mesh Rings & Agent Topology Nodes */}
      <g opacity="0.24" stroke="#93C5FD" strokeWidth="1" fill="none">
        <circle cx="300" cy="340" r="240" />
        <circle cx="300" cy="340" r="175" strokeDasharray="6 6" />
        <circle cx="300" cy="340" r="110" />
        <line x1="60" y1="340" x2="540" y2="340" />
        <line x1="300" y1="100" x2="300" y2="580" />
      </g>

      <g stroke="#60A5FA" strokeWidth="1.6" strokeOpacity="0.55" fill="none">
        <path d="M125 220 C210 220, 220 340, 300 340" />
        <path d="M145 465 C220 465, 225 340, 300 340" />
        <path d="M300 340 C385 340, 395 215, 470 215" />
        <path d="M300 340 C385 340, 395 460, 470 460" />
      </g>

      {/* Center Orchestrator Node */}
      <rect x="242" y="295" width="116" height="90" rx="18" fill="#0B132B" fillOpacity="0.88" stroke="#60A5FA" strokeWidth="1.5" />
      <circle cx="300" cy="326" r="15" fill="#0056D2" />
      <rect x="266" y="352" width="68" height="8" rx="4" fill="#93C5FD" fillOpacity="0.7" />
      <rect x="278" y="366" width="44" height="6" rx="3" fill="#CBD5E1" fillOpacity="0.4" />

      {/* Satellite MCP Tool Pills */}
      <rect x="75" y="196" width="96" height="48" rx="12" fill="#0F172A" fillOpacity="0.85" stroke="#38BDF8" strokeOpacity="0.6" />
      <text x="123" y="224" textAnchor="middle" fill="#E0F2FE" fontSize="12" fontWeight="600" fontFamily="Manrope, sans-serif">
        Shopify MCP
      </text>

      <rect x="92" y="440" width="96" height="48" rx="12" fill="#0F172A" fillOpacity="0.85" stroke="#818CF8" strokeOpacity="0.6" />
      <text x="140" y="468" textAnchor="middle" fill="#E0E7FF" fontSize="12" fontWeight="600" fontFamily="Manrope, sans-serif">
        HubSpot CRM
      </text>

      <rect x="425" y="192" width="98" height="48" rx="12" fill="#0F172A" fillOpacity="0.85" stroke="#34D399" strokeOpacity="0.6" />
      <text x="474" y="220" textAnchor="middle" fill="#D1FAE5" fontSize="12" fontWeight="600" fontFamily="Manrope, sans-serif">
        n8n Bridge
      </text>

      <rect x="422" y="436" width="102" height="48" rx="12" fill="#0F172A" fillOpacity="0.85" stroke="#FBBF24" strokeOpacity="0.6" />
      <text x="473" y="464" textAnchor="middle" fill="#FEF3C7" fontSize="12" fontWeight="600" fontFamily="Manrope, sans-serif">
        $100 HITL Gate
      </text>

      <text x="44" y="618" fill="#E2E8F0" fontSize="19" fontWeight="700" fontFamily="Manrope, sans-serif">
        CartGeist OS Control Plane
      </text>
      <text x="44" y="644" fill="#93C5FD" fontSize="12.5" fontFamily="IBM Plex Mono, monospace">
        15 Specialists · Scoped MCP · n8n · Akash Jadon
      </text>
    </svg>
  );
}
