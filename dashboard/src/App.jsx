import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Activity, Server, FileText, Bot, Wrench, ShieldCheck, XCircle } from 'lucide-react';

const API_BASE = 'http://localhost:8000/api';

function App() {
  const [incidents, setIncidents] = useState([]);
  const [health, setHealth] = useState({});
  const [selectedIncident, setSelectedIncident] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [incidentsRes, healthRes] = await Promise.all([
          fetch(`${API_BASE}/incidents`),
          fetch(`${API_BASE}/health`)
        ]);
        
        if (incidentsRes.ok) {
          const data = await incidentsRes.json();
          setIncidents(data);
          if (selectedIncident) {
            const updated = data.find(i => i.id === selectedIncident.id);
            if (updated) setSelectedIncident(updated);
          }
        }
        
        if (healthRes.ok) {
          setHealth(await healthRes.json());
        }
      } catch (e) {
        console.error("Failed to fetch data", e);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, [selectedIncident]);

  const StatusIcon = ({ status }) => {
    switch(status) {
      case 'resolved': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'escalated_to_human': return <AlertCircle className="w-5 h-5 text-rose-500" />;
      default: return <Clock className="w-5 h-5 text-amber-500 animate-pulse" />;
    }
  };

  const HealthIcon = ({ state }) => {
    switch(state) {
      case 'healthy': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'degraded': return <AlertCircle className="w-4 h-4 text-amber-500" />;
      case 'down': return <XCircle className="w-4 h-4 text-rose-500" />;
      default: return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 font-sans selection:bg-indigo-500/30">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-indigo-400" />
            <h1 className="text-xl font-semibold text-slate-100 tracking-tight">SentinelOps <span className="text-slate-500 font-normal">| Live Dashboard</span></h1>
          </div>
          
          <div className="flex items-center gap-6 bg-slate-900 px-4 py-2 rounded-full border border-slate-800 shadow-inner">
            {['order-service', 'payment-service', 'inventory-service'].map(svc => (
              <div key={svc} className="flex items-center gap-2 text-sm font-medium">
                <HealthIcon state={health[svc]} />
                <span className="text-slate-400">{svc.replace('-service', '')}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-12 gap-6 h-[calc(100vh-4rem)]">
        {/* Left Col: Feed */}
        <div className="col-span-4 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h2 className="text-lg font-medium text-slate-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" /> Incident Feed
            </h2>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-xs text-slate-500 font-mono uppercase tracking-wider">Live</span>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar pb-10">
            {incidents.length === 0 && (
              <div className="text-center py-10 text-slate-500 text-sm">
                No incidents detected. All systems nominal.
              </div>
            )}
            {incidents.map(inc => (
              <div 
                key={inc.id}
                onClick={() => setSelectedIncident(inc)}
                className={`p-4 rounded-xl border transition-all cursor-pointer shadow-sm
                  ${selectedIncident?.id === inc.id ? 'bg-slate-800/80 border-indigo-500/50' : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'}
                  ${inc.status === 'escalated_to_human' ? 'border-l-rose-500 border-l-4' : ''}
                  ${inc.status === 'resolved' ? 'border-l-emerald-500 border-l-4' : ''}
                  ${inc.status === 'in_progress' ? 'border-l-amber-500 border-l-4' : ''}
                `}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <StatusIcon status={inc.status} />
                    <span className="font-semibold text-slate-200 capitalize tracking-tight">{inc.service}</span>
                  </div>
                  <span className="text-xs font-mono text-slate-500">
                    {new Date(inc.created_at).toLocaleTimeString([], {hour12:false})}
                  </span>
                </div>
                <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">{inc.event_msg}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Col: Details */}
        <div className="col-span-8 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col shadow-xl">
          {selectedIncident ? (
            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
              
              <div className="flex justify-between items-end border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-3 mb-2">
                    {selectedIncident.service} Incident
                  </h2>
                  <div className="flex items-center gap-3 text-sm">
                    <span className={`px-2.5 py-1 rounded-md font-medium capitalize tracking-wide
                      ${selectedIncident.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-400' : 
                        selectedIncident.status === 'escalated_to_human' ? 'bg-rose-500/10 text-rose-400' : 
                        'bg-amber-500/10 text-amber-400'}
                    `}>
                      {selectedIncident.status.replace('_', ' ')}
                    </span>
                    <span className="text-slate-500 font-mono">ID: {selectedIncident.id}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-500 mb-1">Time to Resolution</div>
                  <div className="font-mono text-slate-300 bg-slate-950 px-3 py-1 rounded-md border border-slate-800">
                    {selectedIncident.resolved_at 
                      ? `${((new Date(selectedIncident.resolved_at) - new Date(selectedIncident.created_at)) / 1000).toFixed(1)}s`
                      : 'Pending...'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> Trigger Event
                  </h3>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 font-mono text-sm text-amber-200/80 break-words leading-relaxed">
                    {selectedIncident.event_msg}
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Retrieved Runbook Context
                  </h3>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 font-mono text-sm text-slate-400 whitespace-pre-wrap h-32 overflow-y-auto leading-relaxed">
                    {selectedIncident.runbook_chunk || 'No runbook retrieved.'}
                  </div>
                </div>
              </div>

              {selectedIncident.root_cause && (
                <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-xl p-5">
                  <h3 className="text-sm font-medium text-indigo-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                    <Bot className="w-4 h-4" /> LLM Analysis
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs text-indigo-400/70 mb-1">Root Cause</div>
                      <div className="text-slate-200">{selectedIncident.root_cause}</div>
                    </div>
                    <div>
                      <div className="text-xs text-indigo-400/70 mb-1">Confidence Score</div>
                      <div className="flex items-center gap-3">
                        <div className="h-2 flex-1 bg-slate-900 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${selectedIncident.confidence >= 0.8 ? 'bg-emerald-500' : selectedIncident.confidence >= 0.5 ? 'bg-amber-500' : 'bg-rose-500'}`}
                            style={{ width: `${(selectedIncident.confidence || 0) * 100}%` }}
                          />
                        </div>
                        <span className="font-mono text-sm">{Math.round((selectedIncident.confidence || 0) * 100)}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedIncident.action_taken && (
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Wrench className="w-4 h-4" /> Action Taken
                  </h3>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 font-mono text-sm">
                    <span className="text-emerald-400 font-semibold">{selectedIncident.action_taken}</span>
                  </div>
                </div>
              )}

              {selectedIncident.post_mortem && (
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Server className="w-4 h-4" /> Auto-Generated Post Mortem
                  </h3>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 font-mono text-sm text-slate-300 whitespace-pre-wrap leading-relaxed shadow-inner">
                    {selectedIncident.post_mortem}
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 h-full p-10 text-center">
              <ShieldCheck className="w-16 h-16 text-slate-800 mb-4" />
              <p className="text-lg font-medium text-slate-400">Select an incident to view details</p>
              <p className="text-sm mt-2 max-w-sm">The reasoning trace, retrieved runbook chunks, and auto-generated post-mortem will appear here.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
