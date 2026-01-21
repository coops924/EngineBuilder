import { 
    EngineConfig, 
    PerformanceMetrics, 
    TestResult, 
    EngineState,
    InductionType,
    FuelSystemType,
    FuelType,
    ValveTrainType,
    EngineLayout,
    BlockMaterial, 
    HeadMaterial,
    TuningMap
} from '../core/types';
import { MaterialsRepository } from '../core/MaterialsRepository';

/**
 * Engine simulator class for calculating engine performance
 */
export class EngineSimulator {
    private config: EngineConfig;
    private materialsRepo: MaterialsRepository;
    private rpmValues: number[] = [];
    private isRunningTest: boolean = false;
    private currentTestResult: TestResult = this.initializeTestResult();
    private lastSimulatedPerformance: PerformanceMetrics | null = null;
    private state: EngineState = this.initializeEngineState();
    
    constructor(config: EngineConfig) {
        this.config = config;
        this.materialsRepo = new MaterialsRepository();
        this.initializeRPMValues();
        this.state = this.initializeEngineState();
        this.currentTestResult = this.initializeTestResult();
        this.lastSimulatedPerformance = this.initializePerformanceMetrics();
    }
    
    /**
     * Initializes the RPM test points array
     */
    private initializeRPMValues(): void {
        // Ensure config exists before accessing redline
        if (!this.config) return; 
        const minRPM = 1000;
        const step = 250;
        // Clear existing values first
        this.rpmValues = []; 
        for (let rpm = minRPM; rpm <= this.config.redline; rpm += step) {
            this.rpmValues.push(rpm);
        }
        // Ensure at least one value if redline is low
        if (this.rpmValues.length === 0) {
            this.rpmValues.push(minRPM);
        }
    }
    
    /**
     * Updates the engine configuration
     */
    public updateConfig(config: EngineConfig): void {
        this.config = config;
        // Reset RPM values if redline has changed
        if (this.rpmValues[this.rpmValues.length - 1] !== this.config.redline) {
            this.rpmValues = [];
            this.initializeRPMValues();
        }
        // Clear cached performance
        this.lastSimulatedPerformance = null;
    }
    
