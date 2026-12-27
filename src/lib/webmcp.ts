export interface JsonSchemaProperty {
  type: "string" | "number" | "integer" | "boolean" | "array" | "object";
  description?: string;
  enum?: readonly string[];
  items?: JsonSchemaProperty;
  minLength?: number;
  maxLength?: number;
  default?: string | number | boolean;
}

export interface JsonSchemaObject {
  type: "object";
  properties: Record<string, JsonSchemaProperty>;
  required?: readonly string[];
  additionalProperties?: boolean;
}

export interface ModelContextToolAnnotations {
  readOnlyHint?: boolean;
  consequentialHint?: boolean;
  untrustedContentHint?: boolean;
}

export interface ModelContextExecuteContext {
  signal?: AbortSignal;
}

export interface ModelContextTool {
  name: string;
  title?: string;
  description: string;
  inputSchema: JsonSchemaObject;
  annotations?: ModelContextToolAnnotations;
  execute: (
    args: Record<string, unknown>,
    context?: ModelContextExecuteContext,
  ) => Promise<unknown>;
}

export interface ModelContextRegisterOptions {
  signal?: AbortSignal;
}

export interface ModelContext {
  registerTool: (
    tool: ModelContextTool,
    options?: ModelContextRegisterOptions,
  ) => void | Promise<void>;
  unregisterTool?: (name: string) => void | Promise<void>;
}

type DocumentWithModelContext = Document & {
  modelContext?: ModelContext;
};

type NavigatorWithModelContext = Navigator & {
  modelContext?: ModelContext;
};

/**
 * Returns the browser's WebMCP ModelContext API if supported.
 * Checks `document.modelContext` (current W3C draft) first, then falls back
 * to `navigator.modelContext` (early browser origin trials / polyfills).
 */
export function getModelContext(): ModelContext | undefined {
  if (typeof document !== "undefined") {
    const docContext = (document as DocumentWithModelContext).modelContext;
    if (docContext && typeof docContext.registerTool === "function") {
      return docContext;
    }
  }

  if (typeof navigator !== "undefined") {
    const navContext = (navigator as NavigatorWithModelContext).modelContext;
    if (navContext && typeof navContext.registerTool === "function") {
      return navContext;
    }
  }

  return undefined;
}

/**
 * Registers a list of WebMCP tools on the given ModelContext and returns a
 * cleanup function that unregisters them via AbortController (and legacy
 * `unregisterTool` when present).
 */
export function registerWebMcpTools(
  modelContext: ModelContext,
  tools: readonly ModelContextTool[],
): () => void {
  const controller = new AbortController();

  for (const tool of tools) {
    try {
      const result = modelContext.registerTool(tool, {
        signal: controller.signal,
      });
      if (result instanceof Promise) {
        result.catch((error: unknown) => {
          console.error(
            `Failed to register WebMCP tool "${tool.name}":`,
            error,
          );
        });
      }
    } catch (error) {
      console.error(`Failed to register WebMCP tool "${tool.name}":`, error);
    }
  }

  return () => {
    controller.abort();

    if (typeof modelContext.unregisterTool === "function") {
      for (const tool of tools) {
        try {
          const result = modelContext.unregisterTool(tool.name);
          if (result instanceof Promise) {
            result.catch(() => {
              // Ignore errors if already unregistered via AbortSignal
            });
          }
        } catch {
          // Ignore errors if already unregistered via AbortSignal
        }
      }
    }
  };
}
