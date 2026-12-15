import type { HTMLAttributes } from 'react';
import { forwardRef } from 'react';
import { cn } from '../../utils/helpers';
import { X, AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'success' | 'warning' | 'danger';
  title?: string;
  onClose?: () => void;
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = 'info', title, children, onClose, ...props }, ref) => {
    const variantClasses = {
      info: 'bg-blue-50 border-blue-200 text-blue-800',
      success: 'bg-green-50 border-green-200 text-green-800',
      warning: 'bg-amber-50 border-amber-200 text-amber-800',
      danger: 'bg-red-50 border-red-200 text-red-800',
    };

    const variantIcons = {
      info: <Info className="w-5 h-5 flex-shrink-0" />,
      success: <CheckCircle className="w-5 h-5 flex-shrink-0" />,
      warning: <AlertTriangle className="w-5 h-5 flex-shrink-0" />,
      danger: <AlertCircle className="w-5 h-5 flex-shrink-0" />,
    };

    return (
      <div
        ref={ref}
        className={cn(
          'p-4 rounded-lg border flex items-start gap-3',
          variantClasses[variant],
          className
        )}
        role="alert"
        {...props}
      >
        <div className="flex-shrink-0 mt-0.5">{variantIcons[variant]}</div>
        <div className="flex-1 min-w-0">
          {title && <h4 className="font-medium mb-1">{title}</h4>}
          <div className="text-sm">{children}</div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="flex-shrink-0 p-1 rounded hover:bg-black/10 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }
);

Alert.displayName = 'Alert';