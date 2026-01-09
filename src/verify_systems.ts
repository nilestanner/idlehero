import { type AttributeModifier, TraitSystem } from './game/systems/AttributeSystem';
import { HeroState } from './game/systems/HeroState';
import { HeroMemory } from './game/systems/HeroMemory';
import { DecisionEngine } from './game/systems/DecisionEngine';

console.log("=== Verifying Decision Engine ===");

// 1. Setup Hero with Traits
console.log("\nTest 1: Brave Hero vs Enemy");
const braveTraits: AttributeModifier[] = [{ trait: 'Brave', weight: 0.9 }, { trait: 'Survivalist', weight: 0.2 }];
const traitSystem = new TraitSystem(braveTraits);
const heroState = new HeroState();
const memory = new HeroMemory();
const engine = new DecisionEngine(traitSystem, heroState, memory);

// 2. Mock Environment
const perceivedPOIs = [
    { id: '1', type: 'Enemy' as const, position: { x: 10, y: 10 }, threatLevel: 5, value: 0, timestamp: 0 },
    { id: '2', type: 'Chest' as const, position: { x: 15, y: 10 }, threatLevel: 0, value: 5, timestamp: 0 }
];

// 3. Decide
let action = engine.decide(perceivedPOIs);
console.log(`Action chosen: ${action.type} (Score: ${action.score})`);
if (action.type === 'Attack') {
    console.log("PASS: Brave hero chose to Attack.");
} else {
    console.error(`FAIL: Brave hero chose ${action.type}.`);
}

// 4. Test Low HP behavior
console.log("\nTest 2: Brave Hero (Low HP) vs Enemy");
heroState.modifyHealth(-80); // Drop to 20/100
action = engine.decide(perceivedPOIs);
console.log(`Action chosen: ${action.type} (Score: ${action.score})`);

if (action.type === 'Flee' || action.type === 'Camp') {
    console.log("PASS: Low HP hero chose to Flee or Camp.");
} else {
    console.error(`FAIL: Low HP hero chose ${action.type}. Expected Flee/Camp.`);
}

// 5. Test Memory/Camp
console.log("\nTest 3: Survivalist Hero finding Camp");
heroState.modifyHealth(-10); // Still low
const survivalistTraits: AttributeModifier[] = [{ trait: 'Survivalist', weight: 0.9 }];
const sTraitSystem = new TraitSystem(survivalistTraits);
const sEngine = new DecisionEngine(sTraitSystem, heroState, memory);

memory.remember({ id: 'home', type: 'SafeSpot', position: { x: 0, y: 0 }, threatLevel: 0, value: 10, timestamp: 0 });
action = sEngine.decide([]); // No visible POIs, relying on memory

console.log(`Action chosen: ${action.type} (Score: ${action.score})`);
if (action.type === 'Camp') {
    console.log("PASS: Survivalist hero returned to camp.");
} else {
    console.error(`FAIL: Hero chose ${action.type} instead of Camp.`);
}
