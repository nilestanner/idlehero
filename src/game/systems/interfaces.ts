import type { MemoryEntry } from './HeroMemory';

export interface IActorState {
    position: { x: number, y: number };
    isLowHealth: boolean;
    isStarving: boolean;
    
    // Combat Stats
    attack: number;
    defense: number;
}

export interface IActorMemory {
    visit(x: number, y: number): void;
    getVisitCount(x: number, y: number): number;
    isSeen(x: number, y: number): boolean; // For Fog of War
    findNearestSafeSpot(): MemoryEntry | null;
}

export type ItemType = 'Weapon' | 'Armor' | 'Helmet' | 'Gloves' | 'Boots' | 'Magic' | 'Potion' | 'Resource';

export interface Item {
    id: string;
    name: string;
    type: ItemType;
    value: number;
    weight: number;
    stats?: {
        attack?: number;
        defense?: number;
        health?: number;
    };
}

export interface Equipment extends Item {
    equippedSlot: 'Head' | 'Chest' | 'Hands' | 'Legs' | 'Feet' | 'MainHand' | 'OffHand';
}
