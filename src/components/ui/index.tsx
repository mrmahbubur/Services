import React, { useEffect } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Info,
  Loader2,
  Inbox,
  X,
} from 'lucide-react';

// Shared Button enforcing min 44px touch targets and 12px control radius
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}) => {
  const variantStyles: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold border border-transparent',
    secondary:
      'bg-[#EEF2F6] hover:opacity-90 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] font-semibold border border-[#E2E8F0] dark:border-[#1F2A3D]',
    outline:
      'bg-transparent hover:bg-[#EEF2F6] dark:hover:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] font-medium border border-[#E2E8F0] dark:border-[#1F2A3D]',
    danger:
      'bg-[#B91C1C]/10 hover:bg-[#B91C1C]/20 dark:bg-[#FB7185]/15 dark:hover:bg-[#FB7185]/25 text-[#B91C1C] dark:text-[#FB7185] font-semibold border border-[#B91C1C]/35 dark:border-[#FB7185]/40',
    ghost:
      'bg-transparent hover:bg-[#EEF2F6] dark:hover:bg-[#172033] text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7] border border-transparent',
  };

  const sizeStyles: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[44px] px-3.5 py-2 text-xs',
    md: 'min-h-[48px] px-4 py-2.5 text-sm',
    lg: 'min-h-[48px] px-5 py-3 text-sm',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`mrs-control inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
};

// Shared Input with label above field & inline error feedback
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  mono?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  hint,
  mono = false,
  id,
  className = '',
  ...props
}) => {
  const fieldId = id || (label ? `fld-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined);
  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7]"
        >
          {label}
        </label>
      )}
      <input
        id={fieldId}
        className={`mrs-control w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] border ${
          error ? 'border-[#B91C1C] dark:border-[#FB7185]' : 'border-[#E2E8F0] dark:border-[#1F2A3D]'
        } placeholder:text-[#475569] dark:placeholder:text-[#9AA7BD] focus:border-[#0E7C86] dark:focus:border-[#2CC4CF] ${
          mono ? 'font-mono' : ''
        } ${className}`}
        {...props}
      />
      {error && (
        <p className="text-xs text-[#B91C1C] dark:text-[#FB7185] flex items-center gap-1.5" role="alert">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
      {!error && hint && <p className="text-xs text-[#475569] dark:text-[#9AA7BD]">{hint}</p>}
    </div>
  );
};

// Shared Card matching 16px card radius and single soft shadow level
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({
  elevated = false,
  className = '',
  children,
  ...props
}) => (
  <div
    className={`mrs-card p-5 sm:p-6 text-[#0F172A] dark:text-[#E8EEF7] ${
      elevated ? 'bg-[#EEF2F6] dark:bg-[#172033]' : 'bg-[#FFFFFF] dark:bg-[#111827]'
    } ${className}`}
    {...props}
  >
    {children}
  </div>
);

// Shared Semantic Badge — ALWAYS renders both an icon and a text label (never color alone)
export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface BadgeProps {
  tone?: BadgeTone;
  label: string;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ tone = 'neutral', label, className = '' }) => {
  const toneMap: Record<BadgeTone, { cls: string; Icon: React.FC<{ className?: string }> }> = {
    success: {
      cls: 'bg-[#15803D]/10 dark:bg-[#34D399]/10 text-[#15803D] dark:text-[#34D399] border-[#15803D]/30 dark:border-[#34D399]/35',
      Icon: CheckCircle2,
    },
    warning: {
      cls: 'bg-[#F5A524]/15 dark:bg-[#F59E0B]/15 text-[#B45309] dark:text-[#F5B544] border-[#F5A524]/40 dark:border-[#F59E0B]/35',
      Icon: AlertTriangle,
    },
    danger: {
      cls: 'bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 text-[#B91C1C] dark:text-[#FB7185] border-[#B91C1C]/30 dark:border-[#FB7185]/35',
      Icon: XCircle,
    },
    info: {
      cls: 'bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 text-[#0E7C86] dark:text-[#2CC4CF] border-[#0E7C86]/30 dark:border-[#2CC4CF]/35',
      Icon: Info,
    },
    neutral: {
      cls: 'bg-[#EEF2F6] dark:bg-[#172033] text-[#475569] dark:text-[#9AA7BD] border-[#E2E8F0] dark:border-[#1F2A3D]',
      Icon: Clock,
    },
  };

  const { cls, Icon } = toneMap[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] border text-xs font-semibold whitespace-nowrap shrink-0 ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

// Shared Status Stepper
export interface StatusStepperStep {
  key: string;
  label: string;
  state: 'done' | 'active' | 'pending' | 'error';
}

export const StatusStepper: React.FC<{ steps: StatusStepperStep[] }> = ({ steps }) => (
  <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label="Progress steps">
    {steps.map((s, idx) => {
      const cls =
        s.state === 'done'
          ? 'bg-[#15803D]/10 dark:bg-[#34D399]/10 border-[#15803D]/30 dark:border-[#34D399]/35 text-[#15803D] dark:text-[#34D399]'
          : s.state === 'active'
          ? 'bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 border-[#0E7C86]/40 dark:border-[#2CC4CF]/45 text-[#0E7C86] dark:text-[#2CC4CF]'
          : s.state === 'error'
          ? 'bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 border-[#B91C1C]/35 dark:border-[#FB7185]/40 text-[#B91C1C] dark:text-[#FB7185]'
          : 'bg-[#EEF2F6] dark:bg-[#172033] border-[#E2E8F0] dark:border-[#1F2A3D] text-[#475569] dark:text-[#9AA7BD]';
      return (
        <li
          key={s.key}
          className={`p-2.5 rounded-[10px] border flex items-center gap-2 text-xs font-semibold ${cls}`}
        >
          {s.state === 'done' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : s.state === 'error' ? (
            <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : s.state === 'active' ? (
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <span className="w-4 h-4 rounded-full border border-current text-[10px] flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
          )}
          <span className="truncate">{s.label}</span>
        </li>
      );
    })}
  </ol>
);

// Shared Accessible Modal
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`mrs-card w-full ${maxWidthClass} max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3D]">
          <h3 className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-[12px] flex items-center justify-center text-[#475569] dark:text-[#9AA7BD] hover:text-[#0F172A] dark:hover:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

// Shared Data Table with horizontal responsiveness
export interface TableProps {
  headers: string[];
  children: React.ReactNode;
}

export const Table: React.FC<TableProps> = ({ headers, children }) => (
  <div className="mrs-card overflow-x-auto">
    <table className="w-full text-sm text-left">
      <thead className="border-b border-[#E2E8F0] dark:border-[#1F2A3D] text-xs font-medium text-[#475569] dark:text-[#9AA7BD]">
        <tr>
          {headers.map((h) => (
            <th key={h} className="px-4 py-3 font-semibold whitespace-nowrap">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2A3D] tabular-nums">{children}</tbody>
    </table>
  </div>
);

// Shared StateDisplay (Loading, Empty, Error, Success)
export interface StateDisplayProps {
  type: 'loading' | 'empty' | 'error' | 'success';
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const StateDisplay: React.FC<StateDisplayProps> = ({
  type,
  title,
  description,
  action,
}) => {
  const map = {
    loading: { Icon: Loader2, iconCls: 'text-[#0E7C86] dark:text-[#2CC4CF] animate-spin' },
    empty: { Icon: Inbox, iconCls: 'text-[#475569] dark:text-[#9AA7BD]' },
    error: { Icon: XCircle, iconCls: 'text-[#B91C1C] dark:text-[#FB7185]' },
    success: { Icon: CheckCircle2, iconCls: 'text-[#15803D] dark:text-[#34D399]' },
  };
  const { Icon, iconCls } = map[type];

  return (
    <div className="mrs-card p-8 text-center space-y-3">
      <Icon className={`w-8 h-8 mx-auto ${iconCls}`} aria-hidden="true" />
      <h4 className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">{title}</h4>
      {description && (
        <p className="text-sm text-[#475569] dark:text-[#9AA7BD] max-w-md mx-auto">{description}</p>
      )}
      {action && <div className="pt-2 flex justify-center">{action}</div>}
    </div>
  );
};
