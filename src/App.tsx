import { Layout } from './components/Layout'
import { useStore } from './store/store'
import { Home } from './pages/Home'
import { JokeDoctor } from './pages/JokeDoctor'
import { IdeaGenerator } from './pages/IdeaGenerator'
import { HallSimulator } from './pages/HallSimulator'
import { SetBuilder } from './pages/SetBuilder'
import { JokeLibrary } from './pages/JokeLibrary'
import { Community } from './pages/Community'
import { SettingsPage } from './pages/Settings'
import { PitchDeck } from './pitch/slides'
import { useEffect, useState } from 'react'

const isPitch = () => window.location.hash.startsWith('#/pitch')

export function App() {
  const { route } = useStore()
  const [pitch, setPitch] = useState(isPitch)
  useEffect(() => {
    const on = () => setPitch(isPitch())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  if (pitch) return <PitchDeck />
  const page = {
    home: <Home />,
    doctor: <JokeDoctor />,
    ideas: <IdeaGenerator />,
    hall: <HallSimulator />,
    sets: <SetBuilder />,
    library: <JokeLibrary />,
    community: <Community />,
    settings: <SettingsPage />,
  }[route]
  return (
    <Layout>
      <div key={route} className="fade-in">
        {page}
      </div>
    </Layout>
  )
}
