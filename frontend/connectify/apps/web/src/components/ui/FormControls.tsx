import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

/** Shared field/button classes so dialogs match auth density and focus treatment. */

export const fieldLabelClassName = "text-sm font-medium"

export const fieldInputClassName =
  "h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"

export const labeledInputClassName = `mt-1.5 ${fieldInputClassName}`

export const checkboxClassName = "size-4 accent-primary"

export const primaryButtonClassName =
  "inline-flex h-8 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"

export const ghostButtonClassName =
  "inline-flex h-8 items-center justify-center rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"

interface FieldProps {
  id: string
  label: string
  error?: string | null
  children?: ReactNode
}

export function Field({ id, label, error, children }: FieldProps) {
  const errorId = `${id}-error`
  return (
    <div>
      <label htmlFor={id} className={fieldLabelClassName}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function TextField({
  id,
  label,
  error,
  className,
  ...inputProps
}: FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> & { className?: string }) {
  const errorId = `${id}-error`
  return (
    <Field id={id} label={label} error={error}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(labeledInputClassName, className)}
        {...inputProps}
      />
    </Field>
  )
}

export function FormActions({ children }: { children: ReactNode }) {
  return <div className="flex justify-end gap-2 pt-1">{children}</div>
}

export function PrimaryButton({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="submit" className={cn(primaryButtonClassName, className)} {...props} />
}

export function GhostButton({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cn(ghostButtonClassName, className)} {...props} />
}
