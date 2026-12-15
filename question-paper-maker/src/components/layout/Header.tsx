import { Link, useLocation } from 'react-router-dom';
import { FileText, ChevronLeft } from 'lucide-react';
import { Button } from '../ui/Button';

interface HeaderProps {
  title?: string;
  onBack?: () => void;
  showBack?: boolean;
  step?: number;
  totalSteps?: number;
  stepLabels?: string[];
}

export function Header({
  title,
  onBack,
  showBack = false,
  step,
  totalSteps,
  stepLabels = [],
}: HeaderProps) {
  const location = useLocation();
  const isHome = location.pathname === '/';

  if (isHome) {
    return (
      <header className="border-b border-gray-200 bg-white">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Question Paper Maker</h1>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/" className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">
                Home
              </Link>
              <Link to="/recent" className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">
                Recent Papers
              </Link>
            </nav>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-gray-200 bg-white sticky top-0 z-40">
      <div className="container py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {showBack && onBack && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onBack}
                aria-label="Go back"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
            )}
            <div>
              {title && <h1 className="text-lg font-semibold text-gray-900">{title}</h1>}
              {step && totalSteps && (
                <p className="text-sm text-gray-500 mt-0.5">
                  Step {step} of {totalSteps}{stepLabels[step - 1] ? ` — ${stepLabels[step - 1]}` : ''}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500 hidden sm:block">Demo Mode</span>
            <span className="badge bg-blue-50 text-blue-700 text-xs">v1.0 Prototype</span>
          </div>
        </div>
      </div>
    </header>
  );
}