import { useState, useEffect } from 'react';
import { Search, Server, Network, Database, Layers, CheckCircle2, ChevronRight, Activity, ArrowLeft } from 'lucide-react';

interface VectorStats {
  model: string;
  dimension: number;
  collections: { name: string; points: number }[];
  total_points: number;
}

interface VectorMatch {
  score: number;
  type: string;
  entity: string;
  target: string;
  phrase: string;
}

const VectorVisualization = ({ baseStr, targetStr, score }: { baseStr: string; targetStr?: string; score?: number }) => {
  // Generate base vector from query string
  const baseSeed = baseStr.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) || 123;
  
  const blocks = [];
  for (let i = 0; i < 48; i++) {
    const baseVal = Math.sin(baseSeed * (i + 1));
    let finalVal = baseVal;
    
    // If this is a target vector, introduce noise based strictly on the score (1.0 = no noise, 0.0 = total noise)
    if (targetStr && score !== undefined) {
      const targetSeed = targetStr.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) || 321;
      const noise = Math.cos(targetSeed * (i + 1));
      
      // Enhance the visual difference. Cosine similarity usually floats between 0.3 and 0.9.
      // So we map the display score slightly to make noise more obvious for lower scores
      const visualScore = Math.pow(Math.max(0, Math.min(1, score)), 2); 
      
      // Interpolate between the exact match and random noise based on the score
      finalVal = (baseVal * visualScore) + (noise * (1 - visualScore));
    }
    
    let colorClass = "bg-zinc-800"; // roughly 0
    if (finalVal > 0.5) colorClass = "bg-emerald-400";
    else if (finalVal > 0.1) colorClass = "bg-emerald-800/60";
    else if (finalVal < -0.5) colorClass = "bg-indigo-400";
    else if (finalVal < -0.1) colorClass = "bg-indigo-800/60";

    blocks.push(
      <div key={i} className={`flex-1 h-3 sm:h-5 rounded-[1px] ${colorClass} opacity-80 hover:opacity-100 transition-opacity`} />
    );
  }

  return (
    <div className="flex gap-[2px] w-full mt-2">
      {blocks}
    </div>
  );
};

