// Material properties with expanded thermal and physical characteristics
export interface Material {
    id: string;
    name: string;
    density: number;            // kg/m³
    thermalConductivity: number; // W/(m·K)
    thermalExpansion: number;    // μm/(m·K) 
    tensileStrength: number;     // MPa
    yieldStrength: number;       // MPa
    fatigueStrength: number;     // MPa
    elasticModulus: number;      // GPa
    poissonsRatio: number;       // Dimensionless
    hardness: number;            // Brinell hardness
    castability: number;         // 0-100 scale
    machinability: number;       // 0-100 scale
    costPerKg: number;           // Cost per kilogram
    maxTemperature: number;      // Maximum operating temperature in °C
    corrosionResistance: number; // 0-100 scale
    thermalCapacity: number;     // J/(kg·K)
    surfaceFinish: number;       // μm Ra (roughness)
    recyclability: number;       // 0-100 scale
}

// Use MaterialType to allow either Material interface or enum values
export type MaterialType = Material | BlockMaterial | HeadMaterial | CrankshaftMaterial | ConnectingRodMaterial | PistonMaterial;

// Expanded engine layouts
export enum EngineLayout {
    INLINE = 'inline',
    V15 = 'v15',
    V60 = 'v60',
    V90 = 'v90',
    BOXER = 'boxer',
    FLAT = 'flat',
    RADIAL = 'radial',
    ROTARY = 'rotary',
    W = 'w',
    H = 'h',
    U = 'u',
    SQUARE = 'square',
    X = 'x',
    OPPOSED_PISTON = 'opposed_piston',
    DELTA = 'delta',
    SWASHPLATE = 'swashplate'
}

// Block material options
export enum BlockMaterial {
    CAST_IRON = 'cast_iron',
    ALUMINUM = 'aluminum',
    ALUMINUM_SILICON = 'aluminum_silicon',
    COMPACTED_GRAPHITE_IRON = 'compacted_graphite_iron',
    MAGNESIUM_ALLOY = 'magnesium_alloy',
    BILLET_ALUMINUM = 'billet_aluminum'
}

// Head material options
export enum HeadMaterial {
    CAST_IRON = 'cast_iron',
    ALUMINUM = 'aluminum',
    ALUMINUM_SILICON = 'aluminum_silicon',
    BILLET_ALUMINUM = 'billet_aluminum'
}

// Crankshaft material options
export enum CrankshaftMaterial {
    CAST_IRON = 'cast_iron',
    FORGED_STEEL = 'forged_steel',
    BILLET_STEEL = 'billet_steel',
    CARBON_STEEL = 'carbon_steel',
    NITRIDED_STEEL = 'nitrided_steel'
}

// Connecting rod material options
export enum ConnectingRodMaterial {
    CAST_STEEL = 'cast_steel',
    HEAVY_DUTY_CAST = 'heavy_duty_cast',
    FORGED_H_BEAM = 'forged_h_beam',
    FORGED_I_BEAM = 'forged_i_beam',
    LIGHTWEIGHT_FORGED = 'lightweight_forged',
    TITANIUM = 'titanium',
    ALUMINUM = 'aluminum',
    CARBON_FIBER = 'carbon_fiber'
}

// Piston material options
export enum PistonMaterial {
    CAST_ALUMINUM = 'cast_aluminum',
    HYPEREUTECTIC_CAST = 'hypereutectic_cast',
    FORGED_ALUMINUM = 'forged_aluminum',
    LIGHTWEIGHT_FORGED = 'lightweight_forged',
    CERAMIC_COATED = 'ceramic_coated'
}

// Expanded valve train types
export enum ValveTrainType {
    PUSHROD = 'pushrod',
    OHV = 'ohv',
    SOHC = 'sohc',
    DOHC = 'dohc',
    DESMODROMIC = 'desmodromic',
    PNEUMATIC = 'pneumatic',
    CAM_IN_BLOCK = 'cam_in_block',
    MULTI_VALVE_SOHC = 'multi_valve_sohc',
    MULTI_VALVE_DOHC = 'multi_valve_dohc',
    VARIABLE_TIMING_SOHC = 'variable_timing_sohc',
    VARIABLE_TIMING_DOHC = 'variable_timing_dohc',
    VARIABLE_LIFT_SOHC = 'variable_lift_sohc',
    VARIABLE_LIFT_DOHC = 'variable_lift_dohc',
    FULL_VARIABLE_SOHC = 'full_variable_sohc',
    FULL_VARIABLE_DOHC = 'full_variable_dohc'
}

