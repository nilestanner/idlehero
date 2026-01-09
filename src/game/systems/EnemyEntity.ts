import type { IActorState, IActorMemory } from './interfaces';
import { TraitSystem } from './AttributeSystem';
import { DecisionEngine, type Action } from './DecisionEngine';
import type { MemoryEntry } from './HeroMemory';

export class EnemyMemory implements IActorMemory {
    private visitedTiles: Map<string, number> = new Map();

    getVisitCount(x: number, y: number): number {
        return this.visitedTiles.get(`${x},${y}`) || 0;
    }

    visit(x: number, y: number) {
        const key = `${x},${y}`;
        this.visitedTiles.set(key, (this.visitedTiles.get(key) || 0) + 1);
    }

    isSeen(): boolean {
        // Enemies are all-knowing within their domain (or we can just say 'true' for simplicity)
        // Or false if we want them to explore too. Let's say false to encourage exploration.
        return false; 
    }

    findNearestSafeSpot(): MemoryEntry | null {
        // Enemies don't have safe spots yet
        return null;
    }
}

export class EnemyEntity implements IActorState {
    public id: string;
    public position: { x: number, y: number };
    public health: number;
    public maxHealth: number;
    public attack: number;
    public defense: number;
    
    // Systems
    public traits: TraitSystem;
    public memory: EnemyMemory;
    public decisionEngine: DecisionEngine;

    // State
    public isStarving: boolean = false; // Enemies don't starve yet

    constructor(id: string, x: number, y: number, traits: TraitSystem) {
        this.id = id;
        this.position = { x, y };
        this.health = 50;
        this.maxHealth = 50;
        // Random Stats for variety
        this.attack = Math.floor(Math.random() * 3) + 2; // 2-4
        this.defense = Math.floor(Math.random() * 2); // 0-1
        this.traits = traits;
        this.memory = new EnemyMemory();
        this.decisionEngine = new DecisionEngine(this.traits, this, this.memory);
    }

    get isLowHealth(): boolean {
        return this.health < (this.maxHealth * 0.3);
    }

    takeDamage(amount: number) {
        this.health = Math.max(0, this.health - amount);
    }

    decide(perceived: MemoryEntry[]): Action {
        return this.decisionEngine.decide(perceived);
    }
}