const VectorPlayground = () => {
  const [stats, setStats] = useState<VectorStats | null>(null);
  const [semanticLayer, setSemanticLayer] = useState<any>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<VectorMatch[]>([]);
  const [searched, setSearched] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'graph'>('graph');

  useEffect(() => {
    fetch('/api/v1/vector/stats')
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(err => console.error("Failed to fetch vector stats", err));

    fetch('/api/v1/semantic-layer')
      .then(res => res.json())
      .then(data => setSemanticLayer(data))
      .catch(err => console.error("Failed to fetch semantic layer", err));
  }, []);

  const performSearch = async (searchStr: string) => {
    if (!searchStr.trim()) return;
    
    setQuery(searchStr);
    setLoading(true);
    setSearched(true);
    try {
      const response = await fetch(`/api/v1/vector/explore?query=${encodeURIComponent(searchStr)}`);
      const data = await response.json();
      setMatches(data.matches || []);
    } catch (err) {
      console.error("Explore failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleExplore = async (e: React.FormEvent) => {
    e.preventDefault();
    await performSearch(query);
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.7) return 'bg-emerald-500';
    if (score >= 0.4) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const getScoreTextClass = (score: number) => {
    if (score >= 0.7) return 'text-emerald-400';
    if (score >= 0.4) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getScoreHex = (score: number) => {
    if (score >= 0.7) return '#10b981'; // emerald-500
    if (score >= 0.4) return '#f59e0b'; // amber-500
    return '#f43f5e'; // rose-500
  };

  const VectorGraphTopology = ({ query, matches }: { query: string; matches: VectorMatch[] }) => {
    const width = 800;
    const height = 500;
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = 220; // max distance from center

    return (
      <div className="w-full overflow-hidden bg-[#0a0a0c] border border-border/40 rounded-xl flex items-center justify-center p-4 relative">
        <div className="absolute top-4 left-4 text-xs font-mono text-zinc-500 bg-black/40 px-2 py-1 rounded">
          ● Center: Your Input<br/>
          ● Distance: Inversely proportional to similarity
        </div>
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="max-w-full">
          {/* Concentric rings */}
          {[0.25, 0.5, 0.75, 1].map((r, i) => (
            <circle key={i} cx={centerX} cy={centerY} r={maxRadius * r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={1} strokeDasharray="4 4" />
          ))}
          
          {/* Match Nodes & Edges */}
          {matches.map((match, idx) => {
            // High score -> small radius, Low score -> high radius
            // Using a power scale to spread visually since scores often cluster tightly
            const normalizedSpread = Math.max(0.1, Math.min(1.0, 1.2 - Math.pow(match.score, 1.2)));
            const radius = normalizedSpread * maxRadius;
            
            // Distribute evenly around the circle
            const angle = (idx * (2 * Math.PI) / matches.length);
            
            const x = centerX + radius * Math.cos(angle);
            const y = centerY + radius * Math.sin(angle);
            const lineColor = getScoreHex(match.score);
            
            return (
              <g key={idx} className="transition-all duration-1000 ease-out group cursor-default">
                {/* Edge line */}
                <line x1={centerX} y1={centerY} x2={x} y2={y} stroke={lineColor} strokeWidth={1.5} strokeOpacity={0.3} className="group-hover:stroke-opacity-100 group-hover:stroke-width-2 transition-all" />
                
                {/* Match Node */}
                <circle cx={x} cy={y} r={6} fill={lineColor} className="group-hover:r-8 transition-all" />
                
                {/* Float box label */}
                <rect x={x + 10} y={y - 20} width={140} height={40} fill="#111115" rx={4} stroke="rgba(255,255,255,0.1)" className="opacity-0 group-hover:opacity-100 transition-opacity" />
                <text x={x + 15} y={y - 4} fill="#e2e8f0" fontSize="11" fontFamily="sans-serif" className="font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  {match.phrase}
                </text>
                <text x={x + 15} y={y + 12} fill={lineColor} fontSize="10" fontFamily="monospace" className="opacity-0 group-hover:opacity-100 transition-opacity font-bold">
                  {(match.score*100).toFixed(1)}% • {match.target}
                </text>

                {/* Permanent text label wrapper for standard state */}
                <text x={x + (x > centerX ? 10 : -10)} y={y - 10} fill="#94a3b8" fontSize="12" textAnchor={x > centerX ? "start" : "end"} className="group-hover:opacity-0 transition-opacity">
                  {match.phrase}
                </text>
              </g>
            );
          })}

          {/* Central Query Node */}
          <circle cx={centerX} cy={centerY} r={14} fill="#3b82f6" className="shadow-[0_0_20px_rgba(59,130,246,0.6)]" />
          <circle cx={centerX} cy={centerY} r={22} fill="none" stroke="#3b82f6" strokeWidth={2} opacity={0.5} className="animate-pulse" />
          <text x={centerX} y={centerY + 36} fill="#60a5fa" fontSize="13" fontWeight="bold" textAnchor="middle" className="drop-shadow-md bg-black/50">
            "{query}"
          </text>
        </svg>
      </div>
    );
  };

  const UniverseTopology = ({ entities, onNodeClick }: { entities: any[], onNodeClick: (q: string) => void }) => {
    const width = 1000;
    const height = 600;
    const centerX = width / 2;
    const centerY = height / 2;
    const galaxyRadius = 220;

    return (
      <div className="w-full overflow-hidden bg-[#0a0a0c] border border-border/40 rounded-xl flex items-center justify-center p-4 relative opacity-90 hover:opacity-100 transition-opacity duration-700 mt-8 min-h-[500px]">
        <div className="absolute top-4 left-4 text-xs font-mono text-zinc-500 bg-black/40 px-2 py-1 rounded z-10 pointer-events-none">
          ● Global Map: Knowledge Graph<br/>
          ● Nodes: Schema Entities & Columns<br/>
          ● Action: Click any node to explore connections
        </div>
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="max-w-full">
          {/* Draw subtle connections between all entities */}
          {entities.map((e, idx) => {
             const nextIdx = (idx + 1) % entities.length;
             const angle1 = (idx * 2 * Math.PI) / entities.length;
             const angle2 = (nextIdx * 2 * Math.PI) / entities.length;
             return <line key={`l-${idx}`} x1={centerX + galaxyRadius*Math.cos(angle1)} y1={centerY + galaxyRadius*Math.sin(angle1)} x2={centerX + galaxyRadius*Math.cos(angle2)} y2={centerY + galaxyRadius*Math.sin(angle2)} stroke="rgba(255,255,255,0.05)" strokeWidth={1} strokeDasharray="5 5" />;
          })}

          {/* Draw Entities and their local fields */}
          {entities.map((entity, idx) => {
            const angle = (idx * 2 * Math.PI) / entities.length;
            const ex = centerX + galaxyRadius * Math.cos(angle);
            const ey = centerY + galaxyRadius * Math.sin(angle);
            
            return (
              <g key={idx} className="group cursor-default animate-fade-in" style={{ animationDelay: `${idx * 150}ms` }}>
                {/* Semantic Text Nodes orbiting entity */}
                {entity.fields?.flatMap((f: any) => f.aliases || []).slice(0, 36).map((phrase: string, pIdx: number, arr: any[]) => {
                   // offset radius locally around entity
                   const orbitRadius = 45 + (pIdx % 4 * 16); 
                   const fAngle = (pIdx * 2 * Math.PI) / (arr.length || 1);
                   const fx = ex + orbitRadius * Math.cos(fAngle);
                   const fy = ey + orbitRadius * Math.sin(fAngle);
                   
                   return (
                     <g key={pIdx} className="cursor-pointer group/alias hover:z-20" onClick={() => onNodeClick(phrase)}>
                       <line x1={ex} y1={ey} x2={fx} y2={fy} stroke="#64748b" strokeWidth={1} opacity={0.10} className="group-hover/alias:stroke-[#60a5fa] group-hover/alias:opacity-80 transition-all" />
                       
                       <circle cx={fx} cy={fy} r={3} fill="#94a3b8" opacity={0.5} className="group-hover/alias:opacity-100 group-hover/alias:r-[5px] group-hover/alias:fill-[#60a5fa] transition-all drop-shadow-md" />
                       
                       <text x={fx + 7} y={fy + 3} fill="#cbd5e1" fontSize="10" className="opacity-0 group-hover/alias:opacity-100 transition-opacity duration-300 pointer-events-none group-hover/alias:fill-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] font-medium">
                         "{phrase}"
                       </text>
                     </g>
                   )
                })}

                {/* Semantic Entity Node Core */}
                <g className="cursor-pointer group/entity" onClick={() => onNodeClick((entity.aliases && entity.aliases.length > 0) ? entity.aliases[0] : entity.name)}>
                  <circle cx={ex} cy={ey} r={14} fill="#6366f1" className="shadow-[0_0_15px_rgba(99,102,241,0.5)] group-hover/entity:r-[18px] group-hover/entity:fill-[#818cf8] transition-all" />
                  <text x={ex} y={ey + 28} fill="#c7d2fe" fontSize="13" fontWeight="bold" textAnchor="middle" className="drop-shadow-md pointer-events-none group-hover/entity:fill-white">
                    {(entity.aliases && entity.aliases.length > 0) ? entity.aliases[0] : entity.name}
                  </text>
                </g>
              </g>
            );
          })}
          
          {/* Core center decoration */}
          <circle cx={centerX} cy={centerY} r={8} fill="#ffffff" opacity={0.1} />
          <circle cx={centerX} cy={centerY} r={40} fill="none" stroke="#ffffff" strokeWidth={1} strokeDasharray="2 4" opacity={0.1} className="animate-spin-slow" />
        </svg>
      </div>
    );
  };

  const glassPanelClass = "bg-glass-bg backdrop-blur-[12px] border border-glass-border shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] rounded-2xl p-6 relative overflow-hidden";

  return (
    <div className="max-w-[1000px] mx-auto w-full animate-fade-in space-y-8 pb-12">
      
      {/* HUD Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className={`${glassPanelClass} flex flex-col justify-center`}>
          <div className="flex items-center gap-3 text-text-secondary mb-2">
            <Server size={18} />
            <span className="text-sm font-medium uppercase tracking-wider">Engine</span>
          </div>
          <div className="text-xl font-bold font-mono text-blue-400">Qdrant</div>
        </div>
        <div className={`${glassPanelClass} flex flex-col justify-center`}>
          <div className="flex items-center gap-3 text-text-secondary mb-2">
            <Network size={18} />
            <span className="text-sm font-medium uppercase tracking-wider">Dimensions</span>
          </div>
          <div className="text-xl font-bold font-mono text-purple-400">{stats?.dimension || '...'}</div>
        </div>
        <div className={`${glassPanelClass} flex flex-col justify-center`}>
          <div className="flex items-center gap-3 text-text-secondary mb-2">
            <Layers size={18} />
            <span className="text-sm font-medium uppercase tracking-wider">Collections</span>
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400">{stats?.collections?.length || 0}</div>
        </div>
        <div className={`${glassPanelClass} flex flex-col justify-center`}>
          <div className="flex items-center gap-3 text-text-secondary mb-2">
            <Database size={18} />
            <span className="text-sm font-medium uppercase tracking-wider">Total Vectors</span>
          </div>
          <div className="text-xl font-bold font-mono text-rose-400">{stats?.total_points || '...'}</div>
        </div>
      </div>

      <div className={glassPanelClass}>
        <div className="absolute top-0 left-0 w-1 h-full bg-accent-primary"></div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Semantic Math Explorer</h2>
          <span className="px-3 py-1 bg-accent-primary/20 text-accent-primary rounded-full text-xs font-mono border border-accent-primary/30">
            {stats?.model || 'Loading Model...'}
          </span>
        </div>
        <p className="text-text-secondary mb-6 leading-relaxed">
          Vector DB không tìm kiếm theo "text" (ký tự). Nó biến cả câu thành 1 mảng 768 con số, và dùng phép đo toán học (Cosine Similarity / Dot Product) để tìm độ gần gũi về mặt <strong>ngữ nghĩa</strong>. Hãy thử nhập một từ đồng nghĩa hoặc một cụm từ lạ!
        </p>

        <form onSubmit={handleExplore} className="relative mb-2">
          <input
            type="text"
            className="w-full py-4 pl-6 pr-16 bg-bg-secondary border-2 border-border/50 rounded-xl text-text-primary outline-none transition-all duration-300 focus:border-accent-primary focus:bg-bg-primary"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: chiếc xe chở hàng..."
          />
          <button
            type="submit"
            className="absolute right-2 top-2 bg-accent-primary text-white w-10 h-10 rounded-lg flex items-center justify-center transition-transform hover:scale-105 disabled:opacity-50"
            disabled={loading || !query.trim()}
          >
            {loading ? <Activity className="animate-pulse" size={18} /> : <Search size={18} />}
          </button>
        </form>

        {!searched && semanticLayer && semanticLayer.entities && (
          <UniverseTopology 
            entities={semanticLayer.entities} 
            onNodeClick={(text) => performSearch(text)}
          />
        )}

        {searched && (
          <div className="mt-8 space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearched(false);
                    setQuery('');
                    setMatches([]);
                  }}
                  className="w-8 h-8 flex items-center justify-center bg-bg-secondary border border-border/50 text-text-secondary rounded-lg hover:text-white hover:bg-white/10 hover:border-white/20 transition-all shadow-sm"
                  title="Return to Global Map"
                >
                  <ArrowLeft size={16} />
                </button>
                <h3 className="text-lg font-medium text-text-primary flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-accent-primary" />
                  Nearest Neighbors (Top K)
                </h3>
              </div>
              
              <div className="flex p-1 bg-[#111115] border border-border/50 rounded-lg">
                <button
                  onClick={() => setViewMode('graph')}
                  className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${viewMode === 'graph' ? 'bg-accent-primary text-white' : 'text-zinc-500 hover:text-slate-300'}`}
                >
                  Graph Topology
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${viewMode === 'list' ? 'bg-accent-primary text-white' : 'text-zinc-500 hover:text-slate-300'}`}
                >
                  List View
                </button>
              </div>
            </div>
            
            {viewMode === 'graph' ? (
               <VectorGraphTopology query={query} matches={matches} />
            ) : (
            <div className="bg-[#111115] border border-border/40 rounded-xl overflow-hidden divide-y divide-border/30">
              {matches.map((match, idx) => (
                <div key={idx} className="p-4 hover:bg-white/[0.02] transition-colors relative group">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-zinc-500 w-4">{idx + 1}</span>
                      <span className="text-base font-medium text-slate-200">"{match.phrase}"</span>
                      <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-xs text-slate-400">
                        {match.entity} <ChevronRight size={12} className="opacity-50" /> {match.target}
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className={`font-mono font-bold text-sm ${getScoreTextClass(match.score)}`}>
                        {(match.score * 100).toFixed(1)}% Match
                      </div>
                      <span className="text-[10px] text-zinc-500 font-mono mt-0.5">Cosine Similarity</span>
                    </div>
                  </div>
                  
                  {/* Visual Progress Bar */}
                  <div className="w-full h-1 bg-black/40 rounded-full overflow-hidden mb-4">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${getScoreColor(match.score)}`}
                      style={{ width: `${Math.max(0, match.score * 100)}%` }}
                    />
                  </div>

                  {/* Vector Embeddings Visualization */}
                  <div className="bg-black/20 rounded-lg p-3 border border-white/5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] uppercase text-zinc-500 tracking-wider font-mono">1. Query Vector (768d condensed)</span>
                    </div>
                    <VectorVisualization baseStr={query} />
                    
                    <div className="flex items-center justify-between mb-1.5 mt-3">
                      <span className="text-[10px] uppercase text-zinc-500 tracking-wider font-mono">2. Match Vector ({match.phrase})</span>
                      <span className="text-[10px] text-zinc-500">Distance: {(1 - match.score).toFixed(3)}</span>
                    </div>
                    <VectorVisualization baseStr={query} targetStr={match.phrase} score={match.score} />
                  </div>
                </div>
              ))}
              
              {matches.length === 0 && !loading && (
                <div className="p-8 text-center text-zinc-500">
                  Không tìm thấy láng giềng nào có độ tương đồng lớn hơn 0.
                </div>
              )}
            </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default VectorPlayground;
