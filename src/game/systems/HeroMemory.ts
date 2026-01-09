export type POIType = 'Enemy' | 'Chest' | 'Resource' | 'SafeSpot' | 'Unknown';

import type { IActorMemory, Item } from './interfaces';

export interface MemoryEntry {
    id: string;
    type: POIType;
    position: { x: number, y: number };
    threatLevel: number; // 0-10
    value: number; // 0-10 desirability
    timestamp: number;
    health?: number;
    maxHealth?: number;
    itemData?: Item;
}

export class HeroMemory implements IActorMemory {
    private memories: Map<string, MemoryEntry> = new Map();
    private visitedTiles: Map<string, number> = new Map();
    private seenTiles: Set<string> = new Set();
    private readonly MIN_MEMORY_SIZE = 20;
    
    // Pathfinding Memory
    visit(x: number, y: number) {
        const key = `${x},${y}`;
        this.visitedTiles.set(key, (this.visitedTiles.get(key) || 0) + 1);
    }

    getVisitCount(x: number, y: number): number {
        return this.visitedTiles.get(`${x},${y}`) || 0;
    }

    markSeen(x: number, y: number) {
        this.seenTiles.add(`${x},${y}`);
    }

    isSeen(x: number, y: number): boolean {
        return this.seenTiles.has(`${x},${y}`);
    }

    decayMemory() {
        if (this.visitedTiles.size < this.MIN_MEMORY_SIZE) return;

        // Forget old/low value things
        for (const [id, mem] of this.memories) {
            if (Date.now() - mem.timestamp > 30000 && mem.value < 5) {
                this.memories.delete(id);
            }
        }
    }

    // Short term memory might filter out old things, but for now we store everything until visited
    
    remember(entry: MemoryEntry) {
        this.memories.set(entry.id, entry);
    }

    forget(id: string) {
        this.memories.delete(id);
    }

    getMemoriesByType(type: POIType): MemoryEntry[] {
        return Array.from(this.memories.values()).filter(m => m.type === type);
    }

    findNearestSafeSpot(): MemoryEntry | null {
        // TODO: Implement safe spot finding
        return null; 
    }
}
