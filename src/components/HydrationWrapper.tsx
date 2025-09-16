"use client";

import { useEffect, useState } from 'react';

interface HydrationWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export default function HydrationWrapper({ children, fallback }: HydrationWrapperProps) {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return fallback || <div style={{ visibility: 'hidden' }}>{children}</div>;
  }

  return <>{children}</>;
}