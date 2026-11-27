import { Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import AddExpensePage from './pages/AddExpensePage'
import ExpensesPage from './pages/ExpensesPage'
import NotFoundPage from './pages/NotFoundPage'

// The router is supplied from outside (BrowserRouter in main.tsx,
// MemoryRouter in tests). Any URL not listed here shows the 404 page.
function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<ExpensesPage />} />
          <Route path="/expenses/new" element={<AddExpensePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  )
}

export default App