// VVT (Variable Valve Timing) types
export enum VVTType {
    NONE = 'none',
    INTAKE_ONLY = 'intake_only',
    EXHAUST_ONLY = 'exhaust_only',
    INTAKE_AND_EXHAUST = 'intake_and_exhaust',
    CONTINUOUS_INTAKE = 'continuous_intake',
    CONTINUOUS_EXHAUST = 'continuous_exhaust',
    CONTINUOUS_BOTH = 'continuous_both',
    CAM_PHASING = 'cam_phasing',
    VVTI = 'vvti',
    VTEC = 'vtec',
    VALVETRONIC = 'valvetronic',
    MULTIAIR = 'multiair'
}

// VVL (Variable Valve Lift) types
export enum VVLType {
    NONE = 'none',
    TWO_STAGE = 'two_stage',
    CONTINUOUS = 'continuous',
    ELECTRO_HYDRAULIC = 'electro_hydraulic',
    MECHANICAL = 'mechanical'
}

// Expanded induction types
export enum InductionType {
    NATURALLY_ASPIRATED = 'naturally_aspirated',
    SINGLE_TURBOCHARGER = 'single_turbocharger',
    TWIN_TURBOCHARGER = 'twin_turbocharger',
    TWIN_SCROLL_TURBO = 'twin_scroll_turbo',
    VARIABLE_GEOMETRY_TURBO = 'variable_geometry_turbo',
    SEQUENTIAL_TURBO = 'sequential_turbo',
    QUAD_TURBO = 'quad_turbo',
    ROOTS_SUPERCHARGER = 'roots_supercharger',
    TWIN_SCREW_SUPERCHARGER = 'twin_screw_supercharger',
    CENTRIFUGAL_SUPERCHARGER = 'centrifugal_supercharger',
    TWINCHARGER = 'twincharger',
    ELECTRIC_SUPERCHARGER = 'electric_supercharger',
    COMPOUND_CHARGING = 'compound_charging'
}

// Intercooler types
export enum IntercoolerType {
    NONE = 'none',
    AIR_TO_AIR = 'air_to_air',
    AIR_TO_WATER = 'air_to_water',
    WATER_INJECTION = 'water_injection',
    DUAL_STAGE = 'dual_stage',
    CHARGECOOLER = 'chargecooler'
}

// Wastegate types
export enum WastegateType {
    INTERNAL = 'internal',
    EXTERNAL = 'external',
    ELECTRONIC = 'electronic',
    VARIABLE_PRESSURE = 'variable_pressure'
}

// Turbo bearing types
export enum TurboBearingType {
    JOURNAL = 'journal',
    BALL_BEARING = 'ball_bearing',
    CERAMIC = 'ceramic',
    HYBRID = 'hybrid'
}

// Expanded fuel system types
export enum FuelSystemType {
    CARBURETOR_SINGLE = 'carburetor_single',
    CARBURETOR_TWIN = 'carburetor_twin',
    CARBURETOR_DCOE = 'carburetor_dcoe',
    CARBURETOR_QUAD = 'carburetor_quad',
    MECHANICAL_INJECTION = 'mechanical_injection',
    THROTTLE_BODY_INJECTION = 'throttle_body_injection',
    MULTI_POINT_INJECTION = 'multi_point_injection',
    SEQUENTIAL_INJECTION = 'sequential_injection',
    DIRECT_INJECTION = 'direct_injection',
    DUAL_INJECTION = 'dual_injection',
    PORT_AND_DIRECT_INJECTION = 'port_and_direct_injection'
}

// Expanded fuel types
export enum FuelType {
    REGULAR_GASOLINE = 'regular_gasoline',
    PREMIUM_GASOLINE = 'premium_gasoline',
    SUPER_GASOLINE = 'super_gasoline',
    ULTIMATE_GASOLINE = 'ultimate_gasoline',
    E10 = 'e10',
    E15 = 'e15',
    E85 = 'e85',
    E100 = 'e100',
    METHANOL = 'methanol',
    DIESEL = 'diesel',
    BIODIESEL = 'biodiesel',
    LPG = 'lpg',
    CNG = 'cng',
    HYDROGEN = 'hydrogen',
    KEROSENE = 'kerosene',
    RACING_FUEL = 'racing_fuel'
}

// Intake manifold types
export enum IntakeType {
    STANDARD = 'standard',
    PERFORMANCE = 'performance',
    RACE = 'race',
    VARIABLE_LENGTH = 'variable_length',
    INDIVIDUAL_THROTTLE_BODIES = 'individual_throttle_bodies',
    LONG_RUNNER = 'long_runner',
    SHORT_RUNNER = 'short_runner',
    TUNED = 'tuned',
    PLENUM = 'plenum'
}

