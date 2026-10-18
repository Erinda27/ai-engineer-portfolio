import type { UIMessage } from "ai";
import type { SourcesData } from "./prompt";

export type RagUIMessage = UIMessage<never, { sources: SourcesData }>;

export interface LoadedDocument {
  id: string;
  name: string;
  chars: number;
  chunks: number;
  pages?: number;
  truncated: boolean;
}
