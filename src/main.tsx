import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import '@/index.css';
import { initPwaLifecycle } from '@/services/pwa/registerPwa';

import { initializeSession } from '@/services/cloud/session';

initPwaLifecycle();

const root = createRoot(document.getElementById('root')!);
root.render(<p className="p-6" role="status">Opening workspace…</p>);
void initializeSession().then(() => root.render(
  <StrictMode>
    <App />
  </StrictMode>,
));
