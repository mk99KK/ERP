import { EventEmitter } from "events";
import type { NexusEventMap, NexusEventName, NexusEventPayload } from "./types";

// ─── Typed Event Bus (Singleton) ──────────────────────────────────────────────
// In-process pub/sub. Upgrade path: replace with Redis Streams for multi-instance.

class NexusEventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50);
  }

  emit<T extends NexusEventName>(event: T, payload: NexusEventPayload<T>): boolean {
    // Log all events in development
    if (process.env.NODE_ENV !== "production") {
      console.log(`[EventBus] ${event}`, payload);
    }
    return super.emit(event, payload);
  }

  on<T extends NexusEventName>(event: T, listener: (payload: NexusEventPayload<T>) => void): this {
    return super.on(event, listener);
  }

  once<T extends NexusEventName>(
    event: T,
    listener: (payload: NexusEventPayload<T>) => void,
  ): this {
    return super.once(event, listener);
  }

  off<T extends NexusEventName>(event: T, listener: (payload: NexusEventPayload<T>) => void): this {
    return super.off(event, listener);
  }

  /** Emit an event and swallow any listener errors */
  safeEmit<T extends NexusEventName>(event: T, payload: NexusEventPayload<T>): void {
    try {
      this.emit(event, payload);
    } catch (err) {
      console.error(`[EventBus] Error in listener for '${event}':`, err);
    }
  }
}

// Global singleton — shared across all server function calls in the same process
const globalBus = (global as any).__nexusEventBus as NexusEventBus | undefined;
export const eventBus: NexusEventBus = globalBus ?? new NexusEventBus();
(global as any).__nexusEventBus = eventBus;

export type { NexusEventName, NexusEventPayload, NexusEventMap };