    /**
     * Simulates engine performance and returns metrics
     */
    public simulatePerformance(): PerformanceMetrics {
        // Return cached results if available
        if (this.lastSimulatedPerformance) {
            return this.lastSimulatedPerformance;
        }

        // Initialize arrays for all RPM-dependent metrics
        const rpmCount = this.rpmValues.length;
        const power: number[] = new Array(rpmCount).fill(0);
        const torque: number[] = new Array(rpmCount).fill(0);
        const powerCurve: number[] = new Array(rpmCount * 4).fill(0); // Higher resolution
        const torqueCurve: number[] = new Array(rpmCount * 4).fill(0); // Higher resolution
        
        // Calculate base power and torque curves
        for (let i = 0; i < rpmCount; i++) {
            const rpm = this.rpmValues[i];
            
            // Get Generated Tuning Values for this RPM/Load
            const load = 100;
            const timingAdvance = this.getGeneratedTiming(rpm, load);
            const targetBoostAbs = this.getGeneratedBoost(rpm, load);
            const intakeCamAdvance = this.getGeneratedVvtAdvance(rpm, load);

            // Pass generated values to relevant calculations
            const currentVE = this.calculateVolumetricEfficiency(rpm, intakeCamAdvance);
            
            // Calculate theoretical torque based on displacement and volumetric efficiency
            const displacement = this.config.displacement / 1000; // Convert cc to liters
            const compressionRatio = this.config.compressionRatio;
            const cylinderCount = this.config.cylinderCount;
            
            // Theoretical factors
            const boreStrokeRatio = this.config.bore / this.config.stroke;
            const efficiencyFactor = 0.8 * (1 - 1 / Math.pow(compressionRatio, 0.4));
            
            // Baseline torque calculation
            let currentTorque = displacement * currentVE * efficiencyFactor * 120;
            
            // Apply cylinder count scaling
            currentTorque *= Math.pow(cylinderCount / 4, 0.9);
            
            // Apply bore-stroke ratio effects
            if (boreStrokeRatio > 1) {
                currentTorque *= 1 + 0.05 * (rpm / this.config.redline) * (boreStrokeRatio - 1);
            } else if (boreStrokeRatio < 1) {
                currentTorque *= 1 + 0.07 * (1 - rpm / this.config.redline) * (1 - boreStrokeRatio);
            }
            
            // Apply friction losses
            const frictionLoss = 0.1 + 0.2 * (rpm / this.config.redline);
            currentTorque *= (1 - frictionLoss);
            
            torque[i] = currentTorque;
            
            // Calculate power (P = T * ω)
            power[i] = currentTorque * rpm * Math.PI / 30 / 1000; // Result in kW
        }
        
        // Interpolate for higher resolution curves
        for (let i = 0; i < rpmCount - 1; i++) {
            const steps = 4;
            for (let j = 0; j < steps; j++) {
                const index = i * steps + j;
                const t = j / steps;
                powerCurve[index] = power[i] * (1 - t) + power[i + 1] * t;
                torqueCurve[index] = torque[i] * (1 - t) + torque[i + 1] * t;
            }
        }
        
        // Find peak values
        const maxPower = Math.max(...power);
        const maxTorque = Math.max(...torque);
        const maxPowerIndex = power.indexOf(maxPower);
        const maxTorqueIndex = torque.indexOf(maxTorque);
        
        // Calculate efficiency curves
        const efficiency = this.rpmValues.map(rpm => 
            0.33 + 0.02 * this.config.compressionRatio - 0.15 * (rpm / this.config.redline)
        ).map(eff => eff * 100);
        
        // Calculate volumetric efficiency array
        const volumetricEfficiency = this.rpmValues.map(rpm => this.calculateVolumetricEfficiency(rpm, 0) * 100);
        
        // Calculate BSFC (Brake Specific Fuel Consumption)
        const bsfc = this.rpmValues.map((rpm, i) => {
            const baseConsumption = 250; // Base BSFC in g/kWh
            const loadFactor = power[i] / maxPower;
            return baseConsumption * (1 + 0.2 * (1 - loadFactor));
        });
        
        // Calculate emissions
        const emissions = {
            co2: this.rpmValues.map((rpm, i) => 220 * (power[i] / maxPower)),
            nox: this.rpmValues.map((rpm, i) => 0.08 * (power[i] / maxPower) * (rpm / this.config.redline)),
            co: this.rpmValues.map((rpm, i) => 1.0 * (1 - power[i] / maxPower)),
            hc: this.rpmValues.map((rpm, i) => 0.1 * (1 - power[i] / maxPower)),
            particulates: this.config.fuelType === FuelType.DIESEL ? 
                this.rpmValues.map((rpm, i) => 0.005 * (power[i] / maxPower)) : undefined
        };
        
        // Calculate temperatures for each component
        const cylinderTemp = this.rpmValues.map((rpm, i) => 200 + 600 * (power[i] / maxPower));
        const blockTemp = cylinderTemp.map(t => t * 0.9);
        const headTemp = cylinderTemp.map(t => t * 0.85);
        const exhaustTemp = this.rpmValues.map((rpm, i) => 300 + 400 * (power[i] / maxPower));
        const intakeTemp = this.rpmValues.map((rpm, i) => 20 + 30 * (power[i] / maxPower));
        const oilTemp = this.rpmValues.map((rpm, i) => 80 + 40 * (power[i] / maxPower));
        const coolantTemp = this.rpmValues.map((rpm, i) => 85 + 15 * (power[i] / maxPower));

        // Create temperature profile matching the TestResult interface
        const temperatureProfile = {
            block: blockTemp,
            head: headTemp,
            exhaust: exhaustTemp,
            intake: intakeTemp,
            oil: oilTemp,
            coolant: coolantTemp
        };

        // Create temperatures object matching the PerformanceMetrics interface
        const temperatures = {
            exhaust: exhaustTemp,
            oil: oilTemp,
            coolant: coolantTemp,
            cylinder: cylinderTemp,
            intake: intakeTemp
        };
        
        // Calculate pressures (Use generated boost)
        const intakePressure = this.rpmValues.map((rpm, i) => {
            if (this.config.induction !== InductionType.NATURALLY_ASPIRATED) {
                const targetBoostAbs = this.getGeneratedBoost(rpm, 100);
                return targetBoostAbs * 101.325; 
            } else {
                return 101.325 * (this.config.inductionPressure || 1.0); 
            }
        });
        const exhaustPressure = this.rpmValues.map((rpm, i) => 105 + 30 * (power[i] / maxPower));
        const oilPressure = this.rpmValues.map(rpm => 300 + 200 * (rpm / this.config.redline));
        const fuelPressure = this.rpmValues.map(() => this.config.fuelSystemConfig.fuelPressure);

        const pressures = {
            intake: intakePressure,
            exhaust: exhaustPressure,
            oil: oilPressure,
            cylinder: this.rpmValues.map((rpm, i) => 
                this.config.compressionRatio * 101.325 * (1 + power[i] / maxPower)
            ),
            fuel: fuelPressure
        };
        
        // Calculate mean effective pressures
        const bmep = this.rpmValues.map((rpm, i) => torque[i] * 4 * Math.PI / (this.config.displacement / 1000));
        const fmep = this.rpmValues.map(rpm => 100 + 50 * (rpm / (this.config.redline || 1))); // Add check for redline being 0
        const imep = bmep.map((val, i) => val + fmep[i]);
        const pmep = this.rpmValues.map((rpm, i) => 10 + 5 * (power[i] / (maxPower || 1))); // Add check for maxPower being 0
        
        // Calculate mechanical characteristics
        const pistonSpeed = this.rpmValues.map(rpm => 
            (this.config.stroke / 1000) * (rpm / 30) * Math.PI
        );
        
        const pistonAcceleration = this.rpmValues.map(rpm => 
            Math.pow(rpm * Math.PI / 30, 2) * (this.config.stroke / 1000)
        );
        
        const valveAcceleration = this.rpmValues.map(rpm => 
            this.config.camConfig ? 
            Math.pow(rpm * Math.PI / 30, 2) * (this.config.camConfig.lift.intake / 1000) :
            0
        );
        
        // Create thermal load distribution (2D array)
        const thermalLoadDistribution: number[][] = [];
        for (let i = 0; i < rpmCount; i++) {
            thermalLoadDistribution.push([
                cylinderTemp[i],
                exhaustTemp[i],
                oilTemp[i],
                coolantTemp[i],
                intakeTemp[i]
            ]);
        }
        
        // Calculate combustion efficiency
        const combustionEfficiency = this.calculateCombustionEfficiency(
            this.rpmValues[maxPowerIndex] ?? 0,
            this.getGeneratedTiming(this.rpmValues[maxPowerIndex] ?? 0, 100),
            this.config.tuningConfig?.targetAFR || 14.7,
            this.config.fuelType,
            this.config.compressionRatio || 9.0
        );
        
        // Create complete performance metrics object
        const performance: PerformanceMetrics = {
            power,
            torque,
            powerCurve,
            torqueCurve,
            efficiency,
            volumetricEfficiency,
            brakeSpecificFuelConsumption: bsfc,
            emissions,
            temperatures,
            pressures,
            maxPower,
            maxTorque,
            maxPowerRPM: this.rpmValues[maxPowerIndex],
            maxTorqueRPM: this.rpmValues[maxTorqueIndex],
            idleSpeed: this.estimateIdleRPM(),
            redline: this.config.redline,
            compressionRatio: this.config.compressionRatio,
            thermalEfficiency: this.calculateThermalEfficiency(),
            mechanicalEfficiency: this.calculateMechanicalEfficiency(power, torque, fmep),
            volumetricEfficiencyPeak: Math.max(...volumetricEfficiency),
            combustionEfficiency: combustionEfficiency,
            idleFuelConsumption: this.calculateIdleFuelConsumption(),
            fuelConsumptionMap: bsfc.map((val, i) => val * power[i] / 3600), // Convert to L/h
            bmep,
            fmep,
            imep,
            pmep,
            heatGeneration: power.map(p => p * 2), // Approximate heat generation
            thermalLoadDistribution,
            coolingSystemEfficiency: this.calculateThermalEfficiency() * 0.6,
            pistonSpeed,
            pistonAcceleration,
            valveAcceleration,
            intakeFlowRate: volumetricEfficiency.map((ve, i) => 
                (this.config.displacement * this.rpmValues[i] * ve) / (120000 * 100)
            ),
            exhaustFlowRate: volumetricEfficiency.map((ve, i) => 
                (this.config.displacement * this.rpmValues[i] * ve * 1.05) / (120000 * 100)
            ),
            vibrationAmplitude: this.rpmValues.map(rpm => 
                0.1 + 0.4 * (rpm / this.config.redline)
            ),
            vibrationFrequency: this.rpmValues.map(rpm => rpm / 60 * this.config.cylinderCount),
            noiseLevel: this.rpmValues.map(rpm => 
                60 + 30 * (rpm / this.config.redline)
            ),
            specificPower: maxPower / (this.config.displacement / 1000),
            specificTorque: maxTorque / (this.config.displacement / 1000),
            powerToWeight: maxPower / this.config.weight,
            torqueToWeight: maxTorque / this.config.weight,
            reliability: this.calculateReliability(),
            durability: this.calculateDurability(),
            wearRate: this.rpmValues.map(rpm => 
                0.001 * Math.pow(rpm / this.config.redline, 1.5)
            ),
            manufacturingCost: this.config.manufacturingCost,
            operatingCost: this.config.manufacturingCost * 0.0001, // Simplified operating cost
            maintenanceInterval: 10000 - (this.config.redline / 100), // Higher redline = shorter interval
            turboLag: this.config.induction !== InductionType.NATURALLY_ASPIRATED ? 
                200 - (this.config.redline / 50) : undefined,
            boostPressure: (this.config.induction !== InductionType.NATURALLY_ASPIRATED) ? 
                this.rpmValues.map(rpm => this.getGeneratedBoost(rpm, 100)) : undefined,
            knockThreshold: this.rpmValues.map(rpm => 
                100 - (rpm / this.config.redline) * 20
            ),
            octaneRequirement: 87 + (this.config.compressionRatio - 9) * 4
        };
        
        // Cache the results
        this.lastSimulatedPerformance = performance;
        
        return performance;
    }
    