// Exhaust header types
export enum HeaderType {
    CAST_LOG = 'cast_log',
    TUBULAR = 'tubular',
    LONG_TUBULAR = 'long_tubular',
    RACE_TUBULAR = 'race_tubular',
    SHORT_CAST = 'short_cast',
    TRI_Y = 'tri_y',
    EQUAL_LENGTH = 'equal_length',
    UNEQUAL_LENGTH = 'unequal_length',
    CERAMIC_COATED = 'ceramic_coated'
}

// Catalytic converter types
export enum CatalyticConverterType {
    NONE = 'none',
    TWO_WAY = 'two_way',
    THREE_WAY = 'three_way',
    HIGH_FLOW_THREE_WAY = 'high_flow_three_way',
    RACE_CAT = 'race_cat'
}

// Muffler types
export enum MufflerType {
    NONE = 'none',
    BAFFLED = 'baffled',
    STRAIGHT_THROUGH = 'straight_through',
    REVERSE_FLOW = 'reverse_flow',
    CHAMBERED = 'chambered',
    RESONATOR = 'resonator',
    PERFORMANCE = 'performance',
    TRACK_USE = 'track_use'
}

// --- NEW ENUMS --- 
export enum OilingSystemType {
    WET_SUMP = 'wet_sump',
    DRY_SUMP = 'dry_sump',
    SEMI_DRY_SUMP = 'semi_dry_sump' // Example additional type
}

export enum CoolingSystemType {
    LIQUID = 'liquid',
    AIR = 'air',
    OIL = 'oil' // Primarily oil-cooled (less common for whole engine)
}

export enum CombustionChamberType {
    PENTROOF = 'pentroof',
    HEMISPHERICAL = 'hemispherical',
    WEDGE = 'wedge',
    BOWL_IN_PISTON = 'bowl_in_piston'
}

export enum PortType {
    STANDARD = 'standard',
    HIGH_FLOW = 'high_flow',
    RACE = 'race',
    TUNED_LENGTH = 'tuned_length'
}

export interface ValveConfig {
    // ... existing code ...
}

export interface PortConfig {
    intake?: {
        type?: PortType;
        flowRating?: number;
        portVelocity?: number;
    };
    exhaust?: {
        type?: PortType;
        flowRating?: number;
        portVelocity?: number;
    };
}

export interface HeadConfig {
    // ... existing code ...
}

export interface CamshaftDurationConfig {
    intake?: number;
    exhaust?: number;
}

export interface CamshaftLiftConfig {
    intake?: number;
    exhaust?: number;
}

export interface CamConfig {
    duration?: CamshaftDurationConfig;
    lift?: CamshaftLiftConfig;
    lobeSeparationAngle?: number;
    advanceTiming: number;
}
// --- END NEW ENUMS --- 

// Expanded component interface with detailed properties
export interface Component {
    id: string;
    name: string;
    weight: number;
    material: MaterialType;
    manufacturingCost: number;
    retailCost: number;
    durability: number;           // 0-100 scale
    performance: number;          // 0-100 scale
    noiseFactor: number;          // 0-100 scale
    thermalEfficiency: number;    // 0-100 scale
    flowEfficiency: number;       // 0-100 scale
    reciprocatingMass?: number;   // For moving components
    rotationalInertia?: number;   // For rotating components
    surfaceArea?: number;         // For thermal components
    compatibility: string[];      // Array of compatible component IDs
    manufacturingDifficulty: number; // 0-100 scale
    maintenanceInterval: number;  // Hours of operation
    failureRate: number;          // 0-100 scale
    dimensions: {
        length: number;
        width: number;
        height: number;
    };
    thermalProperties: {
        heatGeneration: number;   // W/cm³
        heatDissipation: number;  // W/(cm²·K)
        operatingTemp: number;    // °C
        maxTemp: number;          // °C
    };
    manufacturingYear?: number;   // Year this component was available
    countryOfOrigin?: string;     // Country where it was manufactured
    certifications?: string[];    // Regulatory certifications
    installationPosition?: {      // 3D position data
        x: number;
        y: number;
        z: number;
        rotationX: number;
        rotationY: number;
        rotationZ: number;
    };
}

// Block component with specific properties
export interface BlockComponent extends Component {
    material: BlockMaterial;
    cylinderCount: number;
    cylinderBore: number;         // mm
    deckHeight: number;           // mm
    blockLength: number;          // mm
    blockWidth: number;           // mm
    blockHeight: number;          // mm
    mainBearingCount: number;
    mainBearingDiameter: number;  // mm
    mainBearingWidth: number;     // mm
    wallThickness: number;        // mm
    deckThickness: number;        // mm
    waterJacketType: string;
    oilGallerySize: number;       // mm
    cylinderBankAngle?: number;   // Degrees (for V, W engines)
    siamesedCylinders: boolean;
    openDeck: boolean;
    dryLinerCylinders: boolean;
    cylinderBoreSpacing: number;  // mm
    mainCapType: string;          // 2-bolt, 4-bolt, etc.
    integrated?: {
        oilPump: boolean;
        waterPump: boolean;
        balanceShafts: boolean;
    };
}

