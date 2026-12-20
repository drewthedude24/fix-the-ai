import { LEVELS } from '../levels/levels'
import Home from './home/Home'
import Learn from './learn/Learn'
import LevelScreen from './level/LevelScreen'
import { useRoute } from './route'

/** Picks the page from the address: #/ is home, #/level/<id> a level, #/learn/<id> a Learn page. */
export default function App() {
  const [, page, id] = useRoute().split('/')
  const level = LEVELS.find((level) => level.id === id)

  if (page === 'level' && level) return <LevelScreen key={id} level={level} />
  if (page === 'learn' && id) return <Learn id={id} />
  return <Home />
}
