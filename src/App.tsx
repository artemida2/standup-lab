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

export function App() {
  const { route } = useStore()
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
      <div key={route} className="animate-fade-up">
        {page}
      </div>
    </Layout>
  )
}
