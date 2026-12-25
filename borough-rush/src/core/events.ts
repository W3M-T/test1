import type { GameEvent } from './contracts';

type Handler<T> = (e: T) => void;

/** Simulation pushes events; audio, VFX, HUD and rumble listen. */
export class EventBus {
  private handlers = new Map<string, Set<Handler<GameEvent>>>();
  on<K extends GameEvent['type']>(type: K, fn: Handler<Extract<GameEvent, { type: K }>>): () => void {
    let set = this.handlers.get(type);
    if (!set) this.handlers.set(type, (set = new Set()));
    set.add(fn as Handler<GameEvent>);
    return () => set.delete(fn as Handler<GameEvent>);
  }
  emit(e: GameEvent): void {
    this.handlers.get(e.type)?.forEach((h) => h(e));
  }
}
