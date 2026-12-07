// Phase 0 Verification View:
// Calls GET /api/health on load and displays "Backend connected" when API + PostgreSQL respond.

import { useEffect, useState } from 'react';
import { ShieldCheck, HeartHandshake, AlertCircle, RefreshCw } from 'lucide-react';
import apiClient from './api/client';

export default function App() {
  const [status, setStatus] = useState('checking'); // 'checking' | 'connected' | 'error'
  const [healthData, setHealthData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const checkBackend = async () => {
    setStatus('checking');
    setErrorMsg('');
    try {
      const response = await apiClient.get('/health');
      setHealthData(response.data);
      setStatus('connected');
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          'Could not reach backend API. Make sure the backend server and PostgreSQL are running.'
      );
      setStatus('error');
    }
  };

  useEffect(() => {
    checkBackend();
  }, []);

  return (
    <main className="min-h-screen bg-surface flex items-center justify-center p-6">
      <section className="w-full max-w-xl bg-surface-card rounded-lg shadow-soft border border-outline-variant p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-lg bg-teal-tint flex items-center justify-center text-teal-deep">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-on-surface">SoulConnect</h1>
            <p className="text-sm text-on-surface-muted">
              Mental Health &amp; Wellbeing Support System (Phase 0 Scaffold)
            </p>
          </div>
        </div>

        <p className="text-on-surface mb-6 leading-relaxed">
          A private, stigma-free wellbeing space for university students. This scaffold verifies
          that the React frontend, Express API, and PostgreSQL database are wired together.
        </p>

        {/* Backend connection status badge */}
        {status === 'checking' && (
          <div className="rounded-lg bg-lavender-tint text-lavender-deep p-4 flex items-center gap-3">
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span className="font-semibold">Checking connection to backend API...</span>
          </div>
        )}

        {status === 'connected' && (
          <div className="rounded-lg bg-teal-tint text-teal-deep p-4 border border-soft-teal/40">
            <div className="flex items-center gap-2 font-bold text-lg">
              <ShieldCheck className="w-6 h-6" />
              <span>Backend connected</span>
            </div>
            <p className="text-sm mt-1 text-on-surface">
              Database status: <strong>{healthData?.database}</strong> &middot; Service:{' '}
              <strong>{healthData?.service}</strong>
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-lg bg-alert-amber-tint text-on-surface p-4 border border-alert-amber">
            <div className="flex items-center gap-2 font-bold text-lg">
              <AlertCircle className="w-6 h-6 text-crisis-deep" />
              <span>Backend not connected yet</span>
            </div>
            <p className="text-sm mt-1 text-on-surface-muted">{errorMsg}</p>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <span className="text-xs text-on-surface-muted">
            Endpoint: <code>GET /api/health</code>
          </span>
          <button
            type="button"
            onClick={checkBackend}
            className="px-4 py-2 rounded-md bg-soft-teal text-white font-semibold text-sm hover:bg-teal-deep transition-colors"
          >
            Re-check Connection
          </button>
        </div>
      </section>
    </main>
  );
}
