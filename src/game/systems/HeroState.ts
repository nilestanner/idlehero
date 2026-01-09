export type StatusEffect = 'Cursed' | 'Blessed' | 'Stunned' | 'Poisoned' | 'Regenerating';

export interface HeroResources {
    health: number;
    maxHealth: number;
    hunger: number;
    maxHunger: number;
    energy: number;
    maxEnergy: number;
}

import type { IActorState, Item, Equipment } from './interfaces';

export class HeroState implements IActorState {
    public resources: HeroResources;
    private statusEffects: Set<StatusEffect> = new Set();
    public position: { x: number, y: number } = { x: 0, y: 0 };
    
    // Inventory
    public inventory: Item[] = [];
    public equipment: {
        MainHand?: Equipment;
        OffHand?: Equipment;
        Head?: Equipment;
        Chest?: Equipment;
        Legs?: Equipment;
        Feet?: Equipment;
        Hands?: Equipment;
    } = {};

    // Base Stats
    public baseAttack: number = 5;
    public baseDefense: number = 1;

    // Derived Stats
    get attack(): number {
        let total = this.baseAttack;
        if (this.equipment.MainHand?.stats?.attack) total += this.equipment.MainHand.stats.attack;
        if (this.equipment.OffHand?.stats?.attack) total += this.equipment.OffHand.stats.attack;
        if (this.equipment.Head?.stats?.attack) total += this.equipment.Head.stats.attack;
        if (this.equipment.Hands?.stats?.attack) total += this.equipment.Hands.stats.attack;
        if (this.equipment.Feet?.stats?.attack) total += this.equipment.Feet.stats.attack;
        
        // Armor might add attack too? Unlikely usually, but possible.
        
        // Passive Magic Items in Inventory
        this.inventory.forEach(item => {
            if (item.type === 'Magic' && item.stats?.attack) {
                total += item.stats.attack;
            }
        });

        return total;
    }

    get defense(): number {
        let total = this.baseDefense;
        Object.values(this.equipment).forEach(item => {
            if (item?.stats?.defense) total += item.stats.defense;
        });

        // Passive Magic Items in Inventory
        this.inventory.forEach(item => {
            if (item.type === 'Magic' && item.stats?.defense) {
                total += item.stats.defense;
            }
        });

        return total;
    }

    // Weight System
    public maxWeight: number = 50;

    get currentWeight(): number {
        let total = 0;
        // Inventory Weight
        this.inventory.forEach(item => total += (item.weight || 0));
        // Equipment Weight
        Object.values(this.equipment).forEach(item => {
             if (item) total += (item.weight || 0);
        });
        return total;
    }

    constructor() {
        this.resources = {
            health: 100,
            maxHealth: 100,
            hunger: 0,
            maxHunger: 100,
            energy: 100,
            maxEnergy: 100
        };
    }

    // Resource Management
    modifyHealth(amount: number) {
        this.resources.health = Math.max(0, Math.min(this.resources.maxHealth, this.resources.health + amount));
    }

    modifyHunger(amount: number) {
        this.resources.hunger = Math.max(0, Math.min(this.resources.maxHunger, this.resources.hunger + amount));
    }

    modifyEnergy(amount: number) {
        this.resources.energy = Math.max(0, Math.min(this.resources.maxEnergy, this.resources.energy + amount));
    }

    // Status Effects
    addStatus(status: StatusEffect) {
        this.statusEffects.add(status);
    }

    removeStatus(status: StatusEffect) {
        this.statusEffects.delete(status);
    }

    hasStatus(status: StatusEffect): boolean {
        return this.statusEffects.has(status);
    }

    // Derived State checks
    get isLowHealth(): boolean {
        return this.resources.health < (this.resources.maxHealth * 0.3);
    }

    get isStarving(): boolean {
        return this.resources.hunger > (this.resources.maxHunger * 0.8);
    }
}
