import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/base.css'
import './styles/shell.css'
import './styles/views.css'
import './styles/games.css'

const root = document.getElementById('root')
if (root) {
  ReactDOM.createRoot(root).render(<App />)
}
