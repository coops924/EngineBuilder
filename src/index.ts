import './ui/styles.css'; // Import the main CSS file
import {
    EngineConfig,
    EngineLayout,
    ValveTrainType,
    InductionType,
    FuelSystemType,
    FuelType,
    BlockMaterial,
    HeadMaterial,
    CrankshaftMaterial,
    ConnectingRodMaterial,
    PistonMaterial,
    HeaderType,
    IntakeType,
    CatalyticConverterType,
    MufflerType,
    VVTType,
    VVLType,
    TuningConfig,
    OilingSystemType,
    CoolingSystemType,
    CombustionChamberType,
    IntercoolerType,
    WastegateType,
    TurboBearingType,
    PortType
} from './core/types';
import { ModernUIController } from './ui/ModernUIController';
import { EngineSimulator } from './simulation/EngineSimulator';
import { EngineRenderer } from './rendering/EngineRenderer';

// Default engine configuration
const defaultEngineConfig: EngineConfig = {
    name: 'Inline-4 DOHC',
    engineCode: 'I4D',
    displacement: 1998, // 2.0L
    bore: 86.0,
    stroke: 86.0,
    compressionRatio: 10.5,
    redline: 7000,
    layout: EngineLayout.INLINE,
    cylinderCount: 4,
    firingOrder: [1, 3, 4, 2],
    valveTrain: ValveTrainType.DOHC,
    vvt: VVTType.INTAKE_ONLY,
    vvl: VVLType.NONE,
    induction: InductionType.NATURALLY_ASPIRATED,
    fuelSystem: FuelSystemType.MULTI_POINT_INJECTION,
    fuelType: FuelType.PREMIUM_GASOLINE,
    valveCount: 16,  // 4 valves per cylinder
    inductionPressure: 1.0,  // 1.0 bar (atmospheric pressure) for NA engine
    blockConfig: {
        material: BlockMaterial.ALUMINUM,
        deckHeight: 211,
        siamesedCylinders: false,
        openDeck: false,
        cylinderBoreSpacing: 90.5,
        mainBearingCount: 5,
        oilingSystem: OilingSystemType.WET_SUMP,
        coolingSystem: CoolingSystemType.LIQUID
    },
    headConfig: {
        material: HeadMaterial.ALUMINUM,
        combustionChamberType: CombustionChamberType.PENTROOF,
        combustionChamberVolume: 48.5,
        valvesPerCylinder: 4,
        valveConfig: {
            intake: { count: 2, diameter: [34.0], angle: 20 },
            exhaust: { count: 2, diameter: [28.0], angle: 20 }
        },
        portConfig: {
            intake: {
                type: PortType.HIGH_FLOW,
                flowRating: 250
            },
            exhaust: {
                type: PortType.STANDARD,
                flowRating: 200
            }
        }
    },
    camConfig: {
        duration: { intake: 260, exhaust: 260 },
        lift: { intake: 10.0, exhaust: 9.8 },
        lobeSeparationAngle: 112,
        advanceTiming: 0,
    },
    inductionConfig: {
        intakeConfig: {
            type: IntakeType.PERFORMANCE,
            runnerLength: 180,
            runnerDiameter: 45,
            plenumVolume: 2500
        }
    },
    fuelSystemConfig: {
        injectorSize: 550,
        injectorCount: 4,
        fuelPressure: 350,
        fuelDeliveryType: 'returnless'
    },
    exhaustConfig: {
        headerType: HeaderType.TUBULAR,
        primaryTubeLength: 650,
        primaryTubeDiameter: 38,
        catalyticConverterType: CatalyticConverterType.THREE_WAY,
        mufflerType: MufflerType.PERFORMANCE,
        bypassValve: false
    },
    components: {},
    ignitionTiming: [[]], // Would be a 2D map
    afRatio: [[]], // Would be a 2D map
    weight: 145, // kg
    centerOfMass: {
        x: 0,
        y: 0,
        z: 0
    },
    momentOfInertia: 0.85,
    manufacturingCost: 3600,
    retailPrice: 5000,             // Retail price
    manufacturingTime: 12,         // Hours
    partCount: 320,                // Total parts
    assemblyComplexity: 65,         // 0-100 scale
    idleSpeed: 900, // Add default idle speed
    // Add required tuningConfig with default values
    tuningConfig: {
        targetAFR: 12.5, // Example target AFR for performance
        baseIgnitionTiming: 10, // Example base timing
        // Initialize maps as empty or with default maps if available
        // ignitionMap: simulator.createDefaultIgnitionMap(), // Example: requires simulator instance
        // boostMap: simulator.createDefaultBoostMap(),     // Example
        // vvtMap: simulator.createDefaultVvtMap()          // Example
        ignitionMap: undefined, // Set to undefined or a default map
        boostMap: undefined,
        vvtMap: undefined
    }
};

/**
 * Initialize the application
 */
function initApp() {
    // Create container for app
    const appContainer = document.createElement('div');
    appContainer.id = 'app-container';
    document.body.appendChild(appContainer);

    // Initialize the engine simulator (independent)
    const simulator = new EngineSimulator(defaultEngineConfig);
    
    // Initialize the UI controller FIRST to create the layout
    const uiController = new ModernUIController(defaultEngineConfig); 
    
    // NOW, initialize listeners, charts, and displays
    uiController.initializeUI();

    // Defer renderer initialization slightly to ensure DOM is ready
    setTimeout(() => {
        try {
            console.log("Initializing EngineRenderer...");
            const renderer = new EngineRenderer('engine-container', defaultEngineConfig);
            console.log("EngineRenderer initialized successfully.");
             // Optional: Pass renderer to UI Controller if needed later
             // uiController.setRenderer(renderer); 
        } catch (error) {
            console.error("Error initializing EngineRenderer:", error);
            // Optionally display an error message to the user in the UI
        }
    }, 0); // Delay of 0 ms pushes execution to end of event loop
    
    // Log that base initialization is complete (Renderer will log separately)
    console.log('Advanced Engine Designer base initialization complete');
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', initApp); 