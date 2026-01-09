import Phaser from 'phaser';
import { IsoUtils } from '../utils/IsoUtils';
import { HeroState } from '../systems/HeroState';
import { TraitSystem } from '../systems/AttributeSystem';
import { HeroMemory, type MemoryEntry } from '../systems/HeroMemory';
import { DecisionEngine, type Action } from '../systems/DecisionEngine';

import { ActionLogUI } from '../../ui/ActionLogUI';
import { HeroStatusUI } from '../../ui/HeroStatusUI';
import { WorldGen } from '../systems/WorldGen';
import { EnemyEntity } from '../systems/EnemyEntity';

export class GameScene extends Phaser.Scene {
    private heroSprite!: Phaser.GameObjects.Sprite;
    private isoGroup!: Phaser.GameObjects.Group;
    private debugGroup!: Phaser.GameObjects.Group; // For heatmap/bars
    private uiLog!: ActionLogUI;
    private uiStatus!: HeroStatusUI;

    // Debug Flags
    private debugShowPath: boolean = true;
    private debugShowHealth: boolean = true;
    private debugShowFog: boolean = true;

    // Systems
    private heroState!: HeroState;
    private traitSystem!: TraitSystem;
    private heroMemory!: HeroMemory;
    private decisionEngine!: DecisionEngine;

    // Loop State
    private isBusy: boolean = false;
    private currentAction: Action | null = null;
    private tickTimer: number = 0;
    private readonly TICK_DURATION = 1000; // 1 second per thought tick (slow for now)

    // World State
    private worldEntities: MemoryEntry[] = [];
    private enemyEntities: Map<string, EnemyEntity> = new Map();

    constructor() {
        super('GameScene');
    }
    
    preload() {
        // Placeholder assets
        const texture = this.make.graphics({ x: 0, y: 0 });
        
        // Tile: Green Diamond (Ground)
        texture.fillStyle(0x44aa44);
        texture.beginPath();
        texture.moveTo(32, 0);
        texture.lineTo(64, 16);
        texture.lineTo(32, 32);
        texture.lineTo(0, 16);
        texture.closePath();
        texture.strokePath();
        texture.generateTexture('tile', 64, 32);

        // Hero: Blue Circle
        texture.clear();
        texture.fillStyle(0x0000ff);
        texture.fillCircle(16, 16, 10);
        texture.generateTexture('hero', 32, 32);

        // Chest: Gold Box
        texture.clear();
        texture.fillStyle(0xffd700);
        texture.fillRect(8, 8, 16, 16);
        texture.generateTexture('chest', 32, 32);

        // Enemy: Red Box
        texture.clear();
        texture.fillStyle(0xff0000);
        texture.fillRect(8, 8, 16, 16);
        texture.generateTexture('enemy', 32, 32);

        // Tree: Green Cone/Triangle
        texture.clear();
        texture.fillStyle(0x228822);
        texture.beginPath();
        texture.moveTo(16, 0); // Top
        texture.lineTo(32, 32); // Bottom Right
        texture.lineTo(0, 32); // Bottom Left
        texture.closePath();
        texture.fillPath();
        texture.generateTexture('tree', 32, 32);
    }

