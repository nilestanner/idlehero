import { TraitSystem } from './AttributeSystem';
import type { MemoryEntry } from './HeroMemory';
import type { IActorState, IActorMemory } from './interfaces';

export type ActionType = 'Move' | 'Attack' | 'Flee' | 'Loot' | 'Camp' | 'Eat' | 'Heal' | 'Idle';

export interface Action {
    type: ActionType;
    targetId?: string;
    targetPosition?: { x: number, y: number };
    score: number;
    duration: number; // Ticks
    description: string;
}

export class DecisionEngine {
    private traits: TraitSystem;
    private state: IActorState;
    private memory: IActorMemory;

    constructor(
        traits: TraitSystem,
        state: IActorState,
        memory: IActorMemory
    ) {
        this.traits = traits;
        this.state = state;
        this.memory = memory;
    }

    decide(perceivedPOIs: MemoryEntry[]): Action {
        // 1. Gather all potential actions
        const possibleActions: Action[] = [];

        // Always possible: Idle
        possibleActions.push({ type: 'Idle', score: 0.1, duration: 1, description: 'Standing around.' });

        // Memory-based actions (e.g., return to camp)
        const nearbySafeSpot = this.memory.findNearestSafeSpot();
        if (nearbySafeSpot) {
             possibleActions.push({
                type: 'Camp',
                targetPosition: nearbySafeSpot.position,
                targetId: nearbySafeSpot.id,
                score: 0, // Calculated below
                duration: 50,
                description: `Returning to camp at ${nearbySafeSpot.position.x},${nearbySafeSpot.position.y}`
            });
        }

        // Explore / Wander (Always available if not trapped)
        const neighbors = [
            { x: this.state.position.x + 1, y: this.state.position.y },
            { x: this.state.position.x - 1, y: this.state.position.y },
            { x: this.state.position.x, y: this.state.position.y + 1 },
            { x: this.state.position.x, y: this.state.position.y - 1 }
        ];
        
        // Simple random wander for now - choose one valid neighbor
        const randomNeighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
        // Ensure within bounds (0-9 for our 10x10 grid)
        if (randomNeighbor.x >= 0 && randomNeighbor.x < 10 && randomNeighbor.y >= 0 && randomNeighbor.y < 10) {
             // Collision Check: Is this tile occupied by any perceived POI?
             const isBlocked = perceivedPOIs.some(p => p.position.x === randomNeighbor.x && p.position.y === randomNeighbor.y);
             
             if (!isBlocked) {
                 possibleActions.push({
                    type: 'Move',
                    targetPosition: randomNeighbor,
                    score: 0.2, // Slightly better than Idle
                    duration: 10,
                    description: `Wandering to ${randomNeighbor.x},${randomNeighbor.y}`
                });
            }
        }

        // Perception-based actions
        perceivedPOIs.forEach(poi => {
            if (poi.type === 'Enemy') {
                possibleActions.push({
                    type: 'Attack',
                    targetId: poi.id,
                    score: 0,
                    duration: 10,
                    description: `Attacking ${poi.type}`
                });
                possibleActions.push({
                    type: 'Flee',
                    targetId: poi.id,
                    score: 0,
                    duration: 5,
                    description: `Running from ${poi.type}`
                });
            } else if (poi.type === 'Chest') {
                possibleActions.push({
                    type: 'Loot',
                    targetId: poi.id,
                    score: 0,
                    duration: 20,
                    description: `Opening Chest`
                });
            } else if (poi.type === 'Resource') {
                // Neutral distraction (Tree, Flower, etc)
                possibleActions.push({
                    type: 'Idle', // Effectively an idle action but flavored
                    targetId: poi.id,
                    score: 0.15, // Better than doing nothing
                    duration: 15,
                    description: `Observing ${poi.type}`
                });
            }
        });

        // 2. Score actions
        possibleActions.forEach(action => {
            action.score = this.scoreAction(action);
        });

        // 3. Pick best
        possibleActions.sort((a, b) => b.score - a.score);
        return possibleActions[0];
    }

    private scoreAction(action: Action): number {
        let score = 0;
        const brave = this.traits.getTrait('Brave');
        const greedy = this.traits.getTrait('Greedy');
        const survivalist = this.traits.getTrait('Survivalist');
        
        switch (action.type) {
            case 'Attack':
                score = 0.5; // Base preference for violence
                score += brave * 0.5; // Brave heroes love to fight
                if (this.state.isLowHealth) score -= 1.0; // Don't fight if dying
                break;

            case 'Flee':
                score = 0.2;
                score -= brave * 0.3; // Brave heroes rarely run
                if (this.state.isLowHealth) score += 1.5; // RUN IF DYING!
                break;

            case 'Loot':
                score = 0.4;
                const hoarder = this.traits.getTrait('Hoarder');
                score += greedy * 0.8; // Greedy heroes LOVE loot
                score += hoarder * 2.0; // Hoarders are OBSESSED with loot
                
                if (this.state.isLowHealth) score -= 0.2; // A bit risky if hurt
                
                // If weight full, significantly reduce score unless Hoarder (who tries anyway?)
                // Actually, logic for full weight prevents looting, so AI should know not to try.
                // But the state doesn't expose weight capability to DecisionEngine easily yet without type casting.
                // For now, let them try and fail (showing failure log).
                break;

            case 'Camp':
                score = 0.1;
                score += survivalist * 0.4;
                if (this.state.isLowHealth) score += 2.0; // Critical priority
                if (this.state.isStarving) score += 1.0;
                break;
                
            case 'Move':
                score = 0.2;
                score += this.traits.getTrait('Curious') * 0.5; // Curious heroes wander more
                const explorer = this.traits.getTrait('Explorer');

                if (action.targetPosition) {
                    const tx = action.targetPosition.x;
                    const ty = action.targetPosition.y;

                    // Memory Penalty (Avoid visiting same tiles)
                    const visits = this.memory.getVisitCount(tx, ty);
                    if (visits > 0) {
                        score -= (visits * 0.1); 
                        if (visits > 5) score = -1.0; 
                    } else {
                        score += 0.2; // Bonus for new tile
                    }

                    // Explorer Bonus (Fog of War)
                    if (explorer > 0) {
                        // Estimate new information gain (simplification: just check immediate neighbors of target)
                        // A full radius check might be expensive every frame for every potential move
                        let unseenCount = 0;
                        const radius = 2; // Look slightly ahead
                        for(let ix = -radius; ix <= radius; ix++) {
                            for(let iy = -radius; iy <= radius; iy++) {
                                if (!this.memory.isSeen(tx + ix, ty + iy)) {
                                    unseenCount++;
                                }
                            }
                        }
                        // Normalize bonus
                        score += (unseenCount * 0.05) * explorer;
                    }
                }
                break;
                
            case 'Idle':
                score = 0.1; // Fallback
                break;
        }

        return score;
    }
}
