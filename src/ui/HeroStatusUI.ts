import { HeroState } from '../game/systems/HeroState';
import { TraitSystem } from '../game/systems/AttributeSystem';

export class HeroStatusUI {
    private container: HTMLElement;
    private statsContent: HTMLElement;
    private traitsContent: HTMLElement;
    private equipmentContent: HTMLElement;
    private inventoryContent: HTMLElement;

    constructor() {
        this.container = document.createElement('div');
        this.container.id = 'hero-status';
        this.container.style.position = 'absolute';
        this.container.style.top = '10px';
        this.container.style.left = '10px';
        this.container.style.width = '250px';
        this.container.style.background = 'rgba(0, 0, 0, 0.8)';
        this.container.style.color = '#eee';
        this.container.style.fontFamily = 'monospace';
        this.container.style.padding = '10px';
        this.container.style.border = '1px solid #444';
        
        const title = document.createElement('h3');
        title.innerText = 'Hero Status';
        title.style.margin = '0 0 10px 0';
        title.style.borderBottom = '1px solid #666';
        this.container.appendChild(title);

        // Section for Stats
        this.statsContent = document.createElement('div');
        this.statsContent.style.marginBottom = '15px';
        this.container.appendChild(this.statsContent);

         // Section for Equipment
        const equipTitle = document.createElement('h4');
        equipTitle.innerText = 'Equipment';
        equipTitle.style.margin = '0 0 5px 0';
        equipTitle.style.fontSize = '1.1em';
        equipTitle.style.color = '#ffffaa';
        this.container.appendChild(equipTitle);

        this.equipmentContent = document.createElement('div');
        this.equipmentContent.style.marginBottom = '15px';
        this.equipmentContent.style.fontSize = '0.9em';
        this.container.appendChild(this.equipmentContent);

        // Section for Inventory
        const invTitle = document.createElement('h4');
        invTitle.innerText = 'Inventory';
        invTitle.style.margin = '0 0 5px 0';
        invTitle.style.fontSize = '1.1em';
        invTitle.style.color = '#aaaaff';
        this.container.appendChild(invTitle);

        this.inventoryContent = document.createElement('div');
        this.inventoryContent.style.marginBottom = '15px';
        this.inventoryContent.style.fontSize = '0.9em';
        this.inventoryContent.style.maxHeight = '100px';
        this.inventoryContent.style.overflowY = 'auto';
        this.container.appendChild(this.inventoryContent);

        // Section for Traits
        const traitsTitle = document.createElement('h4');
        traitsTitle.innerText = 'Personality Traits';
        traitsTitle.style.margin = '0 0 5px 0';
        traitsTitle.style.fontSize = '1.1em';
        this.container.appendChild(traitsTitle);

        this.traitsContent = document.createElement('div');
        this.container.appendChild(this.traitsContent);

        document.body.appendChild(this.container);
    }

    update(state: HeroState, traits: TraitSystem) {
        // Update Stats
        const res = state.resources;
        // Calc bonuses
        const bonusAtk = state.attack - state.baseAttack;
        const bonusDef = state.defense - state.baseDefense;

        this.statsContent.innerHTML = `
            <div>Health: <span style="color:${this.getColor(res.health, res.maxHealth)}">${Math.floor(res.health)}/${res.maxHealth}</span></div>
            <div>Energy: ${Math.floor(res.energy)}/${res.maxEnergy}</div>
            <div style="margin-top:5px">Attack: ${state.attack} <span style="color:#888; font-size:0.8em">(${state.baseAttack} + ${bonusAtk})</span></div>
            <div>Defense: ${state.defense} <span style="color:#888; font-size:0.8em">(${state.baseDefense} + ${bonusDef})</span></div>
            <div style="margin-top:5px; color:#aaaaff">Weight: ${state.currentWeight}/${state.maxWeight}</div>
            <div style="margin-top:5px; font-size:0.9em; color:#aaa">Pos: (${state.position.x}, ${state.position.y})</div>
        `;

        // Update Equipment
        const eq = state.equipment;
        const renderItem = (item?: any) => item ? `<span style="color:#aaffaa">${item.name}</span>` : '<span style="color:#666">Empty</span>';
        
        this.equipmentContent.innerHTML = `
            <div>Head : ${renderItem(eq.Head)}</div>
            <div>Body : ${renderItem(eq.Chest)}</div>
            <div>Hands: ${renderItem(eq.Hands)}</div>
            <div>Feet : ${renderItem(eq.Feet)}</div>
            <div style="margin-top:5px">Main : ${renderItem(eq.MainHand)}</div>
            <div>Off  : ${renderItem(eq.OffHand)}</div>
        `;

        // Update Inventory
        if (state.inventory.length === 0) {
            this.inventoryContent.innerHTML = '<div style="color:#666; font-style:italic">Bag is empty</div>';
        } else {
             this.inventoryContent.innerHTML = state.inventory.map(item => 
                `<div>- ${item.name}</div>`
             ).join('');
        }

        // Update Traits (only need to do this once really, but maybe they change?)
        const traitList = traits.getAllTraits();
        this.traitsContent.innerHTML = traitList.map(t => 
            `<div style="display:flex; justify-content:space-between">
                <span>${t.trait}</span>
                <span>${(t.weight * 100).toFixed(0)}%</span>
            </div>`
        ).join('');
    }

    private getColor(current: number, max: number): string {
        const pct = current / max;
        if (pct < 0.3) return '#ff6666';
        if (pct < 0.6) return '#ffff66';
        return '#66ff66';
    }
}
