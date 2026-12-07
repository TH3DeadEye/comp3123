import { useSelector } from 'react-redux';
import { selectToken } from './store/authSlice.js';
import LoginForm from './components/LoginForm.jsx';
import Dashboard from './components/Dashboard.jsx';
import StatePanel from './components/StatePanel.jsx';
import ActionLog from './components/ActionLog.jsx';

export default function App() {
  // useSelector subscribes this component to the store and re-renders it
  // whenever the selected value changes.
  const token = useSelector(selectToken);

  return (
    <div className="app">
      <header className="topbar">
        <h1>Redux + JWT demo</h1>
        <p>
          Log in, watch the <strong>state</strong> change as <strong>actions</strong> are{' '}
          <strong>dispatched</strong>, and see how the server checks the token.
        </p>
      </header>

      <main className="layout">
        <div className="column">{token ? <Dashboard /> : <LoginForm />}</div>
        <div className="column">
          <StatePanel />
          <ActionLog />
        </div>
      </main>
    </div>
  );
}
