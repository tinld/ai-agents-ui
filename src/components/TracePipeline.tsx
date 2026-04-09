import { Database, BrainCircuit, MessagesSquare, Network } from 'lucide-react';
import type { Trace } from '../types';

interface TracePipelineProps {
  trace: Trace;
  mongoFilterFallback?: any;
}

const glassPanelClass =
  "bg-glass-bg backdrop-blur-[12px] border border-glass-border shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] rounded-2xl";

export function TracePipeline({ trace, mongoFilterFallback }: TracePipelineProps) {
  return (
    <section className="grid gap-6 mt-8 animate-fade-in">
      {/* Step 1: Clean Words */}
      <div className={`${glassPanelClass} p-6 relative overflow-hidden`}>
        <div className="absolute top-0 left-0 w-1 h-full bg-accent-primary rounded-l-md"></div>
        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center justify-center w-10 h-10 bg-accent-primary/10 rounded-lg text-accent-primary">
            <MessagesSquare size={20} />
          </div>
          <h2 className="text-xl font-semibold text-text-primary">
            1. Token Extraction (Meaningful Words)
          </h2>
        </div>
        <div className="bg-bg-primary p-4 rounded-lg border border-border font-mono text-sm whitespace-pre-wrap break-all text-slate-200">
          {trace.semantic_query || 'No semantic terms extracted.'}
        </div>
      </div>

      {/* Step 2: Semantic Match */}
      <div className={`${glassPanelClass} p-6 relative overflow-hidden`}>
        <div className="absolute top-0 left-0 w-1 h-full bg-accent-primary rounded-l-md"></div>
        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center justify-center w-10 h-10 bg-accent-primary/10 rounded-lg text-accent-primary">
            <Network size={20} />
          </div>
          <h2 className="text-xl font-semibold text-text-primary">
            2. Semantic Vector Match (Entities & Fields)
          </h2>
        </div>
        <div className="mb-4">
          {trace.top_entities.map((e, idx) => (
            <span
              key={idx}
              className="inline-flex items-center px-3 py-1 bg-success/10 text-success rounded-full text-sm font-medium mr-2 mb-2"
            >
              Entity: {e}
            </span>
          ))}
        </div>
        <div className="bg-bg-primary p-4 rounded-lg border border-border font-mono text-sm whitespace-pre-wrap break-all text-slate-200">
          {trace.field_docs && trace.field_docs.length > 0 ? (
            trace.field_docs.map((doc, i) => (
              <div key={i} className="mb-2">
                ⭐ <strong>Score: {doc._score}</strong> &rarr; {doc.field || doc.name} (Entity:{' '}
                {doc.entity})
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
          <strong className="text-zinc-300">Prompt Context:</strong>
          <br />
          {trace.llm_context}
        </div>
        <div className="bg-bg-primary p-4 rounded-lg border border-border font-mono text-sm whitespace-pre-wrap break-all text-slate-200">
          <strong>LLM Raw Output:</strong>
          <br />
          {JSON.stringify(trace.llm_result, null, 2)}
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
          {JSON.stringify(trace.mongo_query || mongoFilterFallback, null, 2)}
        </div>
      </div>
    </section>
  );
}