    create() {
        // 1. Initialize Systems
        this.heroState = new HeroState();
        this.traitSystem = new TraitSystem([
            { trait: 'Curious', weight: 0.6 }, 
            { trait: 'Brave', weight: 0.5 },
            { trait: 'Explorer', weight: 0.8 }
        ]);
        this.heroMemory = new HeroMemory();
        this.decisionEngine = new DecisionEngine(
            this.traitSystem,
            this.heroState,
            this.heroMemory
        );

        // 2. Setup World
        this.isoGroup = this.add.group();
        this.createGround();

        // 3. Generate Content
        this.worldEntities = WorldGen.generate(10, 10, true);
        this.renderEntities();

        // 3b. Initialize Enemy Entities
        this.worldEntities.forEach(e => {
            if (e.type === 'Enemy') {
                // Give each enemy random traits
                const enemyTraits = new TraitSystem([
                    { trait: 'Aggressive', weight: Math.random() },
                    { trait: 'Cautious', weight: Math.random() }
                ]);
                const enemy = new EnemyEntity(e.id, e.position.x, e.position.y, enemyTraits);
                this.enemyEntities.set(e.id, enemy);
            }
        });

        // 4. Setup Hero
        // Ensure hero doesn't spawn on an entity (simple clear)
        this.worldEntities = this.worldEntities.filter(e => e.position.x !== 0 || e.position.y !== 0);
        
        const startIso = IsoUtils.gridToIso(0, 0);
        this.heroSprite = this.add.sprite(startIso.x + 400, startIso.y + 100 - 16, 'hero');
        this.heroSprite.setDepth(100);

        // 5. UI / Debug
        this.uiLog = new ActionLogUI();
        this.uiLog.log("Hero awakened.");
        
        this.uiStatus = new HeroStatusUI();
        this.uiStatus.update(this.heroState, this.traitSystem);

        // 6. Debug Inputs
        this.debugGroup = this.add.group();
        this.input.keyboard?.on('keydown-P', () => {
            this.debugShowPath = !this.debugShowPath;
            this.uiLog.log(`Debug Path: ${this.debugShowPath}`);
        });
        this.input.keyboard?.on('keydown-H', () => {
            this.debugShowHealth = !this.debugShowHealth;
            this.uiLog.log(`Debug Health: ${this.debugShowHealth}`);
        });
        this.input.keyboard?.on('keydown-F', () => {
             this.debugShowFog = !this.debugShowFog;
             this.uiLog.log(`Debug Fog: ${this.debugShowFog}`);
        });
    }

    private renderEntities() {
        this.worldEntities.forEach(entity => {
            const pos = IsoUtils.gridToIso(entity.position.x, entity.position.y);
            let textureKey = 'tile'; 
            
            if (entity.type === 'Enemy') textureKey = 'enemy';
            else if (entity.type === 'Chest') textureKey = 'chest';
            else if (entity.type === 'Resource') textureKey = 'tree'; 

            // Offset 
            const screenX = pos.x + 400;
            const screenY = pos.y + 100 - 16; // Shift up to stand on tile, not be the tile

            const sprite = this.add.image(screenX, screenY, textureKey);
            sprite.setDepth(50); 
            // Removed tint since we have specific texture now
            
            this.isoGroup.add(sprite);
        });
    }

    private createGround() {
        for (let x = 0; x < 10; x++) {
            for (let y = 0; y < 10; y++) {
                const pos = IsoUtils.gridToIso(x, y);
                const screenX = pos.x + 400;
                const screenY = pos.y + 100;
                const tile = this.add.image(screenX, screenY, 'tile');
                tile.setDepth(0);
                this.isoGroup.add(tile);
            }
        }
    }

    update(_time: number, delta: number) {
        if (this.isBusy) {
            // Hero is performing an action (animation, waiting, etc)
            return;
        }

        this.tickTimer += delta;
        if (this.tickTimer >= this.TICK_DURATION) {
            this.tickTimer = 0;
            this.gameTick();
            this.processEnemyTurns();
            
            // Refresh UI every tick
            this.uiStatus.update(this.heroState, this.traitSystem);

            // Periodic Memory Decay (every 10 ticks = 10 sec)
            if (Math.random() < 0.1) {
                this.heroMemory.decayMemory();
                console.log("Memory decayed slightly.");
            }
        }

        this.updateDebugVisuals();
    }

