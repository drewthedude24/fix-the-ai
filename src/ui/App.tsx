import styles from './App.module.css'

export default function App() {
  return (
    <main className={styles.page}>
      <h1>Fix the AI</h1>
      <p>A game where you fix AIs that learned the wrong thing.</p>
      <p className={styles.status}>In development. Nothing to play yet.</p>
    </main>
  )
}
