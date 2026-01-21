import {
    Component,
    BlockComponent,
    HeadComponent,
    CrankshaftComponent,
    ConnectingRodComponent,
    PistonComponent,
    ValvetrainComponent,
    InductionComponent,
    FuelSystemComponent,
    ExhaustComponent,
    BlockMaterial,
    HeadMaterial,
    CrankshaftMaterial,
    ConnectingRodMaterial,
    PistonMaterial,
    ValveTrainType,
    InductionType,
    FuelSystemType,
    FuelType,
    HeaderType,
    IntakeType,
    MaterialType
} from './types';

import { MaterialsRepository } from './MaterialsRepository';

/**
 * Repository of engine components
 */
export class ComponentsRepository {
    private components: Map<string, Component> = new Map();
    private materialsRepo: MaterialsRepository;

    constructor() {
        this.materialsRepo = new MaterialsRepository();
        this.initializeComponents();
    }

    /**
     * Initialize the repository with default components
     */
    private initializeComponents(): void {
        this.initializeBlockComponents();
        this.initializeHeadComponents();
        this.initializeCrankshaftComponents();
        this.initializeConnectingRodComponents();
        this.initializePistonComponents();
        this.initializeValvetrainComponents();
        this.initializeInductionComponents();
        this.initializeFuelSystemComponents();
        this.initializeExhaustComponents();
    }

    /**
     * Initialize block components
     */
    private initializeBlockComponents(): void {
        // Example inline-4 cast iron block
        const inlineFourBlock: BlockComponent = {
            id: 'inline_4_cast_iron',
            name: 'Inline-4 Cast Iron Block',
            weight: 85.5,
            material: BlockMaterial.CAST_IRON,
            manufacturingCost: 420,
            retailCost: 1200,
            durability: 90,
            performance: 70,
            noiseFactor: 60,
            thermalEfficiency: 75,
            flowEfficiency: 80,
            compatibility: ['inline_4_head_cast_iron', 'inline_4_head_aluminum'],
            manufacturingDifficulty: 60,
            maintenanceInterval: 10000,
            failureRate: 2,
            dimensions: {
                length: 560,
                width: 420,
                height: 220
            },
            thermalProperties: {
                heatGeneration: 0.5,
                heatDissipation: 12,
                operatingTemp: 90,
                maxTemp: 150
            },
            cylinderCount: 4,
            cylinderBore: 86,
            deckHeight: 211,
            blockLength: 560,
            blockWidth: 420,
            blockHeight: 220,
            mainBearingCount: 5,
            mainBearingDiameter: 52,
            mainBearingWidth: 24,
            wallThickness: 6,
            deckThickness: 12,
            waterJacketType: 'full_jacket',
            oilGallerySize: 12,
            siamesedCylinders: true,
            openDeck: false,
            dryLinerCylinders: false,
            cylinderBoreSpacing: 105,
            mainCapType: '4-bolt'
        };
        
        this.components.set(inlineFourBlock.id, inlineFourBlock);
        
        // Example V8 aluminum block
        const v8AluminumBlock: BlockComponent = {
            id: 'v8_aluminum',
            name: 'V8 Aluminum Block',
            weight: 105,
            material: BlockMaterial.ALUMINUM,
            manufacturingCost: 980,
            retailCost: 2800,
            durability: 82,
            performance: 90,
            noiseFactor: 65,
            thermalEfficiency: 85,
            flowEfficiency: 88,
            compatibility: ['v8_head_aluminum'],
            manufacturingDifficulty: 75,
            maintenanceInterval: 8000,
            failureRate: 3,
            dimensions: {
                length: 620,
                width: 510,
                height: 260
            },
            thermalProperties: {
                heatGeneration: 0.6,
                heatDissipation: 18,
                operatingTemp: 92,
                maxTemp: 140
            },
            cylinderCount: 8,
            cylinderBore: 94,
            deckHeight: 228,
            blockLength: 620,
            blockWidth: 510,
            blockHeight: 260,
            mainBearingCount: 5,
            mainBearingDiameter: 63,
            mainBearingWidth: 28,
            wallThickness: 5.5,
            deckThickness: 14,
            waterJacketType: 'full_jacket',
            oilGallerySize: 14,
            cylinderBankAngle: 90,
            siamesedCylinders: false,
            openDeck: true,
            dryLinerCylinders: false,
            cylinderBoreSpacing: 112,
            mainCapType: '6-bolt',
            integrated: {
                oilPump: false,
                waterPump: false,
                balanceShafts: false
            }
        };
        
        this.components.set(v8AluminumBlock.id, v8AluminumBlock);
    }