// Head component with specific properties
export interface HeadComponent extends Component {
    material: HeadMaterial;
    combustionChamberVolume: number;  // cc
    portFlowRating: {
        intake: number;           // CFM
        exhaust: number;          // CFM
    };
    valvesPerCylinder: {
        intake: number;
        exhaust: number;
    };
    valveDiameter: {
        intake: number;           // mm
        exhaust: number;          // mm
    };
    valveAngle: number;           // Degrees
    compressionHeight: number;    // mm
    portType: {
        intake: string;
        exhaust: string;
    };
    chamberDesign: string;
    squishArea: number;           // %
    domeVolume: number;           // cc
    sparkPlugThreadSize: string;
    sparkPlugCount: number;
    valveCoverMounting: string;
    coolingPassageSize: number;   // 0-100 scale
}

// Crankshaft component with specific properties
export interface CrankshaftComponent extends Component {
    material: CrankshaftMaterial;
    stroke: number;               // mm
    counterweightConfiguration: string;
    journalDiameter: {
        main: number;             // mm
        rod: number;              // mm
    };
    journalWidth: {
        main: number;             // mm
        rod: number;              // mm
    };
    balancePercentage: number;    // %
    strokeRatio: number;          // Stroke/Bore ratio
    overlapAngle: number;         // Degrees
    torsionalDamping: number;     // 0-100 scale
    hardened: boolean;
    nitrided: boolean;
    shotPeened: boolean;
    oilHoleSize: number;          // mm
    filletRadius: number;         // mm
}

// Connecting rod component with specific properties
export interface ConnectingRodComponent extends Component {
    material: ConnectingRodMaterial;
    length: number;               // mm
    beamDesign: string;           // H-beam, I-beam, etc.
    bigEndDiameter: number;       // mm
    smallEndDiameter: number;     // mm
    beamWidth: number;            // mm
    beamHeight: number;           // mm
    compressionHeight: number;    // mm
    conrodRatio: number;          // Length/Stroke ratio
    capBoltGrade: string;
    oilDrillings: boolean;
    shotPeened: boolean;
    polished: boolean;
    rifledrilled: boolean;
    balancingMethod: string;
}

// Piston component with specific properties
export interface PistonComponent extends Component {
    material: PistonMaterial;
    diameter: number;             // mm
    compressionHeight: number;    // mm
    ringConfiguration: string;    // Number and type of rings
    ringMaterial: string[];
    skirtDesign: string;
    domeVolume: number;           // cc
    pinBoreDiameter: number;      // mm
    reliefCutouts: boolean;
    coated: {
        crown: boolean;
        skirt: boolean;
    };
    forgingDirection: string;
    ringLandWidth: number[];      // mm
    compressionRatio: number;     // When paired with specified head
    pistonToWall: number;         // Clearance in mm
    pistonPinOffset: number;      // mm
}

// Valvetrain components with detailed properties
export interface ValvetrainComponent extends Component {
    type: ValveTrainType;
    vvtSystem: VVTType;
    vvlSystem: VVLType;
    valveSprings: {
        material: string;
        springRate: number;       // N/mm
        dampingFactor: number;    // 0-100 scale
    };
    camshaft: {
        material: string;
        profile: string;
        duration: {               // Degrees
            intake: number;
            exhaust: number;
        };
        lift: {                   // mm
            intake: number;
            exhaust: number;
        };
        lobeSeparationAngle: number; // Degrees
        centerline: {             // Degrees ATDC
            intake: number;
            exhaust: number;
        };
        advanceMechanism?: string;
    };
    valveActuation: string;       // Direct, roller, etc.
    valveKeepers: string;
    valveRetainers: string;
    valveGuides: string;
    valveSeats: string;
    pushrodLength?: number;       // mm (for pushrod engines)
    pushrods?: {
        material: string;
        diameter: number;         // mm
        wallThickness: number;    // mm
    };
    rockerArms?: {
        material: string;
        ratio: number;
        type: string;             // Stamped, roller, etc.
    };
    lifters: {
        type: string;             // Hydraulic, solid, roller, etc.
        material: string;
        diameter: number;         // mm
    };
    variableTimingRange?: {       // Degrees
        intake: number;
        exhaust: number;
    };
    variableLiftRange?: {         // mm
        intake: number;
        exhaust: number;
    };
}

