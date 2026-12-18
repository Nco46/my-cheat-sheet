import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { baseCommands } from './data/baseCommands';
import { CheatSheetProvider } from './store/CheatSheetStore';
import { NotificationsProvider } from './store/notifications';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NotificationsProvider>
      <CheatSheetProvider base={baseCommands}>
        <App />
      </CheatSheetProvider>
    </NotificationsProvider>
  </StrictMode>,
);
