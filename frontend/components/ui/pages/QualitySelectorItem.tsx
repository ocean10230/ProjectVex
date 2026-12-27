import Transition from "frontend/manager/motion/Transition"
import { Radio } from "components/ui/elements/Radio"
import { motion } from 'framer-motion'

export function QualitySelectorItem({ 
    resolution, detail, 
    selected, onSelect, 
    isSkeleton = false, index = 0
}: QualityItemProps) {
    if (isSkeleton)
        return (
            <div className="quality skeleton">
                <div className="metadata">
                    <div className="title loader" />
                    <div className="description loader" />
                </div>

                <div className="loader-icon loader" />
            </div>
        )

    return (
        <motion.div
            initial={{ y: 15, opacity: 0, filter: "blur(2px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 15, opacity: 0, filter: "blur(5px)" }}
            transition={{
                duration: 0.35,
                delay: 0.075 * Math.min(index, 3),
                ease: Transition.Easing
            }}

            onClick={onSelect}
            className={`quality ${selected && "selected"}`}
        >
            <div className="metadata">
                <p className="title">{resolution}</p>
                <p className="description">{detail}</p>
            </div>

            <Radio selected={selected} />
        </motion.div>
    )
}

export default QualitySelectorItem;