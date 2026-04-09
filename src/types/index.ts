export interface FieldDoc {
  _score: number;
  field?: string;
  name?: string;
  entity: string;
}

export interface Trace {
  original_query: string;
  semantic_query: string;
  top_entities: string[];
  field_docs: FieldDoc[];
  llm_context: string;
  llm_result: any;
  mongo_query: any;
}

export interface SearchResponse {
  mongo_filter: any;
  documents: any[];
  total: number;
  suggestion?: string;
  error?: string;
  trace?: Trace;
}
