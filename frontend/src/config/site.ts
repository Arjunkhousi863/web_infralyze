import { env } from '@/lib/env';
import type { SearchHit } from '@/types/content';

export const product = {
  name: 'Infralyze',
  eyebrow: 'Civil engineering · Quality control ready reckoner',
  heroTitle: 'Everything a highway engineer of Madhya Pradesh reaches for daily — in one app',
  heroBody:
    'Infralyze turns the MP PWD Schedule of Rates, departmental circulars, IS/IRC codes, MoRTH specifications, and test procedures with their acceptance criteria into one fast, searchable reference — so you spend less time flipping through PDFs and paper files, and more time on site.',
  heroNote:
    'Based on MoRTH Specifications for Road and Bridge Works, 5th Revision, and the MP PWD Road & Bridge SOR in force from 11 April 2025.',
};

export const externalLinks = {
  mpPwd: 'https://mppwd.gov.in',
};

export const feedbackTypes = [
  { value: 'feedback', label: 'Feedback' },
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature request' },
] as const;

export const feedbackStatuses = [
  { value: 'new', label: 'New' },
  { value: 'read', label: 'Read' },
  { value: 'resolved', label: 'Resolved' },
] as const;

export function feedbackTypeLabel(value: string): string {
  return feedbackTypes.find((type) => type.value === value)?.label ?? value;
}

export function feedbackStatusLabel(value: string): string {
  return feedbackStatuses.find((status) => status.value === value)?.label ?? value;
}

export type NavLinkItem = { label: string; to: string; dividerBefore?: boolean };
export type NavMenuItem = { label: string; description: string; to: string };
export type NavGroupItem = {
  label: string;
  to: string;
  children?: true;
  menu?: NavMenuItem[];
};

export const navItems: Array<NavLinkItem | NavGroupItem> = [
  { label: 'Home', to: '/' },
  { label: 'SORs', to: '/sors', children: true },
  { label: 'Circulars', to: '/circulars' },
  // { label: 'Codes & standards', to: '/codes' },
  {
    label: 'Tests',
    to: '/tests',
    menu: [
      {
        label: 'Master Tests',
        description: 'Test types & materials',
        to: '/tests',
      },
      {
        label: 'Acceptance Criteria',
        description: 'All acceptance criteria across tests',
        to: '/acceptance-criteria',
      },
    ],
  },
  { label: 'Labs', to: '/labs' },
  { label: 'Pricing', to: '/plans', dividerBefore: true },
];

export const features = [
  {
    key: 'reckoner',
    title: 'Labs directory',
    body: 'Government and private testing labs with contact person, mobile, address, email, and Google Maps location in one place.',
    to: '/labs',
  },
  {
    key: 'lookup',
    title: 'SOR item lookup',
    body: 'Drill down from project category to chapter to MP PWD SOR item — scope, materials, job-mix formula, construction method, and opening-to-traffic criteria in one screen.',
    to: '/sors',
  },
  {
    key: 'circulars',
    title: 'Circulars, always at hand',
    body: "Every circular of MP PWD in one searchable feed, so you're never digging through a WhatsApp thread for a PDF again.",
    to: '/circulars',
  },
  // {
  //   key: 'codes',
  //   title: 'Codes & standards',
  //   body: 'IRC, IS/BIS, MoRTH, ASTM, and BS references with the key points already summarised in a searchable feed — no more hunting through a multi-page standard on site.',
  //   to: '/codes',
  // },
  {
    key: 'quiz',
    title: 'Sharpen your knowledge — quiz',
    body: 'Test your highway (road and bridge) QC knowledge with a quick quiz based on MoRTH specifications (5th Revision) — right from the home page.',
    to: '/quiz',
  },
] as const;

export function whatsappHref(): string {
  return env.whatsappChannelUrl || '/contact';
}

export function hrefForHit(hit: SearchHit): string {
  if (hit.kind === 'sor_item' && hit.category_slug) return `/sors/${hit.category_slug}`;
  if (hit.kind === 'circular') return `/circulars?id=${encodeURIComponent(String(hit.id))}`;
  if (hit.kind === 'code' && hit.slug) return `/codes/${hit.slug}`;
  if (hit.kind === 'lab') return `/labs/${hit.id}`;
  return '/search';
}

export function hitKindLabel(kind: string): string {
  if (kind === 'sor_item') return 'SOR item';
  if (kind === 'circular') return 'Circular';
  if (kind === 'code') return 'Code';
  if (kind === 'lab') return 'Lab';
  return 'Result';
}
