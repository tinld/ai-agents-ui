import { useState } from 'react';
import { Search, Loader2, Database, BrainCircuit, MessagesSquare, Network } from 'lucide-react';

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
      <header className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight">Trace Viewer</h1>
        <p className="mt-2 text-lg text-text-secondary">Observe the AI reasoning from natural language to MongoDB queries</p>
      </header>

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
              <div className="flex items-center justify-center w-10 h-10 bg-accent-primary/10 rounded-lg text-accent-primary">
                <Network size={20} />
              </div>
              <h2 className="text-xl font-semibold text-text-primary">2. Semantic Vector Match (Entities & Fields)</h2>
            </div>
            <div className="mb-4">
              {result.trace.top_entities.map((e, idx) => (
                <span key={idx} className="inline-flex items-center px-3 py-1 bg-success/10 text-success rounded-full text-sm font-medium mr-2 mb-2">
                  Entity: {e}
                </span>
              ))}
            </div>
            <div className="bg-bg-primary p-4 rounded-lg border border-border font-mono text-sm whitespace-pre-wrap break-all text-slate-200">
              {result.trace.field_docs && result.trace.field_docs.length > 0 ? (
                result.trace.field_docs.map((doc, i) => (
                  <div key={i} className="mb-2">
                    ⭐ <strong>Score: {doc._score}</strong> &rarr; {doc.field || doc.name} (Entity: {doc.entity})
                  </div>
                ))
              ) : (
                "No fields matched."
              )}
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
        </section>
      )}

      {result && result.error && (
        <div className={`${glassPanelClass} p-4 mt-4 border-red-500/50`}>
          <h3 className="text-red-500 font-semibold mb-2">Error</h3>
          <p className="text-red-400">{result.error}</p>
        </div>
      )}
    </div>
  );
}

export default App;
