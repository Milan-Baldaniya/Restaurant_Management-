'use client';

import * as React from 'react';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { Brand } from '@/components/platform/PlatformLogin';
import { Wordmark } from '@/components/ui/Wordmark';

export type AuthAudience = 'restaurant' | 'company';

/** The bare page around a sign-in-adjacent form (forgot password, choose a password): brand, language and theme on top, the form centred below. */
export function AuthFrame({ audience, children }: { audience: AuthAudience; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface text-on-surface">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 m3-medium:px-6">
        <div className="mr-auto">{audience === 'company' ? <Brand /> : <Wordmark />}</div>
        <div className="ml-auto hidden m3-medium:block">
          <LanguageSwitcher />
        </div>
        <ThemeToggle />
        <div className="w-full m3-medium:hidden">
          <LanguageSwitcher fullWidth />
        </div>
      </div>
      <main id="main" className="flex items-start justify-center px-4 pb-16 pt-6 m3-medium:px-6 m3-medium:pt-16">
        {children}
      </main>
    </div>
  );
}
