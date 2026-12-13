import Transition from "motion/Transition"
import { Radio } from "components/ui/elements/Radio"
import { motion } from 'framer-motion'

export function QualitySelectorItem({ 
    resolution, detail, 
    selected, onSelect, 
    isSkeleton = false, index = 0
}: QualityItemProps) {
    if (isSkeleton) {
        return (
            <div className="quality skeleton">
                <div className="flex flex-col gap-1.5">
                    <div className="h-4 w-14 loader" />
                    <div className="h-3 w-22 loader" />
                </div>

                <div className="size-4 loader rounded-full" />
            </div>
        )
    }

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
            className={`quality ${
                selected ? "bg-primary/20 border-primary/20" : "bg-s border-s1 hover:border-border hover:bg-s2/40"
            }`}
        >
            <div className="leading-4">
                <p className="font-medium">{resolution}</p>
                <p className="text-xs font-medium text-muted">{detail}</p>
            </div>

            <Radio selected={selected} />
        </motion.div>
    )
}

export default QualitySelectorItem;