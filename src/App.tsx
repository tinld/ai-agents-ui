import { useState } from 'react';
import { Search, Loader2, Database, BrainCircuit, MessagesSquare, Network, TableProperties, Inbox, Compass, FileSearch } from 'lucide-react';
import VectorPlayground from './components/VectorPlayground';

interface Trace {
  original_query: string;
  semantic_query: string;
  top_entities: string[];
  field_docs: any[];
  llm_context: string;
  llm_result: any;
  mongo_query: any;
}

interface SearchResponse {
  mongo_filter: any;
  documents: any[];
  total: number;
  suggestion?: string;
  error?: string;
  trace?: Trace;
}

function App() {
  const [activeTab, setActiveTab] = useState<'search' | 'vector'>('search');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResponse | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const response = await fetch('/api/v1/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit: 10 })
      });
      const data = await response.json();
      setResult(data);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const glassPanelClass = "bg-glass-bg backdrop-blur-[12px] border border-glass-border shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] rounded-2xl";

  return (
    <div className="max-w-[1200px] mx-auto p-8 w-full animate-fade-in">
      <header className="text-center mb-10">
        <h1 className="text-4xl font-bold tracking-tight mb-4">TMS AI Pipeline</h1>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            onClick={() => setActiveTab('search')}
            className={`flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all duration-300 ${activeTab === 'search' ? 'bg-accent-primary text-white shadow-lg shadow-accent-primary/20 scale-105' : 'bg-bg-secondary text-text-secondary hover:bg-bg-secondary/80 focus:bg-bg-secondary/80'}`}
          >
            <FileSearch size={18} />
            AI Search Trace
          </button>

          <button
            onClick={() => setActiveTab('vector')}
            className={`flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all duration-300 ${activeTab === 'vector' ? 'bg-accent-primary text-white shadow-lg shadow-accent-primary/20 scale-105' : 'bg-bg-secondary text-text-secondary hover:bg-bg-secondary/80 focus:bg-bg-secondary/80'}`}
          >
            <Compass size={18} />
            Vector DB Space
          </button>
        </div>
      </header>

      {activeTab === 'vector' ? (
        <VectorPlayground />
      ) : (
        <>
          <section className="max-w-[800px] mx-auto mb-12">
            <form onSubmit={handleSearch} className="relative flex items-center">
          <input
            type="text"
            className="w-full py-5 pl-6 pr-16 text-lg bg-bg-secondary border border-border rounded-full text-text-primary outline-none transition-all duration-300 shadow-md focus:border-accent-primary focus:shadow-[0_0_0_4px_var(--color-accent-glow)] disabled:opacity-50"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="E.g., Tìm các đơn hàng tạo tuần này..."
            disabled={loading}
          />
          <button
            type="submit"
            className="absolute right-2 bg-accent-primary border-none w-14 h-14 rounded-full flex items-center justify-center text-white cursor-pointer transition-all duration-200 hover:not-disabled:bg-accent-hover hover:not-disabled:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading || !query.trim()}
          >
            {loading ? <Loader2 className="animate-spin" /> : <Search />}
          </button>
        </form>
      </section>

      {result && result.trace && (
        <section className="grid gap-6 mt-8 animate-fade-in">
          {/* Step 1: Clean Words */}
          <div className={`${glassPanelClass} p-6 relative overflow-hidden`}>
            <div className="absolute top-0 left-0 w-1 h-full bg-accent-primary rounded-l-md"></div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-accent-primary/10 rounded-lg text-accent-primary">
                <MessagesSquare size={20} />
              </div>
              <h2 className="text-xl font-semibold text-text-primary">1. Token Extraction (Meaningful Words)</h2>
            </div>
            <div className="bg-bg-primary p-4 rounded-lg border border-border font-mono text-sm whitespace-pre-wrap break-all text-slate-200">
              {result.trace.semantic_query || 'No semantic terms extracted.'}
            </div>
          </div>

          {/* Step 2: Semantic Match */}
          <div className={`${glassPanelClass} p-6 relative overflow-hidden`}>
            <div className="absolute top-0 left-0 w-1 h-full bg-accent-primary rounded-l-md"></div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center min-w-10 min-h-10 bg-accent-primary/10 rounded-lg text-accent-primary">
                <Network size={20} />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-text-primary">2. Semantic Vector Match (Entities & Fields)</h2>
                <p className="text-sm text-text-secondary mt-1 leading-relaxed max-w-3xl">
                  <strong>How it works:</strong> The tokenized text is encoded into a mathematical vector (768 dimensions) using a Language Model. Qdrant Vector DB then compares this vector against thousands of pre-indexed database column aliases using Cosine Similarity to find the closest matches.
                </p>
              </div>
            </div>
            
            <div className="mb-4 flex items-center">
              <span className="text-sm text-slate-300 mr-3 font-medium">Predicted Data Collections:</span>
              {result.trace.top_entities?.map((e, idx) => (
                <span key={idx} className="inline-flex items-center px-3 py-1 bg-success/10 text-success border border-success/20 rounded-full text-sm font-medium mr-2">
                  {e}
                </span>
              ))}
            </div>

            <div className="bg-bg-primary p-4 rounded-lg border border-border">
              <h3 className="text-sm font-semibold text-zinc-400 mb-3 uppercase tracking-wider flex items-center gap-2">
                Top Schema Matches <span className="px-2 py-0.5 bg-bg-secondary rounded text-xs lowercase border border-border/50">score &gt; threshold</span>
              </h3>
              <div className="space-y-3">
                {result.trace.field_docs && result.trace.field_docs.length > 0 ? (
                  result.trace.field_docs.map((doc, i) => (
                    <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-bg-secondary/40 rounded-md border border-border/50 hover:bg-bg-secondary transition-colors">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-200 flex items-center gap-2">
                          Matched phrase: <span className="text-accent-primary font-mono bg-accent-primary/10 px-2 py-0.5 rounded italic">"{doc.text || doc.name || doc.field}"</span>
                        </span>
                        <span className="text-xs text-text-secondary mt-1.5 flex items-center gap-1.5">
                          Maps to database column &rarr; 
                          <span className="font-mono text-success bg-success/10 px-1.5 py-0.5 rounded border border-success/20">
                            {doc.entity}.{doc.field || doc.name}
                          </span>
                        </span>
                      </div>
                      <div className="mt-3 sm:mt-0 flex items-center bg-bg-primary px-3 py-2 rounded border border-border/50">
                        <div className="flex flex-col items-end mr-3">
                          <span className="text-[10px] text-text-secondary uppercase mb-1 drop-shadow-sm">Similarity</span>
                          <div className="h-1.5 w-24 bg-bg-secondary rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-accent-primary" 
                              style={{ width: `${Math.max(0, doc._score * 100)}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-sm font-mono text-accent-primary font-bold">
                          {(doc._score * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-text-secondary italic text-center py-4 bg-bg-secondary/20 rounded border border-border/30">
                    No schema fields matched the semantic query above the threshold.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: LLM Interaction */}
          <div className={`${glassPanelClass} p-6 relative overflow-hidden`}>
            <div className="absolute top-0 left-0 w-1 h-full bg-accent-primary rounded-l-md"></div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-accent-primary/10 rounded-lg text-accent-primary">
                <BrainCircuit size={20} />
              </div>
              <h2 className="text-xl font-semibold text-text-primary">3. LLM Reasoning Context</h2>
            </div>
            <div className="bg-bg-primary p-4 rounded-lg border border-border font-mono text-sm whitespace-pre-wrap break-all text-slate-200 mb-4 text-zinc-400">
              <strong className="text-zinc-300">Prompt Context:</strong><br />
              {result.trace.llm_context}
            </div>
            <div className="bg-bg-primary p-4 rounded-lg border border-border font-mono text-sm whitespace-pre-wrap break-all text-slate-200">
              <strong>LLM Raw Output:</strong><br />
              {JSON.stringify(result.trace.llm_result, null, 2)}
            </div>
          </div>

          {/* Step 4: Final Mongo Query */}
          <div className={`${glassPanelClass} p-6 relative overflow-hidden`}>
            <div className="absolute top-0 left-0 w-1 h-full bg-success rounded-l-md"></div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-success/10 rounded-lg text-success">
                <Database size={20} />
              </div>
              <h2 className="text-xl font-semibold text-text-primary">4. MongoDB Executable Query</h2>
            </div>
            <div className="bg-bg-primary p-4 rounded-lg border border-border font-mono text-sm whitespace-pre-wrap break-all text-slate-200 border-l-[4px] border-l-success">
              {JSON.stringify(result.trace.mongo_query || result.mongo_filter, null, 2)}
            </div>
          </div>

          {/* Step 5: Real Data Results */}
          {result && result.documents && result.documents.length > 0 ? (
            <div className={`${glassPanelClass} p-6 relative overflow-hidden`}>
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 rounded-l-md"></div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-10 h-10 bg-blue-500/10 rounded-lg text-blue-500">
                    <TableProperties size={20} />
                  </div>
                  <h2 className="text-xl font-semibold text-text-primary">5. Application Data Results</h2>
                </div>
                <div className="px-3 py-1 bg-blue-500/10 text-blue-500 rounded-full text-sm font-semibold border border-blue-500/20">
                  Total Records: {result.total}
                </div>
              </div>
              <p className="text-text-secondary mb-4 text-sm">Real-time data fetched from backend dataset.</p>

              <div className="overflow-x-auto rounded-lg border border-border bg-bg-primary max-h-[500px]">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-bg-secondary z-10 shadow-sm shadow-black/20">
                    <tr className="border-b border-border">
                      {Object.keys(result.documents[0]).map((key) => (
                        <th key={key} className="p-3 text-sm font-semibold text-text-primary whitespace-nowrap">{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {result.documents.map((doc, idx) => (
                      <tr key={idx} className="hover:bg-bg-secondary/50 transition-colors">
                        {Object.keys(result.documents[0]).map((key) => {
                          const val = doc[key];
                          const displayVal = typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val ?? '');
                          return (
                            <td key={key} className="p-3 text-sm text-slate-300 max-w-[300px] truncate" title={displayVal}>
                              {displayVal}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : result && result.trace && (
            <div className={`${glassPanelClass} p-8 flex flex-col items-center justify-center text-center border-dashed border-2 border-border/50`}>
              <div className="w-16 h-16 bg-bg-secondary rounded-full flex items-center justify-center text-text-secondary mb-4">
                <Inbox size={32} />
              </div>
              <h3 className="text-xl font-medium text-text-primary">No Data Returned</h3>
              <p className="text-text-secondary mt-2 max-w-sm">The semantic search successfully built a MongoDB query, but execution returned 0 documents.</p>
            </div>
          )}
        </section>
      )}

          {result && result.error && (
            <div className={`${glassPanelClass} p-4 mt-4 border-red-500/50`}>
              <h3 className="text-red-500 font-semibold mb-2">Error</h3>
              <p className="text-red-400">{result.error}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
