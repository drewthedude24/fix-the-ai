import type { ReactNode } from 'react'

/** Every lesson drawing, from all the files in ./pictures/, by name. */
const PICTURES: Record<string, ReactNode> = Object.assign(
  {},
  ...Object.values(
    import.meta.glob<Record<string, ReactNode>>('./pictures/*.tsx', {
      eager: true,
      import: 'pictures',
    }),
  ),
)

/** The drawing for one step of a lesson, by the `picture` name in its JSON file. */
export default function Picture({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 200 110" aria-hidden="true">
      {PICTURES[name]}
    </svg>
  )
}
