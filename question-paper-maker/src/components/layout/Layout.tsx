import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';

interface LayoutProps {
  title?: string;
  onBack?: () => void;
  showBack?: boolean;
  step?: number;
  totalSteps?: number;
  stepLabels?: string[];
  children?: ReactNode;
}

export function Layout({
  title,
  onBack,
  showBack = false,
  step,
  totalSteps,
  stepLabels,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        title={title}
        onBack={onBack}
        showBack={showBack}
        step={step}
        totalSteps={totalSteps}
        stepLabels={stepLabels}
      />
      <main className="container py-6">
        {children || <Outlet />}
      </main>
    </div>
  );
}