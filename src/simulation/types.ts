/**
 * Types specific to engine simulation functionality
 */

// Combustion properties for the engine
export interface CombustionProperties {
    theoreticalEfficiency: number;
    octaneRequirement: number;
    squishVelocity: number;
    fuelProperties: FuelProperties;
    combustionChamberVolume: number;
    burnDuration: number;
    flameSpeed: number;
    heatOfVaporization: number;
    energyDensity: number;
}

// Fuel-specific properties
export interface FuelProperties {
    energyDensity: number;     // MJ/kg
    octaneRating: number;
    density: number;           // kg/m³
    stoichiometricAFR: number;
    heatOfVaporization: number; // kJ/kg
    laminarFlameSpeed: number; // m/s
}

// Mechanical properties for simulation
export interface MechanicalProperties {
    reciprocatingMass: number;         // kg
    rotationalInertia: number;         // kg·m²
    pistonMass: number;                // kg
    rodMass: number;                   // kg
    frictionCoefficients: FrictionCoefficients;
    strokeToBore: number;
    rodToStroke: number;
    rodLength: number;                 // mm
    conrodMomentOfInertia: number;     // kg·m²
    pistonPinOffset: number;           // mm
    mainBearingDiameter: number;       // mm
    mainBearingCount: number;
    counterweightEffectiveness: number; // 0-1 scale
    mechanicalEfficiencyAtIdeal: number; // 0-1 scale
}

// Friction coefficients for different engine components
export interface FrictionCoefficients {
    pistonRing: number;
    pistonSkirt: number;
    mainBearing: number;
    rodBearing: number;
    valvetrain: number;
    pumping: number;
    accessories: number;
}

// Thermal properties for simulation
export interface ThermalProperties {
    blockConductivity: number;          // W/(m·K)
    blockExpansion: number;             // μm/(m·K)
    headConductivity: number;           // W/(m·K)
    coolantCapacity: number;            // L
    oilCapacity: number;                // L
    coolingSystemEfficiency: number;    // 0-1 scale
    baseHeatGeneration: number;         // W
    maxSafeTemperature: number;         // °C
    optimalOperatingTemperature: number; // °C
    thermalTimeConstant: number;        // seconds
    cylinderHeadGasketEfficiency: number; // 0-1 scale
    waterJacketVolume: number;          // L
    oilTemperatureOptimal: number;      // °C
    cylinderWallThickness: number;      // mm
    thermalExpansionClearances: {
        pistonToCylinder: number;       // mm
        valveToGuide: number;           // mm
    };
}

// Flow-related properties for simulation
export interface FlowProperties {
    intakeValveArea: number;            // mm²
    exhaustValveArea: number;           // mm²
    intakePortFlowCoefficient: number;  // 0-1 scale
    exhaustPortFlowCoefficient: number; // 0-1 scale
    intakeSystemFlowRate: number;       // kg/s
    exhaustSystemFlowRate: number;      // kg/s
    throttleResponseFactor: number;     // 0-1 scale
    exhaustBackPressure: number;        // kPa
    intakeManifoldEfficiency: number;   // 0-1 scale
    intakeRunnerLength: number;         // mm
    intakeRunnerDiameter: number;       // mm
    exhaustPrimaryLength: number;       // mm
    exhaustPrimaryDiameter: number;     // mm
    camTiming: {
        intakeDuration: number;         // degrees
        exhaustDuration: number;        // degrees
        intakeLift: number;             // mm
        exhaustLift: number;            // mm
        lobeSeparationAngle: number;    // degrees
    };
    vvtEffect: number;                  // 0-2 scale
    intakeTuningRPM: number;            // RPM
    exhaustTuningRPM: number;           // RPM
    overlapArea: number;                // mm²
    maxVolumetricEfficiency: number;    // 0-2 scale
}

// Working fluid properties for simulation
export interface WorkingFluidProperties {
    airDensity: number;                // kg/m³
    airSpecificHeatRatio: number;      // Gamma
    airSpecificHeatConstant: number;   // J/(kg·K)
    gasConstant: number;               // J/(kg·K)
    ambientTemperature: number;        // K
    ambientPressure: number;           // Pa
    machEffects: number[];            // Mach number effects on flow
}

// Cycle summary data for memory
export interface CycleSummary {
    rpm: number;
    load: number;
    power: number;
    torque: number;
    fuelConsumption: number;
    afr: number;
    manifoldPressure: number;
    peakCylinderPressure: number;
    volumetricEfficiency: number;
    exhaustTemp: number;
    timestamp: number;
}

// Result of a single simulation at specific RPM and load
export interface SimulationResult {
    power: number;                     // kW
    torque: number;                    // Nm
    volumetricEfficiency: number;      // 0-2 scale
    thermalEfficiency: number;         // 0-1 scale
    mechanicalEfficiency: number;      // 0-1 scale
    combustionEfficiency: number;      // 0-1 scale
    efficiency: number;                // 0-100 percent
    specificFuelConsumption: number;   // g/kWh
    airMassFlow: number;               // kg/s
    fuelMassFlow: number;              // kg/s
    manifoldPressure: number;          // kPa
    afRatio: number;
    peakCylinderPressure: number;      // kPa
    temperature: {
        block: number;                 // °C
        head: number;                  // °C
        oil: number;                   // °C
        coolant: number;               // °C
        intake: number;                // °C
        exhaust: number;               // °C
    };
    pressure: {
        oil: number;                   // kPa
        manifold: number;              // kPa
        cylinder: number;              // kPa
        fuel: number;                  // kPa
        coolant: number;               // kPa
        exhaust: number;               // kPa
    };
    exhaustTemperature: number;        // °C
    noiseLevel: number;                // dB
    knockIntensity: number;            // 0-10 scale
    vibration: {
        amplitude: number;             // mm
        frequency: number;             // Hz
    };
    volEffLossFactor: number;          // 0-1 scale
    turbulenceFactor: number;          // 0-2 scale
} 