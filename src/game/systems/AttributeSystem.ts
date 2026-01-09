export type TraitType = 'Brave' | 'Cowardly' | 'Greedy' | 'Curious' | 'Cautious' | 'Survivalist' | 'Explorer' | 'Aggressive' | 'Hoarder' | 'Misplace' | 'Attachment';

export interface AttributeModifier {
    trait: TraitType;
    weight: number; // 0.0 to 1.0, strength of the trait
}

export class TraitSystem {
    private traits: Map<TraitType, number> = new Map();

    constructor(initialTraits: AttributeModifier[] = []) {
        initialTraits.forEach(t => this.setTrait(t.trait, t.weight));
    }

    setTrait(trait: TraitType, weight: number) {
        this.traits.set(trait, Math.max(0, Math.min(1, weight)));
    }

    getTrait(trait: TraitType): number {
        return this.traits.get(trait) || 0;
    }

    getAllTraits(): AttributeModifier[] {
        return Array.from(this.traits.entries()).map(([trait, weight]) => ({ trait, weight }));
    }
}
