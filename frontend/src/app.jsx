import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  ShieldAlert, ShieldCheck, Lock, UserPlus, LogOut,
  BarChart3, Database, Search, Activity, Bell, X,
  TrendingUp, AlertTriangle, CheckCircle, Clock,
  ChevronRight, Filter, Download, RefreshCw, Eye,
  Zap, Globe, CreditCard, Hash
} from 'lucide-react';

const API_BASE_URL = "http://127.0.0.1:8000";

const CATEGORIES = [
  { value: 'es_transport', label: 'Transport' },
  { value: 'es_food', label: 'Food & Dining' },
  { value: 'es_health', label: 'Health' },
  { value: 'es_leisure', label: 'Leisure' },
  { value: 'es_home', label: 'Home' },
  { value: 'es_fashion', label: 'Fashion' },
  { value: 'es_sports', label: 'Sports' },
  { value: 'es_tech', label: 'Technology' },
  { value: 'es_travel', label: 'Travel' },
  { value: 'es_otherservices', label: 'Other Services' },
];

function RiskMeter({ probability }) {
  const pct = Math.round(probability * 100);
  const angle = -135 + pct * 2.7;
  const color = pct >= 70 ? '#ef4444' : pct >= 40 ? '#f59e0b' : '#10b981';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem 0' }}>
      <svg width="180" height="110" viewBox="0 0 180 110">
        <defs>
          <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="#1e293b" strokeWidth="14" strokeLinecap="round" />
        <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="url(#arcGrad)" strokeWidth="10" strokeLinecap="round" opacity="0.8" />
        <g transform={`rotate(${angle}, 90, 95)`}>
          <line x1="90" y1="95" x2="90" y2="32" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="90" cy="95" r="5" fill="white" />
        </g>
        <text x="90" y="76" textAnchor="middle" fill="white" fontSize="22" fontWeight="700">{pct}%</text>
        <text x="90" y="92" textAnchor="middle" fill="#94a3b8" fontSize="11">Risk Score</text>
        <text x="22" y="108" fill="#10b981" fontSize="10" fontWeight="600">LOW</text>
        <text x="154" y="108" fill="#ef4444" fontSize="10" fontWeight="600" textAnchor="end">HIGH</text>
      </svg>
    </div>
  );
}

