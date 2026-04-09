import React from 'react';
import { Search, Loader2 } from 'lucide-react';

interface SearchInputProps {
  query: string;
  loading: boolean;
  onQueryChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function SearchInput({ query, loading, onQueryChange, onSubmit }: SearchInputProps) {
  return (
    <section className="max-w-[800px] mx-auto mb-12">
      <form onSubmit={onSubmit} className="relative flex items-center">
        <input
          type="text"
          className="w-full py-5 pl-6 pr-16 text-lg bg-bg-secondary border border-border rounded-full text-text-primary outline-none transition-all duration-300 shadow-md focus:border-accent-primary focus:shadow-[0_0_0_4px_var(--color-accent-glow)] disabled:opacity-50"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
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
  );
}
