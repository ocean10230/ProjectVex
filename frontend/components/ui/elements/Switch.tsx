import { useState } from 'react'

const Switch = ({ Checked, OnChecked }: SwitchProps) => {
    const [internalChecked, setInternalChecked] = useState(Checked ?? false)
    const isControlled = Checked !== undefined
    const isChecked = isControlled ? Checked : internalChecked

    const toggle = () => {
        const next = !isChecked
        if (!isControlled) setInternalChecked(next)
        OnChecked?.(next)
    }

    return (<button
        type="button"
        role="switch"
        aria-checked={isChecked}
        onClick={toggle}
        className="switch"
    >
        <span className="switch-thumb" />
    </button>);
}

export default Switch;