function Toast({ toasts, removeToast }) {
  return (
    <div style={{ position: 'fixed', top: '1.5rem', right: '1.5rem', zIndex: 999, display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '340px' }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          background: t.type === 'fraud' ? '#450a0a' : t.type === 'safe' ? '#052e16' : '#1e293b',
          border: `1px solid ${t.type === 'fraud' ? '#ef4444' : t.type === 'safe' ? '#10b981' : '#334155'}`,
          borderRadius: '12px', padding: '0.85rem 1rem',
          display: 'flex', alignItems: 'flex-start', gap: '10px',
          animation: 'slideIn 0.3s ease',
          boxShadow: '0 4px 24px rgba(0,0,0,0.4)'
        }}>
          {t.type === 'fraud' ? <ShieldAlert size={16} color="#ef4444" style={{ marginTop: 2, flexShrink: 0 }} /> :
           t.type === 'safe' ? <ShieldCheck size={16} color="#10b981" style={{ marginTop: 2, flexShrink: 0 }} /> :
           <Bell size={16} color="#94a3b8" style={{ marginTop: 2, flexShrink: 0 }} />}
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: 'white' }}>{t.title}</p>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#94a3b8' }}>{t.message}</p>
          </div>
          <button onClick={() => removeToast(t.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569', padding: 0, lineHeight: 1 }}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <div style={{
      background: '#0f172a', border: '1px solid #1e293b', borderRadius: '16px',
      padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
        <div style={{ padding: '6px', background: accent + '22', borderRadius: '8px' }}>
          <Icon size={14} color={accent} />
        </div>
      </div>
      <p style={{ margin: 0, fontSize: '28px', fontWeight: 800, color: 'white', lineHeight: 1 }}>{value}</p>
      {sub && <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>{sub}</p>}
    </div>
  );
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [suggestions, setSuggestions] = useState({ customers: [], merchants: [] });
useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/suggestions`);
        setSuggestions(response.data);
      } catch (err) {
        console.error("Failed to fetch suggestions:", err);
      }
    };
    
    // Only fetch from Neo4j if the user is logged in
    if (isLoggedIn) {
      fetchSuggestions();
    }
  }, [isLoggedIn]);
  const [activeTab, setActiveTab] = useState('analysis');
  const [toasts, setToasts] = useState([]);
  const [history, setHistory] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const toastIdRef = useRef(0);

  const [formData, setFormData] = useState({
    step: 1, customer_id: '', merchant_id: '', amount: '', category: 'es_transport'
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const stats = {
    total: history.length,
    fraud: history.filter(h => h.is_fraud).length,
    safe: history.filter(h => !h.is_fraud).length,
    avgRisk: history.length ? Math.round(history.reduce((s, h) => s + h.fraud_probability, 0) / history.length * 100) : 0
  };

  const addToast = (title, message, type = 'info') => {
    const id = ++toastIdRef.current;
    setToasts(p => [...p, { id, title, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4500);
  };

  const removeToast = id => setToasts(p => p.filter(t => t.id !== id));

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      await axios.post(`${API_BASE_URL}${endpoint}`, { username, password });
      if (authMode === 'login') {
        setIsLoggedIn(true);
        addToast('Welcome back', `Logged in as ${username}`, 'info');
      } else {
        addToast('Registered', 'Account created. Please sign in.', 'info');
        setAuthMode('login');
      }
    } catch (err) {
      addToast('Auth Failed', err.response?.data?.detail || 'Check if backend is running', 'info');
    }
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const payload = { ...formData, step: Number(formData.step), amount: parseFloat(formData.amount) };
      const response = await axios.post(`${API_BASE_URL}/predict`, payload);
      const data = response.data;
      setResult(data);
      const entry = {
        id: Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        customer_id: formData.customer_id,
        merchant_id: formData.merchant_id,
        amount: parseFloat(formData.amount),
        category: formData.category,
        is_fraud: data.is_fraud,
        fraud_probability: data.fraud_probability,
        graph_data: data.graph_data
      };
      setHistory(prev => [entry, ...prev].slice(0, 50));
      if (data.is_fraud) {
        addToast('Fraud Detected!', `Transaction from ${formData.customer_id} flagged at ${(data.fraud_probability * 100).toFixed(1)}% risk`, 'fraud');
      } else {
        addToast('Transaction Verified', `Safe — ${(data.fraud_probability * 100).toFixed(1)}% risk score`, 'safe');
      }
    } catch {
      addToast('Prediction Error', 'Check VS Code Terminal for crash logs.', 'info');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setHistory([]);
    setResult(null);
    setUsername('');
    setPassword('');
  };

  const filteredHistory = history.filter(h =>
    filterStatus === 'all' ? true : filterStatus === 'fraud' ? h.is_fraud : !h.is_fraud
  );

  const exportCSV = () => {
    const headers = ['Time', 'Customer', 'Merchant', 'Amount', 'Category', 'Risk%', 'Status'];
    const rows = history.map(h => [
      h.timestamp, h.customer_id, h.merchant_id,
      h.amount.toFixed(2), h.category,
      (h.fraud_probability * 100).toFixed(1),
      h.is_fraud ? 'FRAUD' : 'SAFE'
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'fraudguard_audit.csv'; a.click();
  };

  // LOGIN PAGE
  if (!isLoggedIn) {
    return (
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700;800&display=swap');
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Space Grotesk', sans-serif; }
          @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
          @keyframes pulse { 0%,100%{opacity:.6} 50%{opacity:1} }
          @keyframes slideIn { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }
          .auth-input { width:100%; background:#0f172a; border:1px solid #1e293b; color:white; padding:14px 16px; border-radius:12px; font-size:15px; outline:none; transition:border-color 0.2s; font-family:inherit; }
          .auth-input:focus { border-color:#3b82f6; }
          .auth-input::placeholder { color:#475569; }
          .auth-btn { width:100%; background:#2563eb; color:white; font-weight:800; padding:16px; border-radius:12px; border:none; cursor:pointer; font-size:15px; letter-spacing:0.04em; transition:all 0.2s; font-family:inherit; }
          .auth-btn:hover { background:#1d4ed8; transform:translateY(-1px); }
        `}</style>
        <Toast toasts={toasts} removeToast={removeToast} />
        <div style={{ minHeight: '100vh', background: '#020617', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', fontFamily: "'Space Grotesk', sans-serif" }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 20% 50%, #1e3a5f22 0%, transparent 50%), radial-gradient(circle at 80% 20%, #1e293b33 0%, transparent 40%)', pointerEvents: 'none' }} />
          <div style={{ animation: 'fadeUp 0.6s ease', background: '#0f172a', border: '1px solid #1e293b', borderRadius: '24px', padding: '2.5rem', width: '100%', maxWidth: '420px', position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <div style={{ padding: '14px', background: '#1e40af22', border: '1px solid #1e40af55', borderRadius: '16px' }}>
                <ShieldAlert size={36} color="#3b82f6" />
              </div>
            </div>
            <h1 style={{ textAlign: 'center', fontSize: '28px', fontWeight: 800, color: 'white', marginBottom: '4px', letterSpacing: '-0.02em' }}>FraudGuard AI</h1>
            <p style={{ textAlign: 'center', color: '#475569', fontSize: '12px', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '2rem' }}>Security Portal</p>
            <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <input className="auth-input" type="text" placeholder="Username" required value={username} onChange={e => setUsername(e.target.value)} />
              <input className="auth-input" type="password" placeholder="Password" required value={password} onChange={e => setPassword(e.target.value)} />
              <button className="auth-btn" type="submit">{authMode === 'login' ? 'Sign In' : 'Create Account'}</button>
            </form>
            <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', marginTop: '1.25rem', fontSize: '13px', fontFamily: 'inherit', transition: 'color 0.2s' }}
              onMouseEnter={e => e.target.style.color = 'white'} onMouseLeave={e => e.target.style.color = '#64748b'}>
              {authMode === 'login' ? 'New analyst? Register here' : 'Already registered? Sign in'}
            </button>
          </div>
        </div>
      </>
    );
  }

  // MAIN DASHBOARD
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Space Grotesk', sans-serif; background: #020617; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)} }
        @keyframes pulse { 0%,100%{opacity:.6}50%{opacity:1} }
        @keyframes slideIn { from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)} }
        @keyframes spinOnce { from{transform:rotate(0)}to{transform:rotate(360deg)} }
        ::-webkit-scrollbar { width: 5px; } ::-webkit-scrollbar-track { background: #0f172a; } ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 3px; }
        .field-input { width:100%; background:#020617; border:1px solid #1e293b; color:white; padding:14px 16px; border-radius:12px; font-size:14px; outline:none; transition:border-color 0.2s; font-family:'Space Grotesk',sans-serif; }
        .field-input:focus { border-color:#3b82f6; }
        .field-input::placeholder { color:#334155; }
        .field-label { font-size:11px; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.08em; margin-bottom:6px; display:block; }
        .nav-item { display:flex; align-items:center; gap:10px; padding:12px 14px; border-radius:10px; cursor:pointer; font-size:13px; font-weight:700; transition:all 0.2s; color:#475569; }
        .nav-item:hover { background:#0f172a; color:#94a3b8; }
        .nav-item.active { background:#172554; color:#60a5fa; }
        .tab-btn { padding:8px 16px; border-radius:8px; border:1px solid #1e293b; background:transparent; color:#475569; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit; transition:all 0.2s; }
        .tab-btn.active { background:#1e3a5f; border-color:#2563eb; color:#60a5fa; }
        .hist-row { display:grid; grid-template-columns:80px 1fr 1fr 90px 70px 90px; gap:8px; align-items:center; padding:12px 16px; border-bottom:1px solid #0f172a; font-size:12px; transition:background 0.15s; }
        .hist-row:hover { background:#0f172a; }
        .badge { padding:3px 10px; border-radius:100px; font-size:11px; font-weight:700; }
        .badge-fraud { background:#450a0a; color:#f87171; }
        .badge-safe { background:#052e16; color:#34d399; }
      `}</style>

      <Toast toasts={toasts} removeToast={removeToast} />

      <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Space Grotesk', sans-serif" }}>

        {/* SIDEBAR */}
        <aside style={{ width: '220px', background: '#0a0f1e', borderRight: '1px solid #1e293b', padding: '1.5rem 1rem', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '2.5rem', paddingLeft: '4px' }}>
            <ShieldAlert size={22} color="#3b82f6" />
            <span style={{ fontWeight: 800, fontSize: '16px', color: 'white', letterSpacing: '-0.02em' }}>FRAUDGUARD</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
            <div className={`nav-item ${activeTab === 'analysis' ? 'active' : ''}`} onClick={() => setActiveTab('analysis')}>
              <Zap size={16} /> Live Analysis
            </div>
            <div className={`nav-item ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
              <Clock size={16} /> Audit History
              {stats.total > 0 && <span style={{ marginLeft: 'auto', background: '#1e293b', color: '#94a3b8', fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '20px' }}>{stats.total}</span>}
            </div>
            <div className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
              <BarChart3 size={16} /> Overview
            </div>
            <div className="nav-item" style={{ cursor: 'not-allowed', opacity: 0.4 }}>
              <Database size={16} /> Graph Explorer
            </div>
            <div className="nav-item" style={{ cursor: 'not-allowed', opacity: 0.4 }}>
              <Activity size={16} /> Model Metrics
            </div>
          </nav>
          <div style={{ borderTop: '1px solid #1e293b', paddingTop: '1rem' }}>
            <p style={{ fontSize: '11px', color: '#334155', marginBottom: '4px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Session</p>
            <p style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 700, marginBottom: '12px' }}>{username}</p>
            <button onClick={handleLogout} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px', background: '#450a0a22', color: '#f87171', border: '1px solid #450a0a', borderRadius: '10px', cursor: 'pointer', fontWeight: 700, fontSize: '13px', fontFamily: 'inherit', transition: 'all 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.background = '#450a0a55'}
              onMouseLeave={e => e.currentTarget.style.background = '#450a0a22'}>
              <LogOut size={15} /> Logout
            </button>
          </div>
        </aside>

        {/* MAIN */}
        <main style={{ flex: 1, padding: '2.5rem 2rem', overflowY: 'auto', maxWidth: '1200px' }}>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div style={{ animation: 'fadeUp 0.4s ease' }}>
              <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'white', marginBottom: '6px', letterSpacing: '-0.02em' }}>Session Overview</h1>
              <p style={{ color: '#475569', marginBottom: '2rem', fontSize: '14px' }}>Summary of all transactions analyzed this session</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '2rem' }}>
                <StatCard icon={Activity} label="Total Scanned" value={stats.total} sub="This session" accent="#3b82f6" />
                <StatCard icon={ShieldAlert} label="Fraud Flagged" value={stats.fraud} sub={stats.total ? `${Math.round(stats.fraud/stats.total*100)}% of total` : '—'} accent="#ef4444" />
                <StatCard icon={ShieldCheck} label="Verified Safe" value={stats.safe} sub={stats.total ? `${Math.round(stats.safe/stats.total*100)}% of total` : '—'} accent="#10b981" />
                <StatCard icon={TrendingUp} label="Avg Risk Score" value={`${stats.avgRisk}%`} sub="Mean probability" accent="#f59e0b" />
              </div>
              {history.length > 0 ? (
                <div style={{ background: '#0a0f1e', border: '1px solid #1e293b', borderRadius: '16px', overflow: 'hidden' }}>
                  <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #1e293b', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <p style={{ fontWeight: 700, color: 'white', fontSize: '14px' }}>Recent Transactions</p>
                    <button onClick={exportCSV} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#1e293b', border: 'none', color: '#94a3b8', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600, fontFamily: 'inherit' }}>
                      <Download size={13} /> Export CSV
                    </button>
                  </div>
                  {history.slice(0, 5).map(h => (
                    <div key={h.id} style={{ display: 'flex', alignItems: 'center', padding: '12px 1.25rem', borderBottom: '1px solid #0f172a', gap: '12px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: h.is_fraud ? '#450a0a' : '#052e16', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {h.is_fraud ? <ShieldAlert size={14} color="#f87171" /> : <ShieldCheck size={14} color="#34d399" />}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: '13px', color: 'white', fontWeight: 600, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.customer_id}</p>
                        <p style={{ fontSize: '11px', color: '#475569', margin: 0 }}>{h.category} · {h.timestamp}</p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: '14px', color: 'white', fontWeight: 700, margin: 0 }}>₹{h.amount.toLocaleString()}</p>
                        <p style={{ fontSize: '11px', color: h.is_fraud ? '#f87171' : '#34d399', margin: 0 }}>{(h.fraud_probability * 100).toFixed(1)}% risk</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ background: '#0a0f1e', border: '1px solid #1e293b', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#334155' }}>
                  <BarChart3 size={40} style={{ marginBottom: '12px', opacity: 0.3 }} />
                  <p style={{ fontWeight: 600 }}>No data yet</p>
                  <p style={{ fontSize: '13px', marginTop: '4px' }}>Run some analyses to see overview stats</p>
                </div>
              )}
            </div>
          )}

          {/* HISTORY TAB */}
          {activeTab === 'history' && (
            <div style={{ animation: 'fadeUp 0.4s ease' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem' }}>
                <div>
                  <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'white', letterSpacing: '-0.02em', marginBottom: '4px' }}>Audit History</h1>
                  <p style={{ color: '#475569', fontSize: '14px' }}>{history.length} transactions logged this session</p>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button onClick={exportCSV} disabled={!history.length} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#1e293b', border: 'none', color: '#94a3b8', padding: '8px 14px', borderRadius: '10px', cursor: history.length ? 'pointer' : 'not-allowed', fontSize: '12px', fontWeight: 700, fontFamily: 'inherit', opacity: history.length ? 1 : 0.4 }}>
                    <Download size={13} /> Export
                  </button>
                  {['all', 'fraud', 'safe'].map(f => (
                    <button key={f} className={`tab-btn ${filterStatus === f ? 'active' : ''}`} onClick={() => setFilterStatus(f)}>
                      {f.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ background: '#0a0f1e', border: '1px solid #1e293b', borderRadius: '16px', overflow: 'hidden' }}>
                <div className="hist-row" style={{ background: '#0f172a', color: '#475569', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <span>Time</span><span>Customer</span><span>Merchant</span><span>Amount</span><span>Risk</span><span>Status</span>
                </div>
                {filteredHistory.length === 0 ? (
                  <div style={{ padding: '3rem', textAlign: 'center', color: '#334155' }}>
                    <Clock size={36} style={{ marginBottom: '10px', opacity: 0.2 }} />
                    <p style={{ fontWeight: 600 }}>{history.length === 0 ? 'No transactions yet' : 'No results for this filter'}</p>
                  </div>
                ) : filteredHistory.map(h => (
                  <div key={h.id} className="hist-row" style={{ color: '#94a3b8' }}>
                    <span style={{ color: '#475569' }}>{h.timestamp}</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'white', fontWeight: 600 }}>{h.customer_id}</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.merchant_id}</span>
                    <span style={{ fontWeight: 700, color: 'white' }}>₹{h.amount.toLocaleString()}</span>
                    <span style={{ color: h.fraud_probability > 0.6 ? '#f87171' : h.fraud_probability > 0.3 ? '#fbbf24' : '#34d399', fontWeight: 700 }}>{(h.fraud_probability * 100).toFixed(0)}%</span>
                    <span><span className={`badge ${h.is_fraud ? 'badge-fraud' : 'badge-safe'}`}>{h.is_fraud ? 'FRAUD' : 'SAFE'}</span></span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ANALYSIS TAB */}
          {activeTab === 'analysis' && (
            <div style={{ animation: 'fadeUp 0.4s ease' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
                <div>
                  <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'white', letterSpacing: '-0.02em', marginBottom: '4px' }}>Transaction Audit</h1>
                  <p style={{ color: '#475569', fontSize: '14px' }}>Real-time GDS + Stacked XGBoost Fraud Detection</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: '11px', color: '#334155', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>Neo4j Status</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                    <div style={{ width: '7px', height: '7px', background: '#10b981', borderRadius: '50%', animation: 'pulse 2s infinite' }} />
                    <span style={{ color: '#10b981', fontSize: '13px', fontWeight: 700 }}>Connected</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '2rem' }}>
                <StatCard icon={Activity} label="Scanned" value={stats.total} accent="#3b82f6" />
                <StatCard icon={ShieldAlert} label="Flagged" value={stats.fraud} accent="#ef4444" />
                <StatCard icon={ShieldCheck} label="Safe" value={stats.safe} accent="#10b981" />
                <StatCard icon={TrendingUp} label="Avg Risk" value={`${stats.avgRisk}%`} accent="#f59e0b" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: '1.5rem', alignItems: 'start' }}>

                {/* FORM */}
                <div style={{ background: '#0a0f1e', border: '1px solid #1e293b', borderRadius: '20px', padding: '1.75rem' }}>
                  <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'white', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Search size={15} color="#3b82f6" /> Input Parameters
                  </h2>
                  <form onSubmit={handlePredict} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label className="field-label">Time Step</label>
                        <input className="field-input" type="number" value={formData.step} onChange={e => setFormData({ ...formData, step: e.target.value })} />
                      </div>
                      <div>
                        <label className="field-label">Amount (INR)</label>
                        <input className="field-input" type="number" step="0.01" placeholder="0.00" required value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
                      </div>
                    </div>
                    <div>
                      <label className="field-label">Customer ID</label>
                      <input className="field-input" type="text" list="customer-list" placeholder="e.g. C1093826151" required value={formData.customer_id} onChange={e => setFormData({ ...formData, customer_id: e.target.value })} />
                    </div>
                    <div>
                      <label className="field-label">Merchant ID</label>
                      <input className="field-input" type="text" list="merchant-list" placeholder="e.g. M348934600" required value={formData.merchant_id} onChange={e => setFormData({ ...formData, merchant_id: e.target.value })} />
                    </div>
                    <div>
                      <label className="field-label">Category</label>
                      <select className="field-input" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                        {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                      <button type="submit" disabled={loading} style={{ flex: 1, background: loading ? '#1e293b' : '#2563eb', color: loading ? '#475569' : 'white', fontWeight: 800, padding: '15px', borderRadius: '12px', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontSize: '14px', letterSpacing: '0.06em', textTransform: 'uppercase', fontFamily: 'inherit', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        {loading ? <><RefreshCw size={16} style={{ animation: 'spinOnce 1s linear infinite' }} /> Processing...</> : <><Zap size={15} /> Run Risk Analysis</>}
                      </button>
                      <button type="button" onClick={() => { setFormData({ step: 1, customer_id: '', merchant_id: '', amount: '', category: 'es_transport' }); setResult(null); }} style={{ padding: '15px 18px', background: 'transparent', border: '1px solid #1e293b', color: '#475569', borderRadius: '12px', cursor: 'pointer', fontSize: '13px', fontFamily: 'inherit', transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#334155'; e.currentTarget.style.color = '#94a3b8'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e293b'; e.currentTarget.style.color = '#475569'; }}>
                        Clear
                      </button>
                    </div>
                  </form>
                </div>

                {/* RESULT PANEL */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {result ? (
                    <>
                      <div style={{ background: result.is_fraud ? '#0d0000' : '#001a0d', border: `1.5px solid ${result.is_fraud ? '#7f1d1d' : '#14532d'}`, borderRadius: '20px', padding: '1.5rem', textAlign: 'center', animation: 'fadeUp 0.4s ease' }}>
                        {result.is_fraud
                          ? <ShieldAlert size={52} color="#ef4444" style={{ marginBottom: '12px' }} />
                          : <ShieldCheck size={52} color="#10b981" style={{ marginBottom: '12px' }} />}
                        <RiskMeter probability={result.fraud_probability} />
                        <p style={{ fontWeight: 800, fontSize: '16px', color: result.is_fraud ? '#ef4444' : '#10b981', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: '8px' }}>
                          {result.is_fraud ? 'High Risk Detected' : 'Verified Safe'}
                        </p>
                      </div>
                      <div style={{ background: '#0a0f1e', border: '1px solid #1e293b', borderRadius: '16px', padding: '1.25rem' }}>
                        <p style={{ fontSize: '11px', color: '#334155', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>Graph Data Insights</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#020617', borderRadius: '10px', alignItems: 'center' }}>
                            <span style={{ fontSize: '13px', color: '#475569' }}>Customer PageRank</span>
                            <span style={{ fontFamily: 'monospace', color: '#60a5fa', fontWeight: 700, fontSize: '13px' }}>{result.graph_data?.customer_pr ?? '—'}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#020617', borderRadius: '10px', alignItems: 'center' }}>
                            <span style={{ fontSize: '13px', color: '#475569' }}>Louvain Community</span>
                            <span style={{ fontFamily: 'monospace', color: '#a78bfa', fontWeight: 700, fontSize: '13px' }}>#{result.graph_data?.community ?? '—'}</span>
                          </div>
                        </div>
                        <p style={{ fontSize: '11px', color: '#1e293b', marginTop: '12px', textAlign: 'center', lineHeight: 1.6 }}>
                          Graph features generated via Neo4j GDS PageRank & Community Detection
                        </p>
                      </div>
                    </>
                  ) : (
                    <div style={{ background: '#0a0f1e', border: '1.5px dashed #1e293b', borderRadius: '20px', padding: '3rem 2rem', textAlign: 'center', color: '#1e293b', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '360px' }}>
                      <Activity size={44} style={{ marginBottom: '12px', opacity: 0.2 }} />
                      <p style={{ fontWeight: 700, fontSize: '13px', color: '#334155', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Awaiting Input</p>
                      <p style={{ fontSize: '13px', color: '#1e293b', marginTop: '6px' }}>Enter transaction details to begin risk assessment</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        {/* Autocomplete Suggestion Lists */}
<datalist id="customer-list">
  {suggestions.customers.map((id, index) => (
    <option key={`c-${index}`} value={id} />
  ))}
</datalist>

<datalist id="merchant-list">
  {suggestions.merchants.map((id, index) => (
    <option key={`m-${index}`} value={id} />
  ))}
</datalist>
        </main>
      </div>
    </>
  );
}