    /**
     * Calculates volumetric efficiency at a given RPM, considering engine configuration details and VVT.
     */
    private calculateVolumetricEfficiency(rpm: number, intakeCamAdvance: number): number {
        // Get relevant config values with defaults
        const redline = this.config.redline || 8000;
        const peakRPM = redline * 0.75;
        const width = redline * 0.5;
        
        // Base efficiency
        let baseVE = 0.85;
        
        // Adjust for RPM - bell curve
        const rpmFactor = Math.exp(-Math.pow(rpm - peakRPM, 2) / (2 * Math.pow(width, 2)));
        baseVE *= (0.8 + 0.4 * rpmFactor);
        
        // Adjust for intake design
        if (this.config.headConfig?.portConfig?.intake) {
            const intakeFlowRating = this.config.headConfig.portConfig.intake.flowRating;
            baseVE *= (0.9 + 0.2 * (intakeFlowRating / 250));
        }
        
        // Adjust for valve count
        const valvesPerCylinder = this.config.headConfig?.valvesPerCylinder || 2;
        if (valvesPerCylinder >= 4) {
            baseVE *= 1.1; // Better breathing with more valves
        } else if (valvesPerCylinder <= 2) {
            baseVE *= 0.9; // Restricted breathing with fewer valves
        }
        
        // Adjust for intake cam advance
        const runnerLength = this.config.inductionConfig?.intakeConfig?.runnerLength || 150; 
        const valveTrainType = this.config.valveTrain || ValveTrainType.SOHC;
        
        // 5. Runner Length Resonance Effect (Simplified)
        // This effect is not directly included in the original code or the new implementation
        // It's assumed to be handled by the baseVE calculation
        
        // --- VVT Modifier --- 
        // Simple effect: Advancing intake cam generally helps low/mid RPM VE, retarding helps high RPM
        // Optimal advance depends heavily on many factors, this is a placeholder.
        const optimalAdvanceLowRpm = 15; // Degrees advance good for low end
        const optimalAdvanceHighRpm = -5; // Slight retard good for high end
        // Linearly interpolate optimal advance based on RPM
        const optimalAdvance = optimalAdvanceLowRpm + (optimalAdvanceHighRpm - optimalAdvanceLowRpm) * (rpm / redline);
        const advanceDifference = Math.abs(intakeCamAdvance - optimalAdvance);
        // Apply penalty for being far from the (simplified) optimal advance for this RPM
        const vvtModifier = Math.max(0.8, 1 - (advanceDifference / 30)); // Penalty up to 20%
        baseVE *= vvtModifier;

        // Clamp final VE to a reasonable range (e.g., 50% to 125%)
        const finalVE = Math.max(0.5, Math.min(1.25, baseVE));
        
        return finalVE;
    }
    
    /**
     * Gets the array of RPM values used in simulation
     */
    public getRpmValues(): number[] {
        return [...this.rpmValues];
    }
    
    /**
     * Gets the current engine state
     */
    public getEngineState(): EngineState {
        // Create a basic engine state
        return {
            rpm: 0,
            load: 0,
            throttlePosition: 0,
            temperature: {
                block: 20,
                head: 20,
                oil: 20,
                coolant: 20,
                intake: 20,
                exhaust: 20
            },
            pressure: {
                oil: 0,
                manifold: 101.325,
                cylinderPeak: 0,
                fuel: 0,
                coolant: 101.325,
                exhaust: 101.325
            },
            flow: {
                air: 0,
                fuel: 0,
                coolant: 0,
                oil: 0,
                exhaust: 0
            },
            combustion: {
                afr: 14.7,
                ignitionTiming: 10,
                cylinderPressureCurve: Array(720).fill(101.325),
                knock: 0,
                misfires: 0,
                volumetricEfficiency: 0,
                combustionEfficiency: 0
            },
            vibration: {
                amplitude: 0,
                frequency: 0
            },
            electrical: {
                voltage: 12.6,
                alternatorOutput: 0,
                ignitionVoltage: 0
            },
            running: false,
            faults: [],
            warning: null,
            failure: null,
            soundFrequencies: [],
            soundAmplitudes: [],
            instantaneousFuelConsumption: 0,
            instantaneousPower: 0,
            instantaneousTorque: 0
        };
    }
    
    /**
     * Updates the engine state based on current conditions
     */
    public updateEngineState(rpm: number, load: number): EngineState {
        // Implement more sophisticated state updates here
        const state = this.getEngineState();
        state.rpm = rpm;
        state.load = load;
        state.running = true;
        
        // Update temperatures based on RPM and load
        const tempFactor = 0.6 + 0.4 * (rpm / this.config.redline) * (load / 100);
        state.temperature.block = 20 + 80 * tempFactor;
        state.temperature.head = 20 + 90 * tempFactor;
        state.temperature.oil = 20 + 70 * tempFactor;
        state.temperature.coolant = 20 + 75 * tempFactor;
        state.temperature.intake = 20 + 30 * tempFactor;
        state.temperature.exhaust = 20 + 580 * tempFactor;
        
        // Update pressures
        state.pressure.oil = 100 + 300 * (rpm / 3000);
        state.pressure.manifold = load < 30 ? 30 + 70 * (load / 100) : 101.325; // Vacuum at low load
        
        // Much more sophisticated calculations would be done here
        // for a full engine simulation
        
        return state;
    }
    
