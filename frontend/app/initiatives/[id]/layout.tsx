import React from 'react';

const STATIC_INITIATIVE_PARAMS = [
  'ini-001',
  'ini-002',
  'ini-003',
  'ini-004',
  'ini-005',
  'ini-006',
  'ini-007',
  'VD-INI-2026-001',
  'VD-INI-2026-002',
  'VD-INI-2026-003',
  'VD-INI-2026-004',
  'VD-INI-2026-005',
  'VD-INI-2026-006',
  'VD-INI-2026-007',
  'VD-INI-2026-0001',
  'VD-INI-2026-0002',
  'VD-INI-2026-0003',
  'VD-INI-2026-0004',
  'VD-INI-2026-0005',
  'VD-INI-2026-0006',
  'VD-INI-2026-0007',
];

export function generateStaticParams() {
  return STATIC_INITIATIVE_PARAMS.map((id) => ({ id }));
}

export default function InitiativeDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
