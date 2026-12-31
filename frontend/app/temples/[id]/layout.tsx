import React from 'react';

const STATIC_TEMPLE_PARAMS = [
  'a0000000-0000-0000-0000-000000000001',
  '80b8444d-f52a-4893-a6e5-bb205bd1b8db',
  'tpl-vasavi-01',
  'TPL-VASAVI-001',
  'TPL-GNT-108',
];

export function generateStaticParams() {
  return STATIC_TEMPLE_PARAMS.map((id) => ({ id }));
}

export default function TempleDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