    /**
     * Initialize cylinder head components
     */
    private initializeHeadComponents(): void {
        // Example inline-4 aluminum head
        const inlineFourHead: HeadComponent = {
            id: 'inline_4_head_aluminum',
            name: 'DOHC Inline-4 Aluminum Head',
            weight: 24.5,
            material: HeadMaterial.ALUMINUM,
            manufacturingCost: 580,
            retailCost: 1650,
            durability: 85,
            performance: 88,
            noiseFactor: 55,
            thermalEfficiency: 88,
            flowEfficiency: 92,
            compatibility: ['inline_4_cast_iron', 'inline_4_aluminum'],
            manufacturingDifficulty: 72,
            maintenanceInterval: 5000,
            failureRate: 2,
            dimensions: {
                length: 560,
                width: 220,
                height: 120
            },
            thermalProperties: {
                heatGeneration: 0.7,
                heatDissipation: 22,
                operatingTemp: 88,
                maxTemp: 130
            },
            combustionChamberVolume: 48,
            portFlowRating: {
                intake: 240,
                exhaust: 180
            },
            valvesPerCylinder: {
                intake: 2,
                exhaust: 2
            },
            valveDiameter: {
                intake: 35,
                exhaust: 30
            },
            valveAngle: 23,
            compressionHeight: 9.2,
            portType: {
                intake: 'high_velocity',
                exhaust: 'tuned'
            },
            chamberDesign: 'pentroof',
            squishArea: 15,
            domeVolume: 0,
            sparkPlugThreadSize: 'M14x1.25',
            sparkPlugCount: 4,
            valveCoverMounting: 'perimeter_bolt',
            coolingPassageSize: 82
        };
        
        this.components.set(inlineFourHead.id, inlineFourHead);
    }

    /**
     * Gets a component by ID
     */
    public getComponent(id: string): Component | undefined {
        return this.components.get(id);
    }

    /**
     * Gets all components
     */
    public getAllComponents(): Component[] {
        return Array.from(this.components.values());
    }

    /**
     * Gets components by type
     */
    public getComponentsByType(type: string): Component[] {
        return Array.from(this.components.values()).filter(component => {
            if (type === 'block' && 'cylinderCount' in component) {
                return true;
            } else if (type === 'head' && 'combustionChamberVolume' in component) {
                return true;
            } else if (type === 'crankshaft' && 'stroke' in component) {
                return true;
            }
            // Add more type checks as needed
            return false;
        });
    }

    /**
     * Gets compatible components for a given component
     */
    public getCompatibleComponents(componentId: string): Component[] {
        const component = this.components.get(componentId);
        if (!component || !component.compatibility || component.compatibility.length === 0) {
            return [];
        }
        
        return Array.from(this.components.values()).filter(comp => 
            component.compatibility.includes(comp.id)
        );
    }

    // Placeholder methods for initializing other component types
    private initializeCrankshaftComponents(): void {
        // TODO: Implement crankshaft component initialization
    }

    private initializeConnectingRodComponents(): void {
        // TODO: Implement connecting rod component initialization
    }

    private initializePistonComponents(): void {
        // TODO: Implement piston component initialization
    }

    private initializeValvetrainComponents(): void {
        // TODO: Implement valvetrain component initialization
    }

    private initializeInductionComponents(): void {
        // TODO: Implement induction component initialization
    }

    private initializeFuelSystemComponents(): void {
        // TODO: Implement fuel system component initialization
    }

    private initializeExhaustComponents(): void {
        // TODO: Implement exhaust component initialization
    }
} 