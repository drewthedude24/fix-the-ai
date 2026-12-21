import type { ReactNode } from 'react'
import { byFileName } from '../../levels/byFileName'

/** Every card picture, by level id: the file name in ./art/. */
const ART = byFileName(
  import.meta.glob<ReactNode>('./art/*.tsx', {
    eager: true,
    import: 'default',
  }),
)

/** The small picture on a home page card, by level id. Unknown ids get a plain plus sign. */
export default function LevelArt({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 200 110" aria-hidden="true">
      {ART[id] ?? ART.maker}
    </svg>
  )
}