    // Estimate idle RPM based on engine characteristics
    private estimateIdleRPM(): number {
        // Base idle RPM ranges by engine type
        let baseIdle = 700;
        
        // Adjustments based on cylinder count
        if (this.config.cylinderCount <= 3) {
            baseIdle += 100; // Small engines tend to idle higher
        } else if (this.config.cylinderCount >= 8) {
            baseIdle -= 50;  // Large engines can idle lower
        }
        
        // Adjustments based on fuel type
        if (this.config.fuelType === FuelType.DIESEL) {
            baseIdle -= 150; // Diesel engines idle lower
        } else if (this.config.fuelType === FuelType.METHANOL) {
            baseIdle += 200; // Race fuels often need higher idle
        }
        
        return baseIdle;
    }
    
    // Run a dyno test (simulates performance across the RPM range)
    public runDynoTest(): TestResult {
        this.isRunningTest = true;
        const defaultArray = Array(this.rpmValues.length).fill(0);
        this.currentTestResult = {
            testType: 'dyno',
            timestamp: Date.now(),
            duration: 0,
            peakPower: 0,
            peakTorque: 0,
            peakPowerRPM: 0,
            peakTorqueRPM: 0,
            powerband: [0, 0],
            torqueCurveShape: 'normal',
            averageFuelConsumption: 0,
            maxTemperature: 0,
            maxPressure: 0,
            maxVibration: 0,
            failures: [],
            temperatureProfile: {
                block: defaultArray,
                head: defaultArray,
                exhaust: defaultArray,
                intake: defaultArray,
                oil: defaultArray,
                coolant: defaultArray
            },
            notes: '',
            testStatus: 'pending',
            testConditions: {
                ambientTemperature: 20,
                humidity: 50,
                pressure: 101.325
            }
        };
        
        const performance = this.simulatePerformance();
        
        // Find peak values
        const peakPower = Math.max(...performance.powerCurve);
        const peakTorque = Math.max(...performance.torqueCurve);
        const peakPowerRPM = this.rpmValues[performance.power.indexOf(peakPower)];
        const peakTorqueRPM = this.rpmValues[performance.torque.indexOf(peakTorque)];
        
        // Calculate average fuel consumption
        const avgFuelConsumption = performance.fuelConsumptionMap.reduce(
            (sum, val) => sum + val, 0
        ) / performance.fuelConsumptionMap.length;
        
        // Check for failures
        const failures: string[] = [];
        const maxTemp = Math.max(...performance.temperatures.cylinder);
        const maxPressure = Math.max(...performance.pressures.cylinder);
        const maxVibration = Math.max(...performance.vibrationAmplitude);
        
        if (maxTemp > 110) {
            failures.push('Engine overheating detected');
        }
        
        // Check for knocking
        if (this.checkForKnocking()) {
            failures.push('Engine knock detected');
        }
        
        // Complete the test
        this.currentTestResult = {
            testType: 'dyno',
            timestamp: Date.now(),
            duration: this.rpmValues.length * 2, // 2 seconds per RPM point
            peakPower,
            peakTorque,
            peakPowerRPM,
            peakTorqueRPM,
            powerband: [this.config.redline * 0.4, this.config.redline],
            torqueCurveShape: 'normal',
            averageFuelConsumption: avgFuelConsumption,
            maxTemperature: maxTemp,
            maxPressure: maxPressure,
            maxVibration: maxVibration,
            failures,
            temperatureProfile: {
                block: performance.temperatures.cylinder.map(t => t * 0.9),
                head: performance.temperatures.cylinder.map(t => t * 0.85),
                exhaust: performance.temperatures.exhaust,
                intake: performance.temperatures.intake,
                oil: performance.temperatures.oil,
                coolant: performance.temperatures.coolant
            },
            notes: failures.length > 0 
                ? 'Test completed with issues' 
                : 'Test completed successfully',
            testStatus: failures.length > 0 ? 'failed' : 'passed',
            testConditions: {
                ambientTemperature: 20,
                humidity: 50,
                pressure: 101.325
            }
        };
        
        this.isRunningTest = false;
        return this.currentTestResult;
    }
    
    // Check for engine knocking based on compression ratio, fuel type, and boost
    private checkForKnocking(): boolean {
        // Base knock threshold based on fuel type
        let knockThreshold = 0;
        
        switch (this.config.fuelType) {
            case FuelType.REGULAR_GASOLINE:
                knockThreshold = 87;
                break;
            case FuelType.PREMIUM_GASOLINE:
                knockThreshold = 91;
                break;
            case FuelType.SUPER_GASOLINE:
                knockThreshold = 93;
                break;
            case FuelType.ULTIMATE_GASOLINE:
                knockThreshold = 98;
                break;
            case FuelType.E85:
                knockThreshold = 105;
                break;
            case FuelType.METHANOL:
                knockThreshold = 109;
                break;
            case FuelType.DIESEL:
                knockThreshold = 25; // Cetane number
                break;
            default:
                knockThreshold = 87;
        }

        // Calculate actual knock probability based on various factors
        const compressionFactor = Math.pow(1.1, this.config.compressionRatio - 10);
        
        // Calculate average generated boost 
        let avgBoost = 1.0;
        if (this.config.induction !== InductionType.NATURALLY_ASPIRATED && this.rpmValues.length > 0) {
             avgBoost = this.rpmValues.reduce((sum, rpm) => sum + this.getGeneratedBoost(rpm, 100), 0) / this.rpmValues.length;
        }
        const boostFactor = Math.pow(1.2, avgBoost - 1);
        
        // Use average generated timing
        let avgTiming = this.config.tuningConfig?.baseIgnitionTiming || 10;
        if (this.rpmValues.length > 0) {
             avgTiming = this.rpmValues.reduce((sum, rpm) => sum + this.getGeneratedTiming(rpm, 100), 0) / this.rpmValues.length;
        }
        const timingFactor = Math.pow(1.05, avgTiming - 10); 
        
        const knockProbability = (compressionFactor * boostFactor * timingFactor * 100) / knockThreshold;
        
        return knockProbability > 1.0;
    }
    
    // Get the current engine configuration
    public getConfig(): EngineConfig {
        return this.config;
    }
    
    // Get the current test result (if any)
    public getCurrentTestResult(): TestResult | null {
        return this.currentTestResult;
    }
    
    // Check if a test is currently running
    public isTestRunning(): boolean {
        return this.isRunningTest;
    }

