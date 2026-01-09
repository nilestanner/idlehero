import { type MemoryEntry } from './HeroMemory';

export class WorldGen {
    static generate(width: number, height: number, highLoot: boolean = false): MemoryEntry[] {
        const entities: MemoryEntry[] = [];

        for (let x = 0; x < width; x++) {
            for (let y = 0; y < height; y++) {
                // simple rng
                const rand = Math.random();
                const id = `entity_${x}_${y}`;
                const pos = { x, y };
                const timestamp = 0;

                // High Loot Mode: 30% chance for Loot
                const lootThreshold = highLoot ? 0.70 : 0.93;

                // 20% chance for a Tree/Rock (Neutral Distraction)
                if (rand < 0.20) {
                     // ... (Resource logic same as before, skipping purely for brevity if possible but need full block usually)
                     // Let's just output the whole loop body to be safe or target specific blocks
                     entities.push({
                        id,
                        type: 'Resource',
                        position: pos,
                        threatLevel: 0,
                        value: 1,
                        timestamp
                    });
                }
                // 2% chance for Enemy (or 10% in high loot?)
                else if (rand > 0.98) {
                    entities.push({
                        id,
                        type: 'Enemy',
                        position: pos,
                        threatLevel: 5,
                        value: 0,
                        timestamp,
                        health: 30,
                        maxHealth: 30
                    });
                }
                // Loot (Items)
                else if (rand > lootThreshold) {
                     // Random Item Generation
                     const tier = highLoot ? Math.floor(Math.random() * 3) + 1 : 1; // 1-3
                     const typeRoll = Math.random();
                     
                     let item: any; // Build item blob
                     const id = `item_${Math.random().toString(36).substr(2, 9)}`;
                     
                     if (typeRoll < 0.2) {
                         // Weapon
                         item = {
                             id, name: `Sword +${tier}`, type: 'Weapon', value: 10 * tier, weight: 5,
                             stats: { attack: 2 * tier }
                         };
                     } else if (typeRoll < 0.4) {
                         // Armor
                         item = {
                             id, name: `Plate Armor +${tier}`, type: 'Armor', value: 10 * tier, weight: 10,
                             stats: { defense: 2 * tier }
                         };
                     } else if (typeRoll < 0.55) {
                         // Helmet
                         item = {
                             id, name: `Helmet +${tier}`, type: 'Helmet', value: 5 * tier, weight: 3,
                             stats: { defense: 1 * tier }
                         };
                     } else if (typeRoll < 0.70) {
                         // Gloves
                         item = {
                             id, name: `Gloves +${tier}`, type: 'Gloves', value: 5 * tier, weight: 1,
                             stats: { attack: 1 * tier, defense: 0.5 * tier }
                         };
                     } else if (typeRoll < 0.85) {
                         // Boots
                         item = {
                             id, name: `Boots +${tier}`, type: 'Boots', value: 5 * tier, weight: 2,
                             stats: { defense: 1 * tier }
                         };
                     } else {
                         // Magic Item
                         const isCursed = Math.random() > 0.7;
                         item = {
                             id, 
                             name: isCursed ? 'Cursed Amulet' : 'Magic Ring', 
                             type: 'Magic', 
                             value: 20 * tier, 
                             weight: 0.5,
                             stats: isCursed 
                                ? { attack: 5 * tier, defense: -2 * tier } 
                                : { attack: 1 * tier, defense: 1 * tier, health: 5 }
                         };
                     }

                     entities.push({
                        id,
                        type: 'Chest',
                        position: pos,
                        threatLevel: 0,
                        value: 8,
                        timestamp,
                        itemData: item
                    });
                }
            }
        }
        return entities;
    }
}
