import { MAX_ROUNDS, train } from '../levels/trainer'
import type { FromWorker, ToWorker } from '../levels/types'

self.onmessage = (event: MessageEvent<ToWorker>) => {
  const { rewards, seed } = event.data
  train(rewards, seed, MAX_ROUNDS, (progress) => {
    const message: FromWorker = { type: 'progress', progress }
    self.postMessage(message)
  })
  const done: FromWorker = { type: 'done' }
  self.postMessage(done)
}
