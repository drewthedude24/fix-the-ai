import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STOP_AT_SUCCESS } from '../levels/trainer'
import type { FromWorker, Progress, ToWorker } from '../levels/types'
import { addReport, bestPerRound } from './history'

const WORKERS = 6
/** Some worlds train in well under a second, so reports are revealed one at a time, this far apart. */
const REVEAL_MS = 100

export function useTraining(world: string) {
  const [rounds, setRounds] = useState<Progress[][]>([])
  const [stoppedEarly, setStoppedEarly] = useState(false)
  const [training, setTraining] = useState(false)
  const [revealed, setRevealed] = useState(0)
  const workersRef = useRef<Worker[]>([])

  const stopAll = useCallback(() => {
    for (const worker of workersRef.current) {
      worker.terminate()
    }
    workersRef.current = []
  }, [])

  const start = useCallback(
    (settings: Record<string, number>) => {
      stopAll()
      setRounds([])
      setStoppedEarly(false)
      setRevealed(0)
      setTraining(true)
      const workers: Worker[] = []
      let finished = 0
      for (let seed = 1; seed <= WORKERS; seed++) {
        const worker = new Worker(
          new URL('./trainWorker.ts', import.meta.url),
          {
            type: 'module',
          },
        )
        let last: Progress | undefined
        worker.onmessage = (event: MessageEvent<FromWorker>) => {
          const message = event.data
          if (message.type === 'progress') {
            last = message.progress
            setRounds((r) => addReport(r, message.progress))
            return
          }
          // One brain succeeded often enough in practice: the others are not needed.
          if (last && last.success >= STOP_AT_SUCCESS) {
            stopAll()
            setStoppedEarly(true)
            setTraining(false)
            return
          }
          finished++
          if (finished === WORKERS) {
            setTraining(false)
          }
        }
        const input: ToWorker = { world, settings, seed }
        worker.postMessage(input)
        workers.push(worker)
      }
      workersRef.current = workers
    },
    [stopAll, world],
  )

  useEffect(() => () => stopAll(), [stopAll])

  // Only rounds every worker has reported, so a drawn point never changes.
  // After an early stop the others were stopped, so show every round, the best brain included.
  const ready = useMemo(
    () => bestPerRound(rounds, WORKERS, stoppedEarly),
    [rounds, stoppedEarly],
  )

  // Reveal one more ready round every REVEAL_MS.
  useEffect(() => {
    if (revealed >= ready.length) return
    const timer = setTimeout(() => setRevealed(revealed + 1), REVEAL_MS)
    return () => clearTimeout(timer)
  }, [revealed, ready.length])

  const history = useMemo(() => ready.slice(0, revealed), [ready, revealed])

  /** Ends training at once. What is already shown stays. */
  const stop = useCallback(() => {
    stopAll()
    setTraining(false)
    setRounds((r) => r.slice(0, revealed))
  }, [stopAll, revealed])

  // Running until the last ready round is shown.
  const running = training || revealed < ready.length

  return { history, running, start, stop }
}
