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
        <div className={`dropdown ${className ?? ""} ${isOpen ? "open" : ""}`} ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`${className ?? ""} trigger`}
            >
                <span>{value}</span>
                <ChevronDown className={`icon ${!isOpen ? "collapsed" : ""}`} />
            </button>

            <AnimatePresence mode="wait">
                {isOpen && (
                    <motion.div
                        className="container"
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
                                        option === value && "selected"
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