    private calculatePerformanceMetrics(): PerformanceMetrics {
        const metrics: PerformanceMetrics = {
            power: [],
            torque: [],
            powerCurve: [],
            torqueCurve: [],
            efficiency: [],
            volumetricEfficiency: [],
            brakeSpecificFuelConsumption: [],
            emissions: {
                co2: [],
                nox: [],
                co: [],
                hc: []
            },
            temperatures: {
                exhaust: [],
                oil: [],
                coolant: [],
                cylinder: [],
                intake: []
            },
            pressures: {
                intake: [],
                exhaust: [],
                oil: [],
                cylinder: [],
                fuel: []
            },
            maxPower: 0,
            maxTorque: 0,
            maxPowerRPM: 0,
            maxTorqueRPM: 0,
            idleSpeed: 800,
            redline: this.config.redline,
            compressionRatio: this.config.compressionRatio,
            thermalEfficiency: 0,
            mechanicalEfficiency: 0,
            volumetricEfficiencyPeak: 0,
            combustionEfficiency: 0,
            idleFuelConsumption: 0,
            fuelConsumptionMap: [],
            bmep: [],
            fmep: [],
            imep: [],
            pmep: [],
            heatGeneration: [],
            thermalLoadDistribution: [],
            coolingSystemEfficiency: 0,
            pistonSpeed: [],
            pistonAcceleration: [],
            valveAcceleration: [],
            intakeFlowRate: [],
            exhaustFlowRate: [],
            vibrationAmplitude: [],
            vibrationFrequency: [],
            noiseLevel: [],
            specificPower: 0,
            specificTorque: 0,
            powerToWeight: 0,
            torqueToWeight: 0,
            reliability: 0,
            durability: 0,
            wearRate: [],
            manufacturingCost: 0,
            operatingCost: 0,
            maintenanceInterval: 0,
            knockThreshold: [],
            octaneRequirement: 0
        };

        // Calculate metrics at each RPM point
        this.rpmValues.forEach(rpm => {
            const rpmMetrics = this.calculateMetricsAtRPM(rpm);
            metrics.power.push(rpmMetrics.power);
            metrics.torque.push(rpmMetrics.torque);
            metrics.efficiency.push(rpmMetrics.efficiency);
            metrics.volumetricEfficiency.push(rpmMetrics.volumetricEfficiency);
            metrics.brakeSpecificFuelConsumption.push(rpmMetrics.bsfc);
            
            // Update emissions
            metrics.emissions.co2.push(rpmMetrics.emissions.co2);
            metrics.emissions.nox.push(rpmMetrics.emissions.nox);
            metrics.emissions.co.push(rpmMetrics.emissions.co);
            metrics.emissions.hc.push(rpmMetrics.emissions.hc);
            
            // Update temperatures
            metrics.temperatures.exhaust.push(rpmMetrics.temperatures.exhaust);
            metrics.temperatures.oil.push(rpmMetrics.temperatures.oil);
            metrics.temperatures.coolant.push(rpmMetrics.temperatures.coolant);
            metrics.temperatures.cylinder.push(rpmMetrics.temperatures.cylinder);
            metrics.temperatures.intake.push(rpmMetrics.temperatures.intake);
            
            // Update pressures
            metrics.pressures.intake.push(rpmMetrics.pressures.intake);
            metrics.pressures.exhaust.push(rpmMetrics.pressures.exhaust);
            metrics.pressures.oil.push(rpmMetrics.pressures.oil);
            metrics.pressures.cylinder.push(rpmMetrics.pressures.cylinder);
            metrics.pressures.fuel.push(rpmMetrics.pressures.fuel);

            // Also push calculated MEP values
            metrics.bmep.push(rpmMetrics.pressures.cylinder * 0.1); // Simplified BMEP from peak cylinder pressure
            metrics.fmep.push(100 + 50 * (rpm / (this.config.redline || 1))); // Simplified FMEP
            metrics.imep.push(metrics.bmep[metrics.bmep.length - 1] + metrics.fmep[metrics.fmep.length - 1]);
            metrics.pmep.push(10 + 5 * (rpmMetrics.power / (metrics.maxPower || 1))); // Simplified PMEP
        });

        // Calculate maximum values after the loop
        metrics.maxPower = Math.max(...metrics.power);
        metrics.maxTorque = Math.max(...metrics.torque);
        metrics.maxPowerRPM = this.rpmValues[metrics.power.indexOf(metrics.maxPower)];
        metrics.maxTorqueRPM = this.rpmValues[metrics.torque.indexOf(metrics.maxTorque)];
        metrics.volumetricEfficiencyPeak = Math.max(...metrics.volumetricEfficiency);
        metrics.thermalEfficiency = this.calculateThermalEfficiency();
        // Pass the calculated power, torque, and fmep arrays
        metrics.mechanicalEfficiency = this.calculateMechanicalEfficiency(metrics.power, metrics.torque, metrics.fmep);
        metrics.idleFuelConsumption = this.calculateIdleFuelConsumption();

        return metrics;
    }

    private calculateMetricsAtRPM(rpm: number): {
        power: number;
        torque: number;
        efficiency: number;
        volumetricEfficiency: number;
        bsfc: number;
        emissions: { co2: number; nox: number; co: number; hc: number; };
        temperatures: { exhaust: number; oil: number; coolant: number; cylinder: number; intake: number; };
        pressures: { intake: number; exhaust: number; oil: number; cylinder: number; fuel: number; };
    } {
        // Placeholder implementation
        return {
            power: 0,
            torque: 0,
            efficiency: 0,
            volumetricEfficiency: 0,
            bsfc: 0,
            emissions: {
                co2: 0,
                nox: 0,
                co: 0,
                hc: 0
            },
            temperatures: {
                exhaust: 0,
                oil: 0,
                coolant: 0,
                cylinder: 0,
                intake: 0
            },
            pressures: {
                intake: 0,
                exhaust: 0,
                oil: 0,
                cylinder: 0,
                fuel: 0
            }
        };
    }

    private calculateIdleFuelConsumption(): number {
        // Placeholder implementation
        return 0.5; // L/h
    }

    private calculateThermalEfficiency(): number {
        // Placeholder implementation
        return 0.85;
    }

    private calculateMechanicalEfficiency(power: number[], torque: number[], fmep: number[]): number {
        // Placeholder implementation - replace with actual calculation based on inputs
        if (!power || power.length === 0) return 0.8; // Default efficiency
        const avgPower = power.reduce((a, b) => a + b, 0) / power.length;
        const avgFmep = fmep.reduce((a, b) => a + b, 0) / fmep.length;
        // Simple estimation: Higher power and lower friction MAP lead to higher mechanical efficiency
        const efficiency = 0.85 + (avgPower / (this.lastSimulatedPerformance?.maxPower || avgPower || 1)) * 0.1 - (avgFmep / 200) * 0.05;
        return Math.max(0.7, Math.min(0.95, efficiency)); // Clamp between 70% and 95%
    }