// Induction components with detailed properties
export interface InductionComponent extends Component {
    type: InductionType;
    turbocharger?: {
        compressorSize: number;   // mm
        turbineSize: number;      // mm
        arRatio: number;         // Area/Radius ratio
        boostPressure: number;    // Bar
        wastegate: WastegateType;
        bearingType: TurboBearingType;
        trimSpecification: {
            compressor: number;   // %
            turbine: number;      // %
        };
        material: {
            compressorWheel: string;
            turbineWheel: string;
            housing: string;
        };
        lagFactor: number;        // 0-100 scale
        efficiencyMap: number[][]; // RPM vs. pressure efficiency data
        maxBoostPressure: number; // Bar
        maxRPM: number;           // RPM
        chargingEfficiency: number; // 0-100 scale
    };
    supercharger?: {
        type: string;             // Roots, twin-screw, centrifugal
        displacement: number;     // cc
        maxBoost: number;         // Bar
        pulleyRatio: number;
        maxRPM: number;           // RPM
        material: string;
        efficiencyMap: number[][]; // RPM vs. pressure efficiency data
        parasticLoss: number;     // Power loss in kW
    };
    intercooler?: {
        type: IntercoolerType;
        effectiveness: number;    // 0-100 scale
        pressureDrop: number;     // kPa
        volume: number;           // L
        flowRate: number;         // kg/s
        coolingCapacity: number;  // kW
        surfaceArea: number;      // cm²
    };
    throttleBody?: {
        diameter: number;         // mm
        type: string;             // Mechanical, electronic, etc.
        boostReference?: boolean; // For turbocharged engines
        numberSensors: number;    // Number of position sensors
    };
    intakeManifold: {
        type: IntakeType;
        volumeSize: number;       // L
        runnerLength: number;     // mm
        runnerDiameter: number;   // mm
        crossSectionalArea: number; // cm²
        plenumVolume: number;     // cc
        material: string;
        resonanceRPM: number;     // RPM
        flowEfficiency: number;   // 0-100 scale
        velocityStack?: boolean;
        variableGeometry?: boolean;
    };
    airFilter: {
        type: string;             // Panel, cone, etc.
        flowRate: number;         // CFM
        filtrationEfficiency: number; // 0-100 scale
        restrictionLevel: number; // 0-100 scale
    };
}

// Fuel system components with detailed properties
export interface FuelSystemComponent extends Component {
    type: FuelSystemType;
    fuelType: FuelType;
    injectors?: {
        flowRate: number;         // cc/min
        count: number;
        impedance: number;        // Ohms
        sprayPattern: string;
        dynamicRange: number;     // Ratio between min and max flow
        deadTime: number;         // ms
        voltage: number;          // V
    };
    fuelPump: {
        flowRate: number;         // L/h
        pressure: number;         // kPa
        type: string;             // In-tank, inline, etc.
        regulatorType: string;    // Fixed, variable, returnless
    };
    carburetor?: {
        venturies: number;
        size: number;             // mm
        type: string;             // Fixed jet, variable jet, etc.
        acceleratorPump?: boolean;
        powerValve?: boolean;
    };
    fuelRail?: {
        material: string;
        volume: number;           // cc
        pressure: number;         // kPa
    };
    fuelLines: {
        material: string;
        diameter: number;         // mm
        returnStyle: boolean;     // Return vs returnless
    };
    engineManagement: {
        type: string;             // ECU, carb, mechanical, etc.
        features: string[];       // Knock detection, lambda, etc.
        sensors: string[];        // MAP, MAF, O2, etc.
        programmable: boolean;
        closedLoop: boolean;
        dataLogging: boolean;
        maximumRPM: number;       // RPM
    };
    airFuelRatio: {
        idle: number;
        cruise: number;
        wideOpenThrottle: number;
        coldStart: number;
        accelerationEnrichment: number;
    };
    ignitionTiming: {
        base: number;             // Degrees BTDC
        maximumAdvance: number;   // Degrees
        knockRetard: number;      // Degrees per knock event
        curve: number[][];        // RPM vs. advance (degrees)
    };
}

// Exhaust system components with detailed properties
export interface ExhaustComponent extends Component {
    headers: {
        type: HeaderType;
        pipeLength: number;       // mm
        pipeDiameter: number;     // mm
        collecterDiameter: number; // mm
        materialThickness: number; // mm
        primaryTubeCount: number;
        equalLength: boolean;
        tuningFrequency: number;  // Hz
        heatWrapped: boolean;
        mergeCollector?: boolean;
        stepHeaders?: boolean;
    };
    catalyticConverter?: {
        type: CatalyticConverterType;
        cellDensity: number;      // cells per inch²
        flowRate: number;         // CFM
        backPressure: number;     // kPa
        conversionEfficiency: {
            CO: number;           // %
            HC: number;           // %
            NOx: number;          // %
        };
        heatupTime: number;       // seconds
    };
    muffler: {
        type: MufflerType;
        volume: number;           // L
        inletDiameter: number;    // mm
        outletDiameter: number;   // mm
        flowRate: number;         // CFM
        soundReduction: number;   // dB
        backPressure: number;     // kPa
        chambersCount?: number;
        resonanceFrequency: number; // Hz
    };
    exhaustPipe: {
        diameter: number;         // mm
        material: string;
        wallThickness: number;    // mm
        bendRadius: number;       // mm
        length: number;           // mm
    };
    bypassValve?: {
        type: string;
        activationType: string;   // Vacuum, electronic, manual
        triggerPoint: number;     // RPM or kPa
        diameterReduction: number; // %
    };
    oxygenSensors: {
        count: number;
        type: string;             // Narrowband, wideband
        locations: string[];
        heatedSensor: boolean;
    };
}

