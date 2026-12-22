import { create } from "zustand";
import { AnimatePresence, motion } from 'framer-motion'
import { X } from "lucide-react";
import Transition from "frontend/manager/motion/Transition";

export const ModalContext = create<ModalInterface>()((set) => ({
    Display: false,
    Title: "",
    Content: "",
    Actions: [],
    CloseButton: false,

    SetContent: ({ Actions, Title, Content, CloseButton = false }) =>
        set((prev) => ({ ...prev, Actions, Title, Content, CloseButton })),
    SetDisplay: (Display, CloseButton) =>
        set((prev) => ({ ...prev, Display, CloseButton })),
}))

export default function ModalRenderer() {
    const Context = ModalContext()

    return (
        <AnimatePresence>
            {Context.Display && (
                <motion.div
                    initial={{ opacity: 0 }}
                    exit={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={Transition}
                    className="modal-backdrop"
                >
                    <div className="modal">
                        <div className="modal-header">
                            <p className="modal-title">{Context.Title}</p>
                            {Context.CloseButton && (
                                <button
                                    type="button"
                                    role="region"
                                    className="modal-close"
                                    onClick={() => Context.SetDisplay(false)}
                                >
                                    <X className="size-3" />
                                </button>
                            )}
                        </div>

                        <div className="modal-body">
                            {Context.Content}
                        </div>

                        <div className="modal-actions">
                            {Context.Actions.map((Action) => Action)}
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}