    private calculateCombustionEfficiency(peakPowerRPM: number, timingAdvance: number, targetAFR: number, fuelType: FuelType, compressionRatio: number): number {
        // Placeholder implementation
        return 0.98;
    }

    private calculateFMEP(): number {
        // Placeholder implementation
        return 100; // kPa
    }

    private calculateBMEP(): number {
        // Placeholder implementation
        return 1000; // kPa
    }

    private calculateIMEP(): number {
        // Placeholder implementation
        return 1100; // kPa
    }

    private calculateMeanPistonSpeed(): number {
        // Placeholder implementation
        return (this.config.stroke / 1000) * (this.config.redline / 30); // m/s
    }

    private calculateMaxPistonAcceleration(): number {
        // Placeholder implementation
        return 10000; // m/s²
    }

    private calculateMaxValveSpeed(): number {
        // Placeholder implementation
        return 10; // m/s
    }

    private calculateMaxValveAcceleration(): number {
        // Placeholder implementation
        return 5000; // m/s²
    }

    private calculateMaxIntakeVelocity(): number {
        // Placeholder implementation
        return 100; // m/s
    }

    private calculateMaxExhaustVelocity(): number {
        // Placeholder implementation
        return 120; // m/s
    }

    private calculateTurbulenceIntensity(): number {
        // Placeholder implementation
        return 30; // %
    }

    private calculateSwirlRatio(): number {
        // Placeholder implementation
        return 2.5;
    }

    private calculateTumbleRatio(): number {
        // Placeholder implementation
        return 1.8;
    }

    private calculateKnockIntensity(): number {
        // Placeholder implementation
        return 20; // 0-100
    }

    private calculateVibrationLevel(): number {
        // Placeholder implementation
        return 5; // mm/s
    }

    private calculateNoiseLevel(): number {
        // Placeholder implementation
        return 85; // dB
    }

    private calculateReliability(): number {
        // Placeholder implementation
        return 90; // 0-100
    }

    private calculateDurability(): number {
        // Placeholder implementation
        return 85; // 0-100
    }

    private calculateMaintainability(): number {
        // Placeholder implementation
        return 75; // 0-100
    }

    private calculateEmissionsCompliance(): number {
        // Placeholder implementation
        return 95; // 0-100
    }

    private calculateCostEfficiency(): number {
        // Placeholder implementation
        return 100 - (this.config.manufacturingCost / 1000);
    }

    private calculateOverallScore(): number {
        // Placeholder implementation
        return 85; // 0-100
    }

    private calculateAverageFuelConsumption(metrics: PerformanceMetrics): number {
        const totalConsumption = metrics.brakeSpecificFuelConsumption.reduce((sum: number, val: number) => sum + val, 0);
        return totalConsumption / metrics.brakeSpecificFuelConsumption.length;
    }

    private calculateMaxTemperature(metrics: PerformanceMetrics): number {
        return Math.max(...metrics.temperatures.exhaust);
    }

    private calculateMaxPressure(metrics: PerformanceMetrics): number {
        return Math.max(...metrics.pressures.intake);
    }

    private calculateMaxVibration(metrics?: PerformanceMetrics): number {
        if (metrics?.vibrationAmplitude && metrics.vibrationAmplitude.length > 0) {
            return Math.max(...metrics.vibrationAmplitude);
        }
        return 0.5; // Default vibration
    }

    private runTest(): TestResult {
        const metrics = this.calculatePerformanceMetrics();
        const maxPowerIndex = metrics.power?.indexOf(metrics.maxPower) ?? -1;
        const maxTorqueIndex = metrics.torque?.indexOf(metrics.maxTorque) ?? -1;
        const rpmValues = this.rpmValues || [];

        const testResult: TestResult = {
            testType: 'performance',
            timestamp: Date.now(),
            duration: 300, // 5 minutes
            peakPower: metrics.maxPower || 0,
            peakTorque: metrics.maxTorque || 0,
            peakPowerRPM: maxPowerIndex !== -1 ? rpmValues[maxPowerIndex] : 0,
            peakTorqueRPM: maxTorqueIndex !== -1 ? rpmValues[maxTorqueIndex] : 0,
            powerband: [rpmValues[0] || 0, rpmValues[rpmValues.length - 1] || 0],
            torqueCurveShape: 'linear',
            averageFuelConsumption: this.calculateAverageFuelConsumption(metrics),
            maxTemperature: this.calculateMaxTemperature(metrics),
            maxPressure: this.calculateMaxPressure(metrics),
            maxVibration: this.calculateMaxVibration(metrics),
            failures: [],
            temperatureProfile: {
                block: metrics.temperatures?.cylinder?.map(t => t * 0.9) || [],
                head: metrics.temperatures?.cylinder?.map(t => t * 0.85) || [],
                exhaust: metrics.temperatures?.exhaust || [],
                intake: metrics.temperatures?.intake || [],
                oil: metrics.temperatures?.oil || [],
                coolant: metrics.temperatures?.coolant || []
            },
            notes: '',
            testStatus: 'completed',
            testConditions: {
                ambientTemperature: 20,
                humidity: 50,
                pressure: 101.325
            }
        };

        // Check for failures
        if (testResult.maxTemperature > 1000) {
            testResult.failures.push('Exhaust temperature exceeded limit');
        }
        if (testResult.maxPressure < 100 && testResult.maxPressure > 0) {
            testResult.failures.push('Low oil pressure');
        }

        return testResult;
    }

