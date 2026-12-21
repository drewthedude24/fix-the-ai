import { MAX_ROUNDS, train } from '../levels/trainer'
import type { FromWorker, ToWorker } from '../levels/types'
import { WORLDS } from '../levels/worlds'

self.onmessage = (event: MessageEvent<ToWorker>) => {
  const { world, settings, seed } = event.data
  train(WORLDS[world], settings, seed, MAX_ROUNDS, (progress) => {
    const message: FromWorker = { type: 'progress', progress }
    self.postMessage(message)
  })
  const done: FromWorker = { type: 'done' }
  self.postMessage(done)
}
