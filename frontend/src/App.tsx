import { useState } from 'react'
import { MessageCircle, LayoutGrid } from 'lucide-react'
import TopNav, { type View } from './components/shared/TopNav'
import ProductPanel from './components/product/ProductPanel'
import ChatInterface from './components/chat/ChatInterface'
import AdminDashboard from './components/admin/AdminDashboard'
import CatalogProvider from './context/CatalogProvider'

const App = () => {
  const [view, setView] = useState<View>('chat')
  const [pane, setPane] = useState<'chat' | 'products'>('chat')

  return (
    <CatalogProvider>
      <div className="flex flex-col h-full bg-void">
        <TopNav view={view} setView={setView} />

        {view === 'chat' ? (
          <>
            <div className="lg:hidden flex gap-1 p-2 border-b border-graphite shrink-0" role="tablist">
              {([['chat', 'Chat', MessageCircle], ['products', 'Products', LayoutGrid]] as const).map(([id, label, Icon]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={pane === id}
                  onClick={() => setPane(id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[13px] cursor-pointer border-none ${pane === id ? 'bg-white/10 text-ink font-medium' : 'bg-transparent text-ink-fade'
                    }`}
                >
                  <Icon size={13} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-1 min-h-0 overflow-hidden">
              <div className={`${pane === 'products' ? 'flex' : 'hidden'} lg:flex w-full lg:w-auto min-h-0`}>
                <ProductPanel />
              </div>
              <div className={`${pane === 'chat' ? 'flex' : 'hidden'} lg:flex flex-1 min-w-0 min-h-0`}>
                <ChatInterface />
              </div>
            </div>
          </>
        ) : (
          <AdminDashboard />
        )}
      </div>
    </CatalogProvider>
  )
}

export default App;