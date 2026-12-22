import { AnimatePresence, motion } from "framer-motion"
import { ChevronDown } from "lucide-react"
import { useEffect, useRef, useState } from "preact/hooks"
import Transition from "frontend/manager/motion/Transition"

export default function Dropdown({ options, value, onChange, className }: DropdownProps & { className?: string }) {
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const HandleClick = (event: MouseEvent) => dropdownRef.current && !dropdownRef.current.contains(event.target as Node) && setIsOpen(false)
        document.addEventListener("mousedown", HandleClick)
        return () => document.removeEventListener("mousedown", HandleClick)
    }, [])

    return (
        <div className={`dropdown ${className} ${isOpen ? "z-99" : ""}`} ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`${className} trigger bg-background text-foreground`}
            >
                <span>{value}</span>
                <ChevronDown className={`icon ${!isOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence mode="wait">
                {isOpen && (
                    <motion.div
                        className="absolute left-0 right-0 top-full pt-1 z-50"
                        initial={{ y: -10, opacity: 0 }}
                        animate={{ y: 0,  opacity: 1 }}
                        exit=   {{ y: -10, opacity: 0 }}
                        transition={{
                            ease: Transition.Easing,
                            duration: 0.2
                        }}
                    >
                        <div className="menu">
                            {options.map((option) => (
                                <button
                                    // @ts-ignore
                                    role="region"
                                    key={option}
                                    type="button"
                                    onClick={() => {
                                        onChange?.(option)
                                        setIsOpen(false)
                                    }}
                                    className={`item smooth ${
                                        option === value 
                                            ? "bg-linear-135 from-primary/20 to-secondary/20 text-[color-mix(in_srgb,var(--color-secondary),white_20%)]" 
                                            : "text-foreground bg-linear-135 from-transparent to-transparent hover:bg-muted/10"
                                    }`}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}