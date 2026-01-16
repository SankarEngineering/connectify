import React from 'react'

type AlertType = "success" | "error" | "info" | "warning" | "dark"

interface AlertProps {
    message: string
    type: AlertType
    onClose?: () => void
    className?: string
}

const alertStyles: Record<AlertType, { container: string; button: string }> = {
    success: {
        container: "bg-success-soft text-fg-success-strong",
        button: "focus:ring-success-medium hover:bg-success-medium"
    },
    error: {
        container: "bg-danger-soft text-fg-danger-strong",
        button: "focus:ring-danger-medium hover:bg-danger-medium"
    },
    info: {
        container: "bg-brand-softer text-fg-brand-strong",
        button: "focus:ring-brand-medium hover:bg-brand-soft"
    },
    warning: {
        container: "bg-warning-soft text-fg-warning-strong",
        button: "focus:ring-warning-medium hover:bg-warning-medium"
    },
    dark: {
        container: "bg-neutral-secondary-medium text-heading",
        button: "focus:ring-neutral-tertiary hover:bg-neutral-tertiary-medium"
    }
}

const Alert: React.FC<AlertProps> = ({ message, type, onClose, className = "" }) => {
    const styles = alertStyles[type]

    return (
        <div
            className={`flex sm:items-center p-4 text-sm rounded-base ${styles.container} ${className}`}
            role="alert"
        >
            <svg
                className="w-4 h-4 shrink-0 mt-0.5 md:mt-0"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                fill="none"
                viewBox="0 0 24 24"
            >
                <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M10 11h2v5m-2 0h4m-2.592-8.5h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                />
            </svg>
            <span className="sr-only">{type}</span>
            <div className="ms-2 text-sm flex-1">
                {message}
            </div>
            {onClose && (
                <button
                    type="button"
                    className={`ms-auto -mx-1.5 -my-1.5 rounded focus:ring-2 p-1.5 inline-flex items-center justify-center h-8 w-8 shrink-0 ${styles.button}`}
                    aria-label="Close"
                    onClick={onClose}
                >
                    <span className="sr-only">Close</span>
                    <svg
                        className="w-4 h-4"
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        fill="none"
                        viewBox="0 0 24 24"
                    >
                        <path
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M6 18 17.94 6M18 18 6.06 6"
                        />
                    </svg>
                </button>
            )}
        </div>
    )
}

export default Alert