    // Update the test result type to match the interface
    private completeTest(performance: PerformanceMetrics): TestResult {
        const rpmValues = this.rpmValues || [];
        const power = performance.power || [];
        const torque = performance.torque || [];
        const fuelConsumption = performance.fuelConsumptionMap || [];
        const temps = performance.temperatures || { cylinder: [], exhaust: [], intake: [], oil: [], coolant: [] };
        const pressures = performance.pressures || { cylinder: [] };
        const vibration = performance.vibrationAmplitude || [];

        const maxPowerVal = power.length > 0 ? Math.max(...power) : 0;
        const maxTorqueVal = torque.length > 0 ? Math.max(...torque) : 0;
        const maxPowerIndex = power.indexOf(maxPowerVal);
        const maxTorqueIndex = torque.indexOf(maxTorqueVal);
        
        // Create test result
        const testResult: TestResult = {
            testType: 'dyno',
            timestamp: Date.now(),
            duration: rpmValues.length * 2, // 2 seconds per RPM point
            peakPower: maxPowerVal,
            peakTorque: maxTorqueVal,
            peakPowerRPM: maxPowerIndex !== -1 ? rpmValues[maxPowerIndex] : 0,
            peakTorqueRPM: maxTorqueIndex !== -1 ? rpmValues[maxTorqueIndex] : 0,
            powerband: [ (this.config?.redline || 0) * 0.4, this.config?.redline || 0],
            torqueCurveShape: 'normal',
            averageFuelConsumption: fuelConsumption.length > 0 ? fuelConsumption.reduce((sum: number, val: number) => sum + val, 0) / fuelConsumption.length : 0,
            maxTemperature: temps.cylinder?.length > 0 ? Math.max(...temps.cylinder) : 0,
            maxPressure: pressures.cylinder?.length > 0 ? Math.max(...pressures.cylinder) : 0,
            maxVibration: vibration.length > 0 ? Math.max(...vibration) : 0,
            failures: this.checkForKnocking() ? ['Engine knock detected'] : [],
            temperatureProfile: {
                block: temps.cylinder?.map(t => t * 0.9) || [],
                head: temps.cylinder?.map(t => t * 0.85) || [],
                exhaust: temps.exhaust || [],
                intake: temps.intake || [],
                oil: temps.oil || [],
                coolant: temps.coolant || []
            },
            notes: this.checkForKnocking() ? 'Test completed with issues' : 'Test completed successfully',
            testStatus: this.checkForKnocking() ? 'failed' : 'passed',
            testConditions: {
                ambientTemperature: 20,
                humidity: 50,
                pressure: 101.325
            }
        };
        
        this.currentTestResult = testResult;
        this.isRunningTest = false;
        
        return testResult;
    }

    private initializeTestResult(): TestResult {
        const defaultArray = Array(this.rpmValues?.length || 10).fill(0);
        return {
            testType: 'dyno',
            timestamp: Date.now(),
            duration: 0,
            peakPower: 0,
            peakTorque: 0,
            peakPowerRPM: 0,
            peakTorqueRPM: 0,
            powerband: [0, 0],
            torqueCurveShape: 'normal',
            averageFuelConsumption: 0,
            maxTemperature: 0,
            maxPressure: 0,
            maxVibration: 0,
            failures: [],
            temperatureProfile: {
                block: [...defaultArray],
                head: [...defaultArray],
                exhaust: [...defaultArray],
                intake: [...defaultArray],
                oil: [...defaultArray],
                coolant: [...defaultArray]
            },
            notes: '',
            testStatus: 'pending',
            testConditions: { ambientTemperature: 20, humidity: 50, pressure: 101.325 }
        };
    }

    private initializePerformanceMetrics(): PerformanceMetrics {
        const defaultArray = Array(this.rpmValues?.length || 10).fill(0);
        const defaultArray2D = [ [...defaultArray] ];
        return {
            power: [...defaultArray], torque: [...defaultArray], powerCurve: [...defaultArray], torqueCurve: [...defaultArray], efficiency: [...defaultArray], volumetricEfficiency: [...defaultArray], brakeSpecificFuelConsumption: [...defaultArray],
            emissions: { co2: [...defaultArray], nox: [...defaultArray], co: [...defaultArray], hc: [...defaultArray] },
            temperatures: { exhaust: [...defaultArray], oil: [...defaultArray], coolant: [...defaultArray], cylinder: [...defaultArray], intake: [...defaultArray] },
            pressures: { intake: [...defaultArray], exhaust: [...defaultArray], oil: [...defaultArray], cylinder: [...defaultArray], fuel: [...defaultArray] },
            maxPower: 0, maxTorque: 0, maxPowerRPM: 0, maxTorqueRPM: 0, idleSpeed: 0, redline: 0, compressionRatio: 0, thermalEfficiency: 0, mechanicalEfficiency: 0, volumetricEfficiencyPeak: 0, combustionEfficiency: 0, idleFuelConsumption: 0,
            fuelConsumptionMap: [...defaultArray], bmep: [...defaultArray], fmep: [...defaultArray], imep: [...defaultArray], pmep: [...defaultArray], heatGeneration: [...defaultArray], thermalLoadDistribution: defaultArray2D, coolingSystemEfficiency: 0,
            pistonSpeed: [...defaultArray], pistonAcceleration: [...defaultArray], valveAcceleration: [...defaultArray], intakeFlowRate: [...defaultArray], exhaustFlowRate: [...defaultArray], vibrationAmplitude: [...defaultArray], vibrationFrequency: [...defaultArray], noiseLevel: [...defaultArray], specificPower: 0, specificTorque: 0, powerToWeight: 0, torqueToWeight: 0, reliability: 0, durability: 0, wearRate: [...defaultArray], manufacturingCost: 0, operatingCost: 0, maintenanceInterval: 0,
            knockThreshold: [...defaultArray], octaneRequirement: 0
        };
    }

    private initializeEngineState(): EngineState {
        return {
            rpm: 0,
            load: 0,
            throttlePosition: 0,
            temperature: {
                block: 20,
                head: 20,
                oil: 20,
                coolant: 20,
                intake: 20,
                exhaust: 20
            },
            pressure: {
                oil: 0,
                manifold: 101.325, // kPa (atmospheric)
                cylinderPeak: 0,
                fuel: 0,
                coolant: 0,
                exhaust: 0
            },
            flow: {
                air: 0,
                fuel: 0,
                coolant: 0,
                oil: 0,
                exhaust: 0
            },
            combustion: {
                afr: 14.7,
                ignitionTiming: 10,
                cylinderPressureCurve: [],
                knock: 0,
                misfires: 0,
                volumetricEfficiency: 0,
                combustionEfficiency: 0
            },
            vibration: {
                amplitude: 0,
                frequency: 0
            },
            electrical: {
                voltage: 12,
                alternatorOutput: 0,
                ignitionVoltage: 0
            },
            running: false,
            faults: [],
            warning: null,
            failure: null,
            soundFrequencies: [],
            soundAmplitudes: [],
            instantaneousFuelConsumption: 0,
            instantaneousPower: 0,
            instantaneousTorque: 0
        };
    }