// Engine performance metrics with detailed characteristics
export interface PerformanceMetrics {
    // Power and torque curves
    power: number[];                 // Power at each RPM point (kW)
    torque: number[];                // Torque at each RPM point (Nm)
    powerCurve: number[];            // Detailed power curve with interpolation
    torqueCurve: number[];           // Detailed torque curve with interpolation
    
    // Efficiency metrics
    efficiency: number[];            // Thermal efficiency at each RPM point (%)
    volumetricEfficiency: number[];  // Volumetric efficiency at each RPM point (%)
    brakeSpecificFuelConsumption: number[]; // BSFC at each RPM point (g/kWh)
    
    // Emissions data
    emissions: {
        co2: number[];              // CO2 emissions at each RPM point (g/km)
        nox: number[];              // NOx emissions at each RPM point (g/km)
        co: number[];               // CO emissions at each RPM point (g/km)
        hc: number[];               // Hydrocarbon emissions at each RPM point (g/km)
        particulates?: number[];     // Particulate emissions (g/km, for diesel)
    };
    
    // Temperature data
    temperatures: {
        exhaust: number[];          // Exhaust temperature at each RPM point (°C)
        oil: number[];              // Oil temperature at each RPM point (°C)
        coolant: number[];          // Coolant temperature at each RPM point (°C)
        cylinder: number[];         // Cylinder temperature at each RPM point (°C)
        intake: number[];           // Intake temperature at each RPM point (°C)
    };
    
    // Pressure data
    pressures: {
        intake: number[];           // Intake manifold pressure at each RPM point (kPa)
        exhaust: number[];          // Exhaust pressure at each RPM point (kPa)
        oil: number[];              // Oil pressure at each RPM point (kPa)
        cylinder: number[];         // Cylinder pressure at each RPM point (kPa)
        fuel: number[];             // Fuel pressure at each RPM point (kPa)
    };
    
    // Maximum values
    maxPower: number;               // Maximum power output (kW)
    maxTorque: number;              // Maximum torque output (Nm)
    maxPowerRPM: number;            // RPM at maximum power
    maxTorqueRPM: number;           // RPM at maximum torque
    
    // Engine characteristics
    idleSpeed: number;              // Idle RPM
    redline: number;                // Engine redline RPM
    compressionRatio: number;       // Actual compression ratio
    
    // Efficiency metrics
    thermalEfficiency: number;      // Maximum thermal efficiency (%)
    mechanicalEfficiency: number;   // Maximum mechanical efficiency (%)
    volumetricEfficiencyPeak: number; // Maximum volumetric efficiency (%)
    combustionEfficiency: number;   // Maximum combustion efficiency (%)
    
    // Fuel consumption
    idleFuelConsumption: number;    // Idle fuel consumption (L/h)
    fuelConsumptionMap: number[];   // Fuel consumption at each RPM point (L/h)
    
    // Mean effective pressures
    bmep: number[];                // Brake mean effective pressure (kPa)
    fmep: number[];                // Friction mean effective pressure (kPa)
    imep: number[];                // Indicated mean effective pressure (kPa)
    pmep: number[];                // Pumping mean effective pressure (kPa)
    
    // Heat and thermal characteristics
    heatGeneration: number[];       // Heat generation at each RPM point (kW)
    thermalLoadDistribution: number[][]; // 2D array of thermal load across engine
    coolingSystemEfficiency: number; // Cooling system efficiency (%)
    
    // Mechanical characteristics
    pistonSpeed: number[];         // Mean piston speed at each RPM (m/s)
    pistonAcceleration: number[];  // Maximum piston acceleration (m/s²)
    valveAcceleration: number[];   // Maximum valve acceleration (m/s²)
    
    // Flow characteristics
    intakeFlowRate: number[];      // Intake air flow rate (kg/s)
    exhaustFlowRate: number[];     // Exhaust gas flow rate (kg/s)
    