    private processEnemyTurns() {
        this.enemyEntities.forEach(enemy => {
            // 1. Enemy Perceives (Shared logic? or simplified?)
            // For now, enemies know about Hero and things near them?
            // Simplified: Enemies perceive everything in radius 3
            const perceived: MemoryEntry[] = [];
            
            // Can they see the hero?
            const distToHero = this.manhattanDist(enemy.position, this.heroState.position);
            if (distToHero <= 3) {
                 perceived.push({
                     id: 'hero',
                     type: 'Enemy', // From enemy perspective, Hero is 'Enemy' (or we need 'Hero' type)
                     // Let's cheat and treat Hero as 'Enemy' type for now so DecisionEngine attacks it
                     position: { ...this.heroState.position },
                     threatLevel: 5,
                     value: 10,
                     timestamp: Date.now()
                 });
            }

            // 2. Decide
            const action = enemy.decide(perceived);
            
            // 3. Act (Simplified execution for now)
            if (action.type === 'Move' && action.targetPosition) {
                // Check collision with Hero and other enemies
                const tx = action.targetPosition.x;
                const ty = action.targetPosition.y;
                
                // Simple collision check against hero
                if (tx === this.heroState.position.x && ty === this.heroState.position.y) return;

                // Check against other enemies
                let blocked = false;
                this.enemyEntities.forEach(other => {
                    if (other !== enemy && other.position.x === tx && other.position.y === ty) blocked = true;
                });

                if (!blocked) {
                    // update logical position
                    enemy.position = action.targetPosition;
                    // update visual position (find sprite?)
                    // This is tricky. worldEntities[n] has position, but visuals are in renderEntities
                    // We need a better link between EnemyEntity and Sprite.
                    // For now, let's just update the MemoryEntry in worldEntities so next renderEntities picks it up?
                    // CURRENTLY renderEntities recreates sprites? NO, it adds to group.
                    // If we don't clear group, we get duplicates.
                    
                    // QUICK HACK: Re-run renderEntities logic or assume full redraw? 
                    // Optimized way: EnemyEntity should handle its own sprite.
                    // For now, let's update reference in worldEntities so `renderEntities` (if called) works.
                    const memoryEntry = this.worldEntities.find(e => e.id === enemy.id);
                    if (memoryEntry) {
                        memoryEntry.position = action.targetPosition;
                    }
                }
            } else if (action.type === 'Attack' && action.targetId === 'hero') {
                this.uiLog.log(`${enemy.id} attacks you!`);
                const damage = Math.max(1, enemy.attack - this.heroState.defense);
                this.heroState.modifyHealth(-damage);
                this.showFloatingText(this.heroSprite.x, this.heroSprite.y - 20, `-${damage} HP`, '#ff0000');
            }
        });
        
        // Tricky: we aren't re-rendering enemies every frame. 
        // We need to move their sprites. 
        // Since we don't have sprite refs in EnemyEntity, we might need a full redraw or map sprites.
        // Let's do a full redraw for this "MVP" step.
        this.isoGroup.clear(true, true);
        this.createGround();
        this.renderEntities();
    }

