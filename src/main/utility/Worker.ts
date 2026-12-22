export const PatchWorker = () => {
    const NativeWorker = self.Worker

    function PatchedWorker(scriptURL: string, options?: WorkerOptions) {
        return new NativeWorker(scriptURL, { ...options, type: "classic" })
    }

    PatchedWorker.prototype = NativeWorker.prototype
    Object.setPrototypeOf(PatchedWorker, NativeWorker)
    self.Worker = PatchedWorker as unknown as typeof Worker
}