    // Vibration and NVH
    vibrationAmplitude: number[];  // Vibration amplitude at each RPM (mm)
    vibrationFrequency: number[];  // Vibration frequency at each RPM (Hz)
    noiseLevel: number[];          // Noise level at each RPM (dB)
    
    // Performance metrics
    specificPower: number;         // Power per liter (kW/L)
    specificTorque: number;        // Torque per liter (Nm/L)
    powerToWeight: number;         // Power to weight ratio (kW/kg)
    torqueToWeight: number;        // Torque to weight ratio (Nm/kg)
    
    // Reliability and durability
    reliability: number;           // Reliability score (0-100)
    durability: number;            // Durability score (0-100)
    wearRate: number[];           // Component wear rate at each RPM
    
    // Manufacturing and cost
    manufacturingCost: number;     // Cost to manufacture (currency)
    operatingCost: number;         // Cost per hour of operation
    maintenanceInterval: number;   // Hours between maintenance
    
    // Additional characteristics
    turboLag?: number;            // Turbo lag time (ms, if applicable)
    boostPressure?: number[];     // Boost pressure curve (if applicable)
    knockThreshold: number[];     // Knock threshold at each RPM
    octaneRequirement: number;    // Minimum octane requirement
}

// Test metrics and results
export interface TestResult {
    testType: string;
    timestamp: number;
    duration: number;
    peakPower: number;
    peakTorque: number;
    peakPowerRPM: number;
    peakTorqueRPM: number;
    powerband: [number, number];
    torqueCurveShape: string;
    averageFuelConsumption: number;
    maxTemperature: number;
    maxPressure: number;
    maxVibration: number;
    failures: string[];
    temperatureProfile: {
        block: number[];
        head: number[];
        exhaust: number[];
        intake: number[];
        oil: number[];
        coolant: number[];
    };
    notes: string;
    testStatus: string;
    testConditions: {
        ambientTemperature: number;
        humidity: number;
        pressure: number;
    };
}

// Complete engine configuration with all components and settings
export interface EngineConfig {
    name: string;
    engineCode: string;
    manufacturer?: string;
    productionYear?: number;
    engineFamily?: string;
    
    // Core dimensions
    displacement: number;            // cc
    bore: number;                    // mm
    stroke: number;                  // mm
    compressionRatio: number;
    redline: number;                 // RPM
    
    // Configuration
    layout: EngineLayout;
    cylinderCount: number;
    firingOrder: number[];
    cylinderBankAngle?: number;      // Make optional: Degrees (angle implied by V15/V60/V90 layout)
    
    // Block and core
    blockConfig: {
        material: BlockMaterial;
        deckHeight: number;          // mm
        siamesedCylinders: boolean;
        openDeck: boolean;
        cylinderBoreSpacing: number; // mm
        mainBearingCount: number;
        oilingSystem: OilingSystemType;
        coolingSystem: CoolingSystemType;
    };
    
    // Head and valvetrain
    headConfig: {
        material: HeadMaterial;
        combustionChamberType: CombustionChamberType;
        combustionChamberVolume?: number; // cc
        valvesPerCylinder: number;   // Total valves per cylinder
        valveConfig: {
            intake: {
                count: number;
                diameter: number[];    // mm (array for different valve sizes)
                angle: number;         // degrees
            };
            exhaust: {
                count: number;
                diameter: number[];    // mm
                angle: number;         // degrees
            };
        };
        portConfig: {
            intake: {
                type: PortType;
                flowRating: number;    // CFM
            };
            exhaust: {
                type: PortType;
                flowRating: number;    // CFM
            };
        };
    };
    
    // Valvetrain
    valveTrain: ValveTrainType;
    vvt: VVTType;
    vvl: VVLType;
    
    // Camshaft configuration
    camConfig?: {
        duration: {                  // Degrees
            intake: number;
            exhaust: number;
        };
        lift: {                      // mm
            intake: number;
            exhaust: number;
        };
        lobeSeparationAngle: number; // Degrees
        advanceTiming: number;       // Degrees
        vvt?: boolean;               // Add optional boolean flag for VVT presence
    };
    
    // Induction
    induction: InductionType;
    inductionConfig: {
        boostPressure?: number;      // Bar (for forced induction)
        intercoolerType?: IntercoolerType;
        wastegateType?: WastegateType;
        turboBearingType?: TurboBearingType;
        
        // For turbochargers
        turboConfig?: {
            compressorSize: number;  // mm
            turbineSize: number;     // mm
            arRatio: number;
            boostThreshold: number;  // RPM
        };
        
        // For superchargers
        superchargerConfig?: {
            type: string;            // Roots, Twin-screw, etc.
            displacement: number;    // cc
            pulleyRatio: number;
        };
        
        // Intake configuration
        intakeConfig: {
            type: IntakeType;
            runnerLength: number;    // mm
            runnerDiameter: number;  // mm
            plenumVolume: number;    // cc
        };
    };
    
