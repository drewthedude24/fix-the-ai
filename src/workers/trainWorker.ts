import { TRAINERS } from '../levels/trainers'
import type { FromWorker, ToWorker } from '../levels/types'

self.onmessage = (event: MessageEvent<ToWorker>) => {
  const { world, settings, seed } = event.data
  TRAINERS[world].train(settings, seed, (progress) => {
    const message: FromWorker = { type: 'progress', progress }
    self.postMessage(message)
  })
  const done: FromWorker = { type: 'done' }
  self.postMessage(done)
}
