export class TaskLock {
  private _running: Promise<unknown> | null = null
  private _taskName: string | null = null

  get busy() {
    return this._running != null
  }

  get taskName() {
    return this._taskName
  }

  /**
   * If already running, returns undefined.
   * Otherwise starts the task and returns its promise.
   */
  tryRun<T>(taskName: string, fn: () => Promise<T>): Promise<T> | undefined {
    if (this._running) return undefined

    this._taskName = taskName
    const p = fn().finally(() => {
      this._running = null
      this._taskName = null
    })
    this._running = p
    return p
  }
}
