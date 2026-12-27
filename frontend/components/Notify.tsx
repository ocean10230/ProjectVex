import { AnimatePresence, motion } from 'framer-motion'
import { Check, X, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import toast from 'react-hot-toast'
import Transition from "frontend/manager/motion/Transition"

function NotifyContent({
    message,
    Icon,
    params,
    visible,
}: {
    message: string
    Icon?: LucideIcon
    params?: Record<string, string | number>
    visible: boolean
}) {
    const { t } = useTranslation()
    const isError = Icon === X
    const isSuccess = Icon === Check

    const statusClass = isError
        ? "error"
        : isSuccess
            ? "success"
            : "default"

    const text = params ? t(message, params) : t(message)

    return (
        <AnimatePresence mode="wait">
            {visible && (
                <motion.div
                    className={`notification ${statusClass}`}
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 50, opacity: 0 }}
                    transition={{ duration: Transition.Duration - 0.2, ease: Transition.Easing }}
                >
                    {Icon && <Icon className={`icon ${Icon.displayName?.includes("Loader") ? "spin" : ""}`} />}
                    <span className="text">{text}</span>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default function Notify(
    message: string,
    Icon?: LucideIcon,
    params?: Record<string, string | number>
) {
    toast.custom(
        (t) => (
            <NotifyContent
                message={message}
                Icon={Icon}
                params={params}
                visible={t.visible}
            />
        ),
        { duration: 5000 }
    )
}
