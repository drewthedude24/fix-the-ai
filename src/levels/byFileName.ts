/**
 * Re-keys what `import.meta.glob` found by bare file name, so
 * './worlds/parking.ts' becomes 'parking'. This is how worlds, views, pictures
 * and card art are found without a list to edit.
 */
export function byFileName<T>(files: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(files).map(([path, file]) => [
      path.split('/').pop()!.split('.')[0],
      file,
    ]),
  )
}