    // Fuel system
    fuelSystem: FuelSystemType;
    fuelType: FuelType;
    fuelSystemConfig: {
        injectorSize?: number;       // cc/min
        injectorCount?: number;
        fuelPressure: number;        // kPa
        fuelDeliveryType: string;    // Return, returnless, etc.
    };
    
    // Exhaust system
    exhaustConfig: {
        headerType: HeaderType;
        primaryTubeLength: number;   // mm
        primaryTubeDiameter: number; // mm
        catalyticConverterType: CatalyticConverterType;
        mufflerType: MufflerType;
        bypassValve: boolean;
    };
    
    // Cooling system configuration
    coolingSystemConfig?: {
        radiatorSize: number; // Relative size factor (e.g., 1.0 = standard)
        fanType: 'none' | 'clutch' | 'electric';
    };

    // Oil system configuration
    oilSystemConfig?: {
        oilCooler: boolean;
        oilPanCapacity: number; // Liters
    };

    // Additional properties
    valveCount: number;              // Total number of valves
    inductionPressure: number;       // Bar (for forced induction)
    components: Record<string, any>; // Additional component configurations
    ignitionTiming: number[][];      // 2D map of ignition timing
    afRatio: number[][];            // 2D map of air-fuel ratios
    weight: number;                  // kg
    centerOfMass: {
        x: number;
        y: number;
        z: number;
    };
    momentOfInertia: number;
    manufacturingCost: number;
    retailPrice: number;             // Retail price
    manufacturingTime: number;       // Hours
    partCount: number;               // Total parts
    assemblyComplexity: number;      // 0-100 scale
    tuningConfig: TuningConfig;
    idleSpeed?: number;             // Add optional idle speed RPM
}

// Helper type for a 2D tuning map with axes
export interface TuningMap<T> {
    rpmAxis: number[];  // RPM values for the map rows/columns
    loadAxis: number[]; // Load values (e.g., 0-100%) for the map rows/columns
    values: T[][];      // 2D array of map values (e.g., timing degrees, boost pressure)
}

// Configuration for engine tuning parameters
export interface TuningConfig {
    targetAFR: number;            // Target Air-Fuel Ratio (e.g., 14.7 for stoichiometric gasoline)
    baseIgnitionTiming: number;   // Base timing advance (°BTDC at idle/low load)
    ignitionMap?: TuningMap<number>; // Add optional ignition map
    boostMap?: TuningMap<number>;        // RPM vs Load vs Target Boost (Bar, if applicable)
    vvtMap?: TuningMap<number>;          // Add generic VVT map (can be used for intake/exhaust based on vvt config)
    // Remove or keep specific intake/exhaust maps if needed
    // vvtMapIntake?: TuningMap<number>;    
    // vvtMapExhaust?: TuningMap<number>;   
}

// Engine state during simulation
export interface EngineState {
    rpm: number;
    load: number;                    // 0-100%
    throttlePosition: number;        // 0-100%
    temperature: {
        block: number;               // °C
        head: number;                // °C
        oil: number;                 // °C
        coolant: number;             // °C
        intake: number;              // °C
        exhaust: number;             // °C
    };
    pressure: {
        oil: number;                 // kPa
        manifold: number;            // kPa
        cylinderPeak: number;        // kPa
        fuel: number;                // kPa
        coolant: number;             // kPa
        exhaust: number;             // kPa
    };
    flow: {
        air: number;                 // kg/s
        fuel: number;                // kg/s
        coolant: number;             // L/min
        oil: number;                 // L/min
        exhaust: number;             // kg/s
    };
    combustion: {
        afr: number;                 // Air-fuel ratio
        ignitionTiming: number;      // Degrees BTDC
        cylinderPressureCurve: number[]; // kPa throughout combustion cycle
        knock: number;               // 0-100 scale
        misfires: number;            // Count
        volumetricEfficiency: number; // %
        combustionEfficiency: number; // %
    };
    vibration: {
        amplitude: number;           // mm
        frequency: number;           // Hz
    };
    electrical: {
        voltage: number;             // V
        alternatorOutput: number;    // A
        ignitionVoltage: number;     // kV
    };
    running: boolean;
    faults: string[];
    warning: string | null;
    failure: string | null;
    soundFrequencies: number[];      // Hz at current RPM
    soundAmplitudes: number[];       // dB at current RPM
    instantaneousFuelConsumption: number; // g/s
    instantaneousPower: number;      // kW
    instantaneousTorque: number;     // Nm
}

// Utility type for deep partial updates
export type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
}; 