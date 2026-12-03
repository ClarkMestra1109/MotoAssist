import {
  forwardRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react"

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ")
}

type ButtonVariant = "primary" | "secondary" | "emergency" | "ghost"

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-alert text-white shadow-lg shadow-alert/15 hover:bg-orange-500",
  secondary:
    "border border-border bg-surface-2 text-text hover:bg-surface-raised",
  emergency:
    "bg-emergency text-white shadow-lg shadow-emergency/20 hover:bg-red-500",
  ghost: "bg-transparent text-subtle hover:bg-white/5 hover:text-text",
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  loading?: boolean
  icon?: ReactNode
  fullWidth?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      loading = false,
      icon,
      fullWidth = false,
      className,
      children,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
          buttonVariants[variant],
          fullWidth && "w-full",
          className,
        )}
        {...props}
      >
        {loading ? <Spinner size="sm" label="Cargando" /> : icon}
        {children}
      </button>
    )
  },
)

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, className, required, ...props },
  ref,
) {
  const inputId = id ?? `field-${label.toLowerCase().replace(/\s+/g, "-")}`
  const helpId = `${inputId}-help`

  return (
    <label
      htmlFor={inputId}
      className="grid gap-2 text-sm font-medium text-text"
    >
      <span>
        {label}
        {required && (
          <span className="ml-1 text-emergency" aria-hidden="true">
            *
          </span>
        )}
      </span>
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={hint || error ? helpId : undefined}
        className={cn(
          "min-h-11 w-full rounded-xl border bg-surface px-4 py-3 text-base text-text placeholder:text-muted transition",
          error
            ? "border-emergency focus:border-emergency"
            : "border-border hover:border-muted focus:border-alert",
          className,
        )}
        {...props}
      />
      {(hint || error) && (
        <span
          id={helpId}
          className={cn("text-xs", error ? "text-red-400" : "text-muted")}
        >
          {error ?? hint}
        </span>
      )}
    </label>
  )
})

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { interactive = false, className, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        "rounded-2xl border border-border/70 bg-surface p-5",
        interactive && "transition hover:-translate-y-0.5 hover:border-muted",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
})

type AlertTone = "info" | "warning" | "error" | "success"

const alertTones: Record<AlertTone, string> = {
  info: "border-border bg-surface-2 text-text",
  warning: "border-alert/40 bg-alert-dim text-orange-200",
  error: "border-emergency/40 bg-emergency-dim text-red-200",
  success: "border-success/40 bg-success-dim text-green-200",
}

export function Alert({
  title,
  children,
  tone = "info",
  icon,
  className,
}: {
  title: string
  children?: ReactNode
  tone?: AlertTone
  icon?: ReactNode
  className?: string
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-xl border p-4",
        alertTones[tone],
        className,
      )}
    >
      {icon && (
        <span className="mt-0.5 shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <p className="font-display text-lg font-bold uppercase tracking-wide">
          {title}
        </p>
        {children && (
          <div className="mt-1 text-sm leading-relaxed opacity-80">
            {children}
          </div>
        )}
      </div>
    </div>
  )
}

export function Modal({
  open,
  title,
  children,
  footer,
  onClose,
}: {
  open: boolean
  title: string
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
}) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-black/70 p-4 backdrop-blur-sm sm:place-items-center"
      role="presentation"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <p
            id="modal-title"
            className="font-display text-2xl font-bold uppercase tracking-wide text-text"
          >
            {title}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid min-h-11 min-w-11 place-items-center rounded-xl text-muted transition hover:bg-white/5 hover:text-text"
          >
            <span aria-hidden="true" className="text-2xl leading-none">
              ×
            </span>
          </button>
        </div>
        <div className="text-sm leading-relaxed text-subtle">{children}</div>
        {footer && (
          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {footer}
          </div>
        )}
      </section>
    </div>
  )
}

export function Spinner({
  size = "md",
  label = "Cargando",
}: {
  size?: "sm" | "md"
  label?: string
}) {
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={cn("animate-spin", size === "sm" ? "size-4" : "size-6")}
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="3"
          opacity="0.25"
        />
        <path
          d="M12 3a9 9 0 0 1 9 9"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className={cn(size === "sm" ? "sr-only" : "text-sm text-muted")}>
        {label}
      </span>
    </span>
  )
}

export function StateMessage({
  title,
  description,
  icon,
  action,
  tone = "empty",
}: {
  title: string
  description: string
  icon?: ReactNode
  action?: ReactNode
  tone?: "empty" | "error"
}) {
  return (
    <Card
      className="flex min-h-56 flex-col items-center justify-center text-center"
      role={tone === "error" ? "alert" : "status"}
    >
      {icon && (
        <div
          className={cn(
            "mb-4 grid size-14 place-items-center rounded-2xl",
            tone === "error"
              ? "bg-emergency-dim text-emergency"
              : "bg-surface-2 text-alert",
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <p className="font-display text-2xl font-bold uppercase tracking-wide text-text">
        {title}
      </p>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  )
}

export interface NavigationItem {
  id: string
  label: string
  icon: ReactNode
}

export function BottomNavigation({
  items,
  activeId,
  onChange,
}: {
  items: NavigationItem[]
  activeId: string
  onChange: (id: string) => void
}) {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-ground/95 backdrop-blur md:left-0 md:right-auto md:top-0 md:h-screen md:w-20 md:border-r md:border-t-0 md:bg-ground md:flex-col"
    >
      <div className="mx-auto flex h-20 max-w-md items-center justify-around px-3 md:h-full md:w-full md:flex-col md:justify-center md:gap-4 md:py-6">
        {items.map((item) => {
          const active = item.id === activeId
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 min-w-16 flex-col items-center justify-center gap-1 rounded-xl px-3 text-xs font-medium transition md:w-16 md:py-3",
                active
                  ? "md:bg-white/5 text-alert"
                  : "text-muted hover:bg-white/5 hover:text-subtle",
              )}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span className="md:hidden">{item.label}</span>
              <span className="hidden md:block text-[10px] uppercase tracking-wider">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
