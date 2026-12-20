import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { WIN_PARKED } from '../levels/trainer'
import type { FromWorker, Progress, ToWorker } from '../levels/types'
import { addReport, bestPerRound } from './history'

const WORKERS = 6

export function useTraining() {
  const [rounds, setRounds] = useState<Progress[][]>([])
  const [won, setWon] = useState(false)
  const [running, setRunning] = useState(false)
  const workersRef = useRef<Worker[]>([])

  const stopAll = useCallback(() => {
    for (const worker of workersRef.current) {
      worker.terminate()
    }
    workersRef.current = []
  }, [])

  const start = useCallback(
    (rewards: Record<string, number>) => {
      stopAll()
      setRounds([])
      setWon(false)
      setRunning(true)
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
          // One brain parked well enough: the others are not needed.
          if (last && last.parked >= WIN_PARKED) {
            stopAll()
            setWon(true)
            setRunning(false)
            return
          }
          finished++
          if (finished === WORKERS) {
            setRunning(false)
          }
        }
        const input: ToWorker = { rewards, seed }
        worker.postMessage(input)
        workers.push(worker)
      }
      workersRef.current = workers
    },
    [stopAll],
  )

  useEffect(() => () => stopAll(), [stopAll])

  /** Ends training early. The history stays as it is. */
  const stop = useCallback(() => {
    stopAll()
    setRunning(false)
  }, [stopAll])

  // Only rounds every worker has reported, so a drawn point never changes.
  // After a win the others were stopped, so show every round, winner included.
  const history = useMemo(
    () => bestPerRound(rounds, WORKERS, won),
    [rounds, won],
  )

  return { history, running, start, stop }
}
