import { useState } from 'react'
import TopNav, { type View } from './components/shared/TopNav'
import ProductPanel from './components/product/ProductPanel'
import ChatInterface from './components/chat/ChatInterface'
import AdminDashboard from './components/admin/AdminDashboard'
import type { SearchResult } from './services/api'

const App = () => {
  const [view, setView] = useState<View>('chat')
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(null)
  const [searchQuery,   setSearchQuery]   = useState('')

  const handleResults = (query: string, results: SearchResult[]) => {
    setSearchQuery(query)
    setSearchResults(results)
  }

  return (
    <div className="flex flex-col h-full bg-surface-base">
      <TopNav view={view} setView={setView} />

      {view === 'chat' ? (
        <div className="flex flex-1 overflow-hidden">
          <ProductPanel searchResults={searchResults} searchQuery={searchQuery} />
          <ChatInterface onResults={handleResults} />
        </div>
      ) : (
        <AdminDashboard />
      )}
    </div>
  )
}

export default App