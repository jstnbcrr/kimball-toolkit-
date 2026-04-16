import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from './components/Dashboard'
import ChapterReader from './components/ChapterReader'
import SchemaBuilder from './components/SchemaBuilder'
import Glossary from './components/Glossary'
import DesignExercises from './components/DesignExercises'
import Sidebar from './components/Sidebar'
import WelcomeGate from './components/WelcomeGate'
import SunTranCapstone from './components/SunTranCapstone'
import chapters from './data/chapters.json'
import type { Chapter } from './types'
import { loadApp1Context } from './utils/app1Bridge'
import type { App1Context } from './utils/app1Bridge'

const allChapters = chapters as Chapter[]

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [gateCleared, setGateCleared] = useState(false)
  const [app1, setApp1] = useState<App1Context | null>(null)

  useEffect(() => {
    const ctx = loadApp1Context()
    setApp1(ctx)

    // Check if gate was already cleared this session
    const cleared = sessionStorage.getItem('kimball-gate-cleared')
    if (cleared === 'true') setGateCleared(true)

    // Record study streak
    const today = new Date().toDateString()
    const lastOpen = localStorage.getItem('kimball-last-open')
    if (lastOpen !== today) {
      localStorage.setItem('kimball-last-open', today)
    }
  }, [])

  function handleGateEnter() {
    sessionStorage.setItem('kimball-gate-cleared', 'true')
    setGateCleared(true)
  }

  // Show loading state briefly while we read localStorage
  if (app1 === null) return null

  // Show WelcomeGate until cleared
  if (!gateCleared) {
    return <WelcomeGate app1={app1} onEnter={handleGateEnter} />
  }

  return (
    <BrowserRouter>
      <div className="flex h-screen overflow-hidden bg-[#0A0F1E]">
        <Sidebar
          chapters={allChapters}
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((v) => !v)}
        />

        <main className="flex-1 overflow-y-auto transition-all duration-300">
          <Routes>
            <Route path="/" element={<Dashboard chapters={allChapters} app1={app1} />} />
            <Route
              path="/chapter/:number"
              element={<ChapterReader chapters={allChapters} app1={app1} />}
            />
            <Route path="/schema" element={<SchemaBuilder />} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/exercises" element={<DesignExercises app1={app1} />} />
            <Route path="/capstone" element={<SunTranCapstone app1={app1} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
