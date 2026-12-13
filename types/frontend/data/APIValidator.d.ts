type VerificationFlightStatus = { key: string; promise: Promise<boolean> } | null
type LastVerifiedKey = string | null