    private updateDebugVisuals() {
        this.debugGroup.clear(true, true);

        // Path Heatmap
        if (this.debugShowPath) {
            for(let x=0; x<10; x++) {
                for(let y=0; y<10; y++) {
                    const count = this.heroMemory.getVisitCount(x, y);
                    if (count > 0) {
                        const iso = IsoUtils.gridToIso(x, y);
                        const graphics = this.add.graphics();
                        
                        // Heatmap color: low = yellow, high = red
                        const intensity = Math.min(1, count / 10); 
                        const color = Phaser.Display.Color.Interpolate.ColorWithColor(
                            new Phaser.Display.Color(255, 255, 0), 
                            new Phaser.Display.Color(255, 0, 0), 
                            100, 
                            intensity * 100
                        );

                        graphics.fillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b), 0.5);
                        graphics.fillCircle(iso.x + 400, iso.y + 100, 8);
                        this.debugGroup.add(graphics);
                    }
                }
            }
        }

        // Fog of War Overlay
        if (this.debugShowFog) {
            for(let x=0; x<10; x++) {
                for(let y=0; y<10; y++) {
                    if (!this.heroMemory.isSeen(x, y)) {
                        const iso = IsoUtils.gridToIso(x, y);
                        const graphics = this.add.graphics();
                        
                        // Dark overlay for unseen
                        graphics.fillStyle(0x000000, 0.5);
                        
                        // Draw diamond matching tile shape
                        graphics.beginPath();
                        graphics.moveTo(iso.x + 400 + 32, iso.y + 100);      
                        graphics.lineTo(iso.x + 400 + 64, iso.y + 100 + 16); 
                        graphics.lineTo(iso.x + 400 + 32, iso.y + 100 + 32); 
                        graphics.lineTo(iso.x + 400, iso.y + 100 + 16);      
                        graphics.closePath();
                        graphics.fillPath();

                        this.debugGroup.add(graphics);
                    }
                }
            }
        }

        // Health Bars
        if (this.debugShowHealth) {
            this.worldEntities.forEach(entity => {
                if (entity.type === 'Enemy' && entity.health !== undefined && entity.maxHealth) {
                    const iso = IsoUtils.gridToIso(entity.position.x, entity.position.y);
                    const screenX = iso.x + 400;
                    const screenY = iso.y + 100 - 40; // Above sprite

                    const barWidth = 32;
                    const barHeight = 4;
                    const pct = entity.health / entity.maxHealth;

                    const graphics = this.add.graphics();
                    // BG
                    graphics.fillStyle(0x000000);
                    graphics.fillRect(screenX - barWidth/2, screenY, barWidth, barHeight);
                    // FG
                    graphics.fillStyle(0x00ff00);
                    graphics.fillRect(screenX - barWidth/2, screenY, barWidth * pct, barHeight);
                    
                    this.debugGroup.add(graphics);
                }
            });
        }
    }

    private gameTick() {
        console.log("--- Tick ---");
        
        // 1. Perceive
        const pos = this.heroState.position;
        const SIGHT_RADIUS = 3;

        // Mark tiles as seen (Fog of War)
        for(let ix = -SIGHT_RADIUS; ix <= SIGHT_RADIUS; ix++) {
            for(let iy = -SIGHT_RADIUS; iy <= SIGHT_RADIUS; iy++) {
                // Circular vision check could be nice, but square is simpler for now
                if (Math.abs(ix) + Math.abs(iy) <= SIGHT_RADIUS + 1) { // taxicab rough circle
                     this.heroMemory.markSeen(pos.x + ix, pos.y + iy);
                }
            }
        }

        const perceived: MemoryEntry[] = this.worldEntities.filter(entity => {
            const dist = this.manhattanDist(pos, entity.position);
            return dist <= SIGHT_RADIUS;
        });
        
        // 2. Decide
        const action = this.decisionEngine.decide(perceived);
        console.log(`Hero decided to: ${action.type} (${action.description})`);

        // 3. Act
        this.executeAction(action);
    }

    private manhattanDist(a: {x:number, y:number}, b: {x:number, y:number}): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }
    private executeAction(action: Action) {
        this.isBusy = true;
        this.currentAction = action;
        console.log(`Current Action: ${this.currentAction.description}`);

        if (action.type === 'Idle') {
            this.time.delayedCall(500, () => {
                this.isBusy = false;
            });
        } 
        else if (action.type === 'Move' && action.targetPosition) {
            this.handleMove(action);
        }
        else if (action.type === 'Attack' && action.targetId) {
            this.handleAttack(action);
        }
        else if (action.type === 'Loot' && action.targetId) {
            this.handleLoot(action);
        }
        else {
            // Default handler
             this.uiLog.log(action.description);
             this.time.delayedCall(1000, () => {
                this.isBusy = false;
            });
        }
    }

    private handleMove(action: Action) {
        console.log(`Moving to ${action.targetPosition!.x}, ${action.targetPosition!.y}`);
        const targetIso = IsoUtils.gridToIso(action.targetPosition!.x, action.targetPosition!.y);
        const targetScreenX = targetIso.x + 400;
        const targetScreenY = targetIso.y + 100 - 16;

        this.tweens.add({
            targets: this.heroSprite,
            x: targetScreenX,
            y: targetScreenY,
            duration: 500,
            onComplete: () => {
               this.heroState.position = action.targetPosition!;
               this.heroMemory.visit(action.targetPosition!.x, action.targetPosition!.y);
               this.isBusy = false;
            }
        });
    }

    private handleAttack(action: Action) {
        // Find existing enemy (logical representation)
        const enemy = this.enemyEntities.get(action.targetId!);
        const targetMemory = this.worldEntities.find(e => e.id === action.targetId);

        if (!enemy || !targetMemory) {
            this.isBusy = false;
            return;
        }

        this.uiLog.log(`Attacking ${((action.targetId as any) === 'hero') ? 'You' : 'Enemy'}...`);
        
        // Visual Bump
        const startX = this.heroSprite.x;
        const startY = this.heroSprite.y;
        const targetIso = IsoUtils.gridToIso(enemy.position.x, enemy.position.y);
        const targetX = targetIso.x + 400;
        const targetY = targetIso.y + 100 - 16;

        this.tweens.add({
            targets: this.heroSprite,
            x: (startX + targetX) / 2,
            y: (startY + targetY) / 2,
            duration: 500, // Slower combat (was 100)
            yoyo: true,
            onComplete: () => {
                // Logic Resolution
                // Hero attacks Enemy
                const damage = Math.max(1, this.heroState.attack - enemy.defense);
                enemy.takeDamage(damage);
                
                // Update memory entry for visuals (Health Bar)
                targetMemory.health = enemy.health;
                
                this.showFloatingText(targetX, targetY - 20, `-${damage}`, '#ff0000');
                
                if (enemy.health <= 0) {
                    // Win
                    this.uiLog.log(`Defeated Enemy!`);
                    this.removeEntity(enemy.id);
                    this.showFloatingText(targetX, targetY - 40, "DEFEATED", '#ffff00');
                } else {
                    // Ongoing
                    this.uiLog.log(`Hit Enemy for ${damage} dmg.`);
                }
                
                this.isBusy = false;
            }
        });
    }

    private showFloatingText(x: number, y: number, message: string, color: string) {
        const text = this.add.text(x, y, message, {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: color,
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);

        this.tweens.add({
            targets: text,
            y: y - 30,
            alpha: 0,
            duration: 1000,
            onComplete: () => text.destroy()
        });
    }

    private handleLoot(action: Action) {
         const target = this.worldEntities.find(e => e.id === action.targetId);
         if (!target) {
             this.isBusy = false;
             return;
         }
         
         this.uiLog.log(`Looting ${target.type}...`);
         
         this.time.delayedCall(500, () => {
             // 1. Handle Gold/Value
             this.uiLog.log(`Found ${target.value} Gold!`);
             
             // 2. Handle Item Loot
             if (target.itemData) {
                 const item = target.itemData;
                 const currentWeight = this.heroState.currentWeight;
                 
                 if (currentWeight + item.weight > this.heroState.maxWeight) {
                     this.uiLog.log(`"Oof! Too heavy..." (Can't carry ${item.name})`);
                 } else {
                     this.heroState.inventory.push(item);
                     this.uiLog.log(`Looted: ${item.name}`);
                     if (item.type !== 'Magic') { // Don't equip magic items (they are passive)
                        this.checkAutoEquip(item);
                     }
                 }
             }

             this.removeEntity(target.id);
             this.isBusy = false;
         });
    }

    private checkAutoEquip(item: any) { 
        // Trait: Attachment (50% chance to refuse upgrade)
        const hasAttachment = this.traitSystem.getAllTraits().find(t => t.trait === 'Attachment');
        
        const tryEquip = (_slot: string, currentItem: any) => {
             if (!currentItem) return true; // Always equip if empty
             
             // Attachment Check
             if (hasAttachment && Math.random() < 0.5) {
                 this.uiLog.log(`"I like my old ${currentItem.name} better..."`);
                 return false;
             }
             
             // Compare Stats (very simple: sum of stats)
             const currentScore = (currentItem.stats?.attack || 0) + (currentItem.stats?.defense || 0);
             const newScore = (item.stats?.attack || 0) + (item.stats?.defense || 0);
             
             return newScore > currentScore;
        };

        let equip = false;
        
        // Slot Logic
        if (item.type === 'Weapon') {
            if (tryEquip('MainHand', this.heroState.equipment.MainHand)) {
                this.heroState.equipment.MainHand = { ...item, equippedSlot: 'MainHand' };
                equip = true;
            }
        } else if (item.type === 'Armor') {
            if (tryEquip('Chest', this.heroState.equipment.Chest)) {
                this.heroState.equipment.Chest = { ...item, equippedSlot: 'Chest' };
                equip = true;
            }
        } else if (item.type === 'Helmet') {
            if (tryEquip('Head', this.heroState.equipment.Head)) {
                this.heroState.equipment.Head = { ...item, equippedSlot: 'Head' };
                equip = true;
            }
        } else if (item.type === 'Gloves') {
            if (tryEquip('Hands', this.heroState.equipment.Hands)) {
                this.heroState.equipment.Hands = { ...item, equippedSlot: 'Hands' };
                equip = true;
            }
        } else if (item.type === 'Boots') {
            if (tryEquip('Feet', this.heroState.equipment.Feet)) {
                this.heroState.equipment.Feet = { ...item, equippedSlot: 'Feet' };
                equip = true;
            }
        }

        if (equip) {
            this.heroState.inventory = this.heroState.inventory.filter(i => i.id !== item.id);
            this.uiLog.log(`Equipped ${item.name}!`);
        }
    }

    private removeEntity(id: string) {
        // Remove from Logical World
        this.worldEntities = this.worldEntities.filter(e => e.id !== id);
        
        // Remove from Visual World requires tracking sprites by ID.
        // We didn't save sprite references. We need to rebuild render or clear and redraw?
        // Optimized way: Map<id, sprite>. For now: Clear Group and Redraw.
        this.isoGroup.clear(true, true);
        this.createGround(); // Re-add ground
        this.renderEntities(); // Redraw remaining entities
    }
}