    private getMapValue(map: TuningMap<number> | undefined | null, rpm: number, load: number, defaultValue: number): number {
        if (!map || !map.rpmAxis || !map.loadAxis || !map.values || map.rpmAxis.length === 0 || map.loadAxis.length === 0 || map.values.length === 0) {
            return defaultValue;
        }

        // Ensure load is within bounds of loadAxis
        load = Math.max(map.loadAxis[0], Math.min(map.loadAxis[map.loadAxis.length - 1], load));
        // Ensure rpm is within bounds of rpmAxis
        rpm = Math.max(map.rpmAxis[0], Math.min(map.rpmAxis[map.rpmAxis.length - 1], rpm));

        let rpmIndex1 = map.rpmAxis.findIndex(axisRpm => axisRpm >= rpm);
        if (rpmIndex1 === -1) rpmIndex1 = map.rpmAxis.length - 1;
        if (rpmIndex1 === 0) rpmIndex1 = 1;
        let rpmIndex0 = rpmIndex1 - 1;

        let loadIndex1 = map.loadAxis.findIndex(axisLoad => axisLoad >= load);
        if (loadIndex1 === -1) loadIndex1 = map.loadAxis.length - 1;
        if (loadIndex1 === 0) loadIndex1 = 1;
        let loadIndex0 = loadIndex1 - 1;

        const rpm0 = map.rpmAxis[rpmIndex0];
        const rpm1 = map.rpmAxis[rpmIndex1];
        const load0 = map.loadAxis[loadIndex0];
        const load1 = map.loadAxis[loadIndex1];

        const val00 = map.values[loadIndex0]?.[rpmIndex0] ?? defaultValue;
        const val10 = map.values[loadIndex0]?.[rpmIndex1] ?? defaultValue;
        const val01 = map.values[loadIndex1]?.[rpmIndex0] ?? defaultValue;
        const val11 = map.values[loadIndex1]?.[rpmIndex1] ?? defaultValue;

        const rpmRatio = (rpm1 === rpm0) ? 0 : (rpm - rpm0) / (rpm1 - rpm0);
        const loadRatio = (load1 === load0) ? 0 : (load - load0) / (load1 - load0);

        const val_rpm0 = val00 + (val10 - val00) * rpmRatio;
        const val_rpm1 = val01 + (val11 - val01) * rpmRatio;

        return val_rpm0 + (val_rpm1 - val_rpm0) * loadRatio;
    }

    // --- Add Generated Value Methods --- 
    private getGeneratedTiming(rpm: number, load: number): number {
        const timingMap = this.config?.tuningConfig?.ignitionMap ?? this.createDefaultIgnitionMap();
        return this.getMapValue(timingMap, rpm, load, 10); 
    }

    private getGeneratedBoost(rpm: number, load: number): number {
        if (this.config?.induction !== InductionType.NATURALLY_ASPIRATED) {
            const boostMap = this.config?.tuningConfig?.boostMap ?? this.createDefaultBoostMap();
            return this.getMapValue(boostMap, rpm, load, 1.0);
        }
        return 1.0; 
    }

    private getGeneratedVvtAdvance(rpm: number, load: number): number {
        if (this.config?.camConfig?.vvt) {
            const vvtMap = this.config?.tuningConfig?.vvtMap ?? this.createDefaultVvtMap();
            return this.getMapValue(vvtMap, rpm, load, 0); 
        }
        return 0; 
    }

    // --- Default Map Creation Helpers --- 
    private createDefaultBoostMap(): TuningMap<number> {
        const rpmAxis = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000];
        const loadAxis = [20, 40, 60, 80, 100];
        // Example values (Bar absolute) - simple ramp up, holding steady
        const values = [
            [1.0, 1.0, 1.1, 1.2, 1.3, 1.3, 1.3, 1.3], // 20% Load
            [1.0, 1.1, 1.2, 1.4, 1.5, 1.5, 1.5, 1.5], // 40% Load
            [1.0, 1.2, 1.4, 1.6, 1.7, 1.7, 1.7, 1.7], // 60% Load
            [1.0, 1.3, 1.6, 1.8, 1.9, 1.9, 1.9, 1.9], // 80% Load
            [1.0, 1.4, 1.7, 1.9, 2.0, 2.0, 2.0, 2.0]  // 100% Load (Max 2.0 Bar absolute / ~1 Bar gauge)
        ];
        return { rpmAxis, loadAxis, values };
    }

    private createDefaultIgnitionMap(): TuningMap<number> {
        const rpmAxis = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000];
        const loadAxis = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
        // Example values (degrees BTDC) - More advance at lower load/rpm
        const values = [
            [25, 28, 30, 32, 34, 35, 35, 35], // 10% Load (Cruise/Light Accel)
            [22, 25, 28, 30, 32, 33, 33, 33], // 20% Load
            [20, 23, 26, 28, 30, 31, 31, 31], // 30% Load
            [18, 21, 24, 26, 28, 29, 29, 29], // 40% Load
            [16, 19, 22, 24, 26, 27, 27, 27], // 50% Load
            [14, 17, 20, 22, 24, 25, 25, 25], // 60% Load
            [12, 15, 18, 20, 22, 23, 23, 23], // 70% Load
            [10, 13, 16, 18, 20, 21, 21, 21], // 80% Load (Near WOT)
            [ 8, 11, 14, 16, 18, 19, 19, 19], // 90% Load
            [ 6,  9, 12, 14, 16, 17, 17, 17]  // 100% Load (WOT - less advance for safety)
        ];
        return { rpmAxis, loadAxis, values };
    }

    private createDefaultVvtMap(): TuningMap<number> {
        const rpmAxis = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000];
        const loadAxis = [20, 40, 60, 80, 100];
        // Example values (degrees intake cam advance) - More advance at low RPM/load, less at high
        const values = [
            [20, 18, 15, 10,  5,  0,  0,  0],   // 20% Load
            [25, 22, 18, 12,  8,  2,  0, -2],  // 40% Load
            [30, 25, 20, 15, 10,  5,  0, -5],  // 60% Load
            [30, 28, 22, 18, 12,  8,  2, -5],  // 80% Load
            [30, 28, 24, 20, 15, 10,  5, -5]   // 100% Load
        ];
        return { rpmAxis, loadAxis, values };
    }

    // --- ADD MISSING METHODS --- 
    public startEngine(rpm: number = 1000): void {
        // In a more complex simulation, this would involve startup dynamics
        this.state.running = true;
        this.state.rpm = rpm;
        console.log(`Simulator: Engine started at ${rpm} RPM`);
    }

    public stopEngine(): void {
        this.state.running = false;
        this.state.rpm = 0;
        console.log("Simulator: Engine stopped");
        // Reset state variables if needed
    }

    public setRPM(rpm: number): void {
        if (this.state.running) {
            this.state.rpm = Math.max(0, Math.min(rpm, this.config.redline)); // Clamp RPM
            // Trigger state update or calculations based on new RPM
            this.updateEngineState(this.state.rpm, this.state.load); // Example
            console.log(`Simulator: RPM set to ${this.state.rpm}`);
        }
    }
    // --- END ADDED METHODS --- 
} 