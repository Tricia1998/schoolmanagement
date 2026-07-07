import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
// @ts-ignore: allow importing CSS as a side-effect without type declarations
import './index.css';

// ── Install global fetch interceptor BEFORE rendering ─────────────────────
// This ensures every /api/ call from App.tsx and all components automatically
// carries the X-School-ID header so data is scoped to the correct school.
import { bootstrapSchoolId } from './apiFetch.ts';
bootstrapSchoolId(); // fire and forget — interceptor is synchronous

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
