// src/ui/ModernUIController.ts - FULL REPLACEMENT

import {
    EngineConfig, EngineLayout, ValveTrainType, InductionType, FuelSystemType, FuelType, BlockMaterial, HeadMaterial,
    CrankshaftMaterial, ConnectingRodMaterial, PistonMaterial, HeaderType, IntakeType, CatalyticConverterType, MufflerType,
    VVTType, VVLType, TuningConfig, PerformanceMetrics, DeepPartial, OilingSystemType, CoolingSystemType,
    CombustionChamberType, IntercoolerType, WastegateType, TurboBearingType, TestResult, PortType
} from '../core/types';
import { EngineSimulator } from '../simulation/EngineSimulator';
import { MaterialsRepository } from '../core/MaterialsRepository';
import { ComponentsRepository } from '../core/ComponentsRepository';
import Chart from 'chart.js/auto';

/**
 * Modern UI controller with advanced interaction features
 */
export class ModernUIController {
    private simulator: EngineSimulator;
    private materialsRepo: MaterialsRepository;
    private componentsRepo: ComponentsRepository;
    private config: EngineConfig;
    private charts: Record<string, Chart> = {};
    private currentTab: string = 'overview';
    private undoStack: EngineConfig[] = [];
    private redoStack: EngineConfig[] = [];
    private engineRunning: boolean = false;
    private currentRPM: number = 1000;
    private unsavedChanges: boolean = false;
    private presetConfigs: Record<string, EngineConfig> = {};
    private isResizing: boolean = false; // Flag for resizing state

    constructor(engineConfig: EngineConfig) {
        this.config = JSON.parse(JSON.stringify(engineConfig)); // Deep clone initial config
        this.materialsRepo = new MaterialsRepository();
        this.componentsRepo = new ComponentsRepository();
        this.simulator = new EngineSimulator(this.config); // Use the cloned config

        // --- Only CREATE layout in constructor --- 
        this.createMainLayout(); // Creates layout, including footer
        this.createTabSystem(); // Creates tabs and initial content structure
        // Placeholders can run here if they don't query DOM immediately
        this.createControlPanels(); 
        this.createViewControls();
        this.createTestControls();
        this.createComponentBrowser();
        this.setupContextMenus();
        this.setupDragAndDrop();
        this.setupKeyboardShortcuts();
        this.setupResponsiveLayout();
        this.setupResizablePanels(); // Setup resize logic structure

        // Load presets AFTER basic layout exists but BEFORE full initialization
        this.loadPresets();
        this.pushToUndoStack(); // Initial undo point
        
        // --- Defer listeners, charts, and display updates --- 
        // this.setupEventListeners(); // Moved to initializeUI
        // this.initializeCharts(); // Moved to initializeUI
        // this.updateAllDisplays(); // Moved to initializeUI
    }

    /** 
     * Initializes event listeners, charts, and updates displays. 
     * Call this AFTER the constructor and after the element is in the DOM.
     */
    public initializeUI(): void {
        console.log("ModernUIController: Running initializeUI...");
        this.setupEventListeners(); // Now safe to attach listeners
        this.initializeTooltips(); // Initialize tooltips after layout AND listeners setup
        this.initializeCharts(); // Initialize charts
        this.updateAllDisplays(); // Perform initial display update
        console.log("ModernUIController: initializeUI complete.");
    }

    /** Sets up the modern UI components - called BY constructor */
    private setupUI(): void {
        // This method might become redundant or just call createMainLayout/createTabSystem
        // For now, leave constructor logic as is.
        // Original content moved/split into constructor and initializeUI
    }

    // --- HELPER METHODS ---

    /** Helper for creating label + tooltip HTML */
    private createLabelWithTooltip(id: string, labelText: string, tooltipText: string): string {
        const escapedTooltip = tooltipText.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        // Removed fallback text "(?)"
        return `<label for="${id}">${labelText}<span class="help-icon" data-tooltip="${escapedTooltip}"><i class="fas fa-question-circle"></i></span></label>`;
    }

    /** Sets up a linked slider and input field */
    private setupSliderWithInput(container: HTMLElement, id: string, callback: (value: string) => void): void {
        const slider = container.querySelector(`#${id}-slider`) as HTMLInputElement;
        const input = container.querySelector(`#${id}`) as HTMLInputElement;
        if (!slider || !input || slider.disabled || input.disabled || slider.getAttribute('data-listener-added')) return;
        
        // Wrap in a container for styling
        const wrapper = document.createElement('div');
        wrapper.className = 'custom-slider-container'; // Class for styling
        if (slider.parentNode && input.parentNode === slider.parentNode) {
            const parent = slider.parentNode;
            parent.insertBefore(wrapper, slider);
            wrapper.appendChild(slider);
            wrapper.appendChild(input);
        } else {
            // Fallback if they don't share a parent (shouldn't happen with current structure)
            console.warn("Slider and input don't share parent for:", id);
        }

        const changeHandler = () => {
            const minValue = Number(slider.min) || 0; const maxValue = Number(slider.max) || 100; const stepValue = Number(slider.step) || 1;
            let value = Number(input.value); if (isNaN(value)) { value = minValue; }
            value = Math.max(minValue, Math.min(maxValue, value)); value = Math.round(value / stepValue) * stepValue;
            input.value = value.toString(); slider.value = value.toString(); callback(value.toString());
        };
        
        const inputHandler = () => { 
            // Update input visually as slider moves
            input.value = slider.value; 
            // Optional: Trigger callback on 'input' for live updates? 
            // For now, only trigger callback on 'change' (when user releases slider or changes input field)
        };

        slider.addEventListener('input', inputHandler); // Update input value visually
        slider.addEventListener('change', changeHandler); // Trigger update logic on release
        input.addEventListener('change', changeHandler); // Trigger update logic on input change

        slider.setAttribute('data-listener-added', 'true'); 
        input.setAttribute('data-listener-added', 'true');
    }

    /** Creates dropdown options from enum types */
     private createOptionsFromEnum(enumType: any, currentValue: string | number | undefined): string {
        const currentStringValue = String(currentValue ?? '');
        return Object.entries(enumType)
            .filter(([key, _]) => isNaN(Number(key))) // Filter out numeric keys if enum has them
            .map(([key, value]) => { 
                const optionValue = String(value); 
                const selected = optionValue === currentStringValue ? ' selected' : ''; 
                const displayValue = this.formatDisplayName(key); 
                return `<option value="${optionValue}"${selected}>${displayValue}</option>`; 
            })
            .join('');
    }

    /** Formats enum keys or string values for display */
    private formatDisplayName(value: string): string {
        // Handle specific abbreviations first
        if (value === 'V15') return '15° V Engine';
        if (value === 'V60') return '60° V Engine';
        if (value === 'V90') return '90° V Engine';
        if (value === 'U') return 'U Engine';
        // Default formatting: Replace underscores with spaces and capitalize words
        return value
            .split('_') // Split only by underscore
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) // Capitalize first letter, lowercase rest
            .join(' '); // Join with a single space
    }

    /** Recalculates displacement based on bore, stroke, cylinders */
     private recalculateDisplacement(): void {
        const { bore, stroke, cylinderCount } = this.config; if (!bore || !stroke || !cylinderCount) return;
        const displacement = Math.PI * Math.pow(bore / 2, 2) * stroke * cylinderCount / 1000;
        // Update config WITHOUT pushing to undo stack, as this is a derived value
        this.updateConfig({ displacement: Math.round(displacement) }, false); 
        // Update UI elements directly
        const displacementInput = document.getElementById('displacement') as HTMLInputElement; 
        const displacementSlider = document.getElementById('displacement-slider') as HTMLInputElement;
        if (displacementInput) displacementInput.value = Math.round(displacement).toString(); 
        if (displacementSlider) displacementSlider.value = Math.round(displacement).toString();
    }

    /** Initializes custom tooltips */
    private initializeTooltips(parentElement: Element | Document = document): void {
        const tooltipElement = document.getElementById('custom-tooltip');
        if (!tooltipElement) return;

        const tooltipElements = parentElement.querySelectorAll('[data-tooltip]');
        
        tooltipElements.forEach(element => {
            const tooltipText = element.getAttribute('data-tooltip');
            if (!tooltipText || tooltipText.trim() === '') return;

            // Remove old title attribute if present
            element.removeAttribute('title');

            const showTooltip = (event: Event) => { 
                const mouseEvent = event as MouseEvent; 
                tooltipElement.textContent = tooltipText;
                const offsetX = 10;
                const offsetY = 15;
                let x = mouseEvent.clientX + offsetX;
                let y = mouseEvent.clientY + offsetY;
                tooltipElement.style.display = 'block'; 
                const tooltipRect = tooltipElement.getBoundingClientRect();
                if (x + tooltipRect.width > window.innerWidth) { x = mouseEvent.clientX - tooltipRect.width - offsetX; }
                if (y + tooltipRect.height > window.innerHeight) { y = mouseEvent.clientY - tooltipRect.height - offsetY; }
                x = Math.max(0, x);
                y = Math.max(0, y);
                tooltipElement.style.left = `${x}px`;
                tooltipElement.style.top = `${y}px`;
            };

            const hideTooltip = () => {
                tooltipElement.style.display = 'none';
                tooltipElement.textContent = ''; // Clear text
            };

            // Add listeners if they haven't been added already
            if (!element.hasAttribute('data-tooltip-listener')) {
                element.addEventListener('mouseenter', showTooltip);
                element.addEventListener('mousemove', showTooltip); // Keep updating position
                element.addEventListener('mouseleave', hideTooltip);
                // Ensure the listener doesn't trigger during resize drag
                element.addEventListener('mousedown', (e) => {
                    if (this.isResizing) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                }, true); // Use capture phase
                element.setAttribute('data-tooltip-listener', 'true');
            }
        });
    }

    /** Updates the status message display */
     private updateStatusMessage(message: string): void {
        const statusMessage = document.getElementById('status-message'); if (statusMessage) { statusMessage.textContent = message; }
    }

    // --- UNDO/REDO ---
    /** Pushes current config to undo stack */
    private pushToUndoStack(): void {
        const configClone = JSON.parse(JSON.stringify(this.config)); this.undoStack.push(configClone);
        this.redoStack = []; const maxUndoSteps = 50; if (this.undoStack.length > maxUndoSteps) { this.undoStack.shift(); }
        this.updateUndoRedoButtons();
    }

    /** Updates the undo/redo button enabled states */
    private updateUndoRedoButtons(): void {
        const undoBtn = document.getElementById('undo-btn') as HTMLButtonElement; const redoBtn = document.getElementById('redo-btn') as HTMLButtonElement;
        if (undoBtn) { undoBtn.disabled = this.undoStack.length <= 1; } if (redoBtn) { redoBtn.disabled = this.redoStack.length === 0; }
    }

    /** Undoes the last configuration change */
     private undo(): void {
        if (this.undoStack.length <= 1) return; const currentState = this.undoStack.pop(); if (currentState) { this.redoStack.push(currentState); }
        const previousState = this.undoStack[this.undoStack.length - 1]; if (!previousState) return;
        this.config = JSON.parse(JSON.stringify(previousState)); this.simulator.updateConfig(this.config);
        this.updateAllDisplays(); this.updateUndoRedoButtons(); this.updateStatusMessage('Undo successful');
    }

    /** Redoes the last undone configuration change */
     private redo(): void {
        if (this.redoStack.length === 0) return; const nextState = this.redoStack.pop();
        if (nextState) { this.undoStack.push(nextState); this.config = JSON.parse(JSON.stringify(nextState)); this.simulator.updateConfig(this.config);
            this.updateAllDisplays(); this.updateUndoRedoButtons(); this.updateStatusMessage('Redo successful');
        }
    }

    // --- PRESETS ---
    /** Loads preset engine configurations */
     private loadPresets(): void {
        // Define presets here (V8 example included, others omitted for brevity)
        this.presetConfigs = {
             'default': JSON.parse(JSON.stringify(this.config)), // Store initial config as default
             'inline4-economy': { 
                 name: 'Inline-4 Economy', engineCode: 'I4E', displacement: 1598, bore: 78, stroke: 83.6, compressionRatio: 11.0, redline: 6500, layout: EngineLayout.INLINE, cylinderCount: 4, firingOrder: [1,3,4,2], valveTrain: ValveTrainType.SOHC, vvt: VVTType.INTAKE_ONLY, vvl: VVLType.NONE, induction: InductionType.NATURALLY_ASPIRATED, fuelSystem: FuelSystemType.MULTI_POINT_INJECTION, fuelType: FuelType.REGULAR_GASOLINE, valveCount: 8, inductionPressure: 1.0,
                 blockConfig: { material: BlockMaterial.CAST_IRON, deckHeight: 205, siamesedCylinders: false, openDeck: true, cylinderBoreSpacing: 85, mainBearingCount: 5, oilingSystem: OilingSystemType.WET_SUMP, coolingSystem: CoolingSystemType.LIQUID }, 
                 headConfig: { material: HeadMaterial.ALUMINUM, combustionChamberType: CombustionChamberType.PENTROOF, valvesPerCylinder: 2, combustionChamberVolume: 35, valveConfig: { intake: { count: 1, diameter: [33], angle: 18 }, exhaust: { count: 1, diameter: [29], angle: 18 } }, portConfig: { intake: { type: PortType.STANDARD, flowRating: 150 }, exhaust: { type: PortType.STANDARD, flowRating: 120 } } }, 
                 camConfig: { duration: { intake: 230, exhaust: 230 }, lift: { intake: 8.5, exhaust: 8.5 }, lobeSeparationAngle: 114, advanceTiming: 2 }, 
                 inductionConfig: { intakeConfig: { type: IntakeType.STANDARD, runnerLength: 250, runnerDiameter: 35, plenumVolume: 1800 } }, 
                 fuelSystemConfig: { injectorSize: 180, fuelPressure: 300, fuelDeliveryType: 'returnless' }, 
                 exhaustConfig: { headerType: HeaderType.CAST_LOG, primaryTubeLength: 0, primaryTubeDiameter: 0, catalyticConverterType: CatalyticConverterType.THREE_WAY, mufflerType: MufflerType.BAFFLED, bypassValve: false }, 
                 weight: 125, manufacturingCost: 2500, idleSpeed: 850, 
                 tuningConfig: { targetAFR: 14.7, baseIgnitionTiming: 8 } 
             } as EngineConfig,
             'v8-muscle': { 
                 name: 'Muscle V8', engineCode: 'V8M', displacement: 6162, bore: 103.25, stroke: 92, compressionRatio: 10.0, redline: 6600, layout: EngineLayout.V90, cylinderCount: 8, cylinderBankAngle: 90, firingOrder: [1,8,7,2,6,5,4,3], valveTrain: ValveTrainType.PUSHROD, vvt: VVTType.NONE, vvl: VVLType.NONE, induction: InductionType.NATURALLY_ASPIRATED, fuelSystem: FuelSystemType.MULTI_POINT_INJECTION, fuelType: FuelType.PREMIUM_GASOLINE, valveCount: 16, inductionPressure: 1.0,
                 blockConfig: { material: BlockMaterial.CAST_IRON, deckHeight: 234, siamesedCylinders: true, openDeck: false, cylinderBoreSpacing: 111.76, mainBearingCount: 5, oilingSystem: OilingSystemType.WET_SUMP, coolingSystem: CoolingSystemType.LIQUID }, 
                 headConfig: { material: HeadMaterial.ALUMINUM, combustionChamberType: CombustionChamberType.WEDGE, valvesPerCylinder: 2, combustionChamberVolume: 70, valveConfig: { intake: { count: 1, diameter: [52.8], angle: 18 }, exhaust: { count: 1, diameter: [40.6], angle: 18 } }, portConfig: { intake: { type: PortType.STANDARD, flowRating: 280 }, exhaust: { type: PortType.STANDARD, flowRating: 220 } } }, 
                 camConfig: { duration: { intake: 260, exhaust: 268 }, lift: { intake: 12.5, exhaust: 12.5 }, lobeSeparationAngle: 112, advanceTiming: 4 }, 
                 inductionConfig: { intakeConfig: { type: IntakeType.PERFORMANCE, runnerLength: 150, runnerDiameter: 50, plenumVolume: 4000 } }, 
                 fuelSystemConfig: { injectorSize: 450, fuelPressure: 400, fuelDeliveryType: 'return'}, 
                 exhaustConfig: { headerType: HeaderType.LONG_TUBULAR, primaryTubeLength: 700, primaryTubeDiameter: 45, catalyticConverterType: CatalyticConverterType.HIGH_FLOW_THREE_WAY, mufflerType: MufflerType.STRAIGHT_THROUGH, bypassValve: false }, 
                 weight: 210, manufacturingCost: 5500, idleSpeed: 750, 
                 tuningConfig: { targetAFR: 12.8, baseIgnitionTiming: 15 } 
             } as EngineConfig,
             // Add more presets as needed
        };
         console.log("Loaded presets:", Object.keys(this.presetConfigs));
     }

    /** Loads a preset configuration */
    private loadPresetConfig(presetName: string): void {
        const preset = this.presetConfigs[presetName]; if (!preset) { console.error(`Preset "${presetName}" not found.`); return; }
        if (this.unsavedChanges && !confirm('You have unsaved changes. Load preset anyway?')) { return; }
        // Deep merge preset onto a default config structure might be safer
        // For now, simple overwrite assuming presets are complete
        this.config = JSON.parse(JSON.stringify(preset)); // Load a deep copy
        this.simulator.updateConfig(this.config); 
        this.undoStack = [JSON.parse(JSON.stringify(this.config))]; // Reset undo stack with loaded preset
        this.redoStack = [];
        this.updateUndoRedoButtons(); 
        this.updateAllDisplays(); // Update everything after loading
        this.unsavedChanges = false; 
        this.updateStatusMessage(`Loaded preset: ${this.config.name}`);
    }
    
    // --- ENGINE STATE ---
    /** Toggles engine running state */
     private toggleEngine(): void {
        const button = document.getElementById('start-engine-btn'); if (!button) return;
        if (this.engineRunning) {
            this.simulator.stopEngine(); this.engineRunning = false; button.innerHTML = `<i class="fa fa-play"></i> Start Engine`; this.updateStatusMessage('Engine stopped');
        } else {
            // Perform simulation before starting to catch immediate errors
            try {
                const initialPerf = this.simulator.simulatePerformance();
                 if (!initialPerf || (initialPerf.power && Math.max(...initialPerf.power) < 0.01)) {
                    this.updateStatusMessage('Engine non-functional. Cannot start.');
                     alert('Engine configuration appears non-functional (Zero Output). Cannot start engine. Please check parameters.');
                     return; // Don't start the engine
                 }
            } catch (simError: any) {
                 this.updateStatusMessage(`Simulation Error: ${simError.message}`);
                 alert(`Cannot start engine due to simulation error: ${simError.message}`);
                 return; // Don't start the engine
            }
            // If simulation is okay, proceed to start
            this.simulator.startEngine(this.currentRPM); this.engineRunning = true; button.innerHTML = `<i class="fa fa-stop"></i> Stop Engine`; this.updateStatusMessage(`Engine running at ${this.currentRPM} RPM`);
        }
    }

    // --- CHARTING AND STATS UPDATES --- 
    private initializeCharts(): void { 
        console.log('UI: Initializing charts...'); 
        // Ensure canvas elements exist before creating charts
        if (document.getElementById('power-torque-chart') && document.getElementById('thermal-chart')) {
            this.updatePowerTorqueChart(); 
            this.updateThermalChart(); 
        } else {
            console.warn("UI: Chart canvas elements not found at initialization.");
        }
    }
    
    /** Updates all UI elements reflecting the current engine config and performance */
    private updateAllDisplays(): void {
        console.log("UI: Updating all displays...");
        // Update status bar config name first, as it's high level
        const configNameSpan = document.getElementById('config-name');
        if (configNameSpan) configNameSpan.textContent = this.config.name;
         
        // Update RPM slider max based on redline - check element exists
         const rpmSlider = document.getElementById('rpm-slider') as HTMLInputElement;
         if (rpmSlider) {
             rpmSlider.max = this.config.redline.toString();
             // If current RPM exceeds new redline, clamp it
             if (Number(rpmSlider.value) > this.config.redline) {
                 rpmSlider.value = this.config.redline.toString();
                 const rpmDisplay = document.getElementById('rpm-display');
                 if (rpmDisplay) rpmDisplay.textContent = rpmSlider.value;
                 this.currentRPM = this.config.redline;
                  if (this.engineRunning) this.simulator.setRPM(this.currentRPM); // Update simulator if running
             }
         }
         
        this.updatePerformanceStats(); // Update stats display (should be safe now)
        this.updateCharts(); // Then update charts

         // Refresh content of the currently active tab 
        if (this.currentTab) { 
            this.updateTabContent(this.currentTab); 
        }
        
         // Re-initialize tooltips for any new elements added in updateTabContent
         // Might be redundant if called in initializeUI, but safe to call again.
         // this.initializeTooltips(); 
    }
    
    /** Updates performance stats display in the footer toolbar */
     private updatePerformanceStats(): void {
        console.log("UI: Updating performance stats...");

        // Remove Defer DOM access
        // setTimeout(() => {
            const statsContainer = document.getElementById('engine-stats');
            if (!statsContainer) {
                 console.error("UI Error: #engine-stats container not found!");
                 return;
            }

            try {
                const performance = this.simulator.simulatePerformance();
                if (!performance) {
                    statsContainer.innerHTML = `<div class="error-message">Simulation Error: No performance data returned.</div>`;
                    return;
                }

                const powerData = performance.power || [];
                const torqueData = performance.torque || [];
                const efficiencyData = performance.efficiency || [];
                const bsfcData = performance.brakeSpecificFuelConsumption || [];
                const co2Data = performance.emissions?.co2 || [];
                const rpmValues = this.simulator.getRpmValues() || [];

                const peakPower = powerData.length > 0 ? Math.max(...powerData) : 0;
                const peakTorque = torqueData.length > 0 ? Math.max(...torqueData) : 0;

                // Check if simulation resulted in effectively zero output
                if (peakPower < 0.01 && peakTorque < 0.01 && powerData.length > 0) {
                    // Display warning message directly inside the stats container
                     statsContainer.innerHTML = `<div class="warning-message">Engine configuration appears non-functional (Zero Output). Check parameters.</div>`;
                    return; // Stop here and show the warning
                }

                // Proceed with normal stats display if output is valid
                const peakPowerIndex = powerData.indexOf(peakPower);
                const peakTorqueIndex = torqueData.indexOf(peakTorque);
                const peakPowerRPM = peakPowerIndex !== -1 && rpmValues.length > peakPowerIndex ? rpmValues[peakPowerIndex] : 0;
                const peakTorqueRPM = peakTorqueIndex !== -1 && rpmValues.length > peakTorqueIndex ? rpmValues[peakTorqueIndex] : 0;
                const avgEfficiency = efficiencyData.length > 0 ? efficiencyData.reduce((a: number, b: number) => a + b, 0) / efficiencyData.length : 0;
                // Find BSFC at peak power RPM, default to last value if not found
                const bsfcAtPeakPower = peakPowerIndex !== -1 && bsfcData.length > peakPowerIndex ? bsfcData[peakPowerIndex] : (bsfcData.length > 0 ? bsfcData[bsfcData.length - 1] : 0);
                const lastCo2 = co2Data.length > 0 ? co2Data[co2Data.length - 1] : 0; // Use last CO2 value as approximation

                // Populate stats normally if output is non-zero
                 // Note: Using stats-grid class directly on the container now
                statsContainer.innerHTML = `
                    <div class="stat-item"><div class="stat-label">Peak Power</div><div class="stat-value">${peakPower.toFixed(1)} kW (${Math.round(peakPower * 1.341)} hp)</div><div class="stat-detail">@ ${peakPowerRPM.toLocaleString()} RPM</div></div> 
                    <div class="stat-item"><div class="stat-label">Peak Torque</div><div class="stat-value">${peakTorque.toFixed(1)} Nm</div><div class="stat-detail">@ ${peakTorqueRPM.toLocaleString()} RPM</div></div> 
                    <div class="stat-item"><div class="stat-label">Power/Weight</div><div class="stat-value">${performance.powerToWeight?.toFixed(2) ?? 'N/A'} kW/kg</div></div> 
                    <div class="stat-item"><div class="stat-label">Specific Power</div><div class="stat-value">${performance.specificPower?.toFixed(2) ?? 'N/A'} kW/L</div></div> 
                    <div class="stat-item"><div class="stat-label">Reliability</div><div class="stat-value">${performance.reliability?.toFixed(0) ?? 'N/A'}%</div></div> 
                    <div class="stat-item"><div class="stat-label">Durability</div><div class="stat-value">${performance.durability?.toFixed(0) ?? 'N/A'}%</div></div> 
                    <div class="stat-item"><div class="stat-label">Avg Efficiency</div><div class="stat-value">${avgEfficiency.toFixed(1)}%</div></div> 
                    <div class="stat-item"><div class="stat-label">BSFC (Peak Pwr)</div><div class="stat-value">${bsfcAtPeakPower.toFixed(1)} g/kWh</div></div> 
                    <div class="stat-item"><div class="stat-label">CO₂ (Approx)</div><div class="stat-value">${lastCo2.toFixed(1)} g/km</div></div> 
                    <div class="stat-item"><div class="stat-label">Weight</div><div class="stat-value">${this.config.weight?.toFixed(1) ?? 'N/A'} kg</div></div> 
                    <div class="stat-item"><div class="stat-label">Cost</div><div class="stat-value">$${this.config.manufacturingCost?.toLocaleString() ?? 'N/A'}</div></div>`;

            } catch (error: any) {
                console.error("Error during simulation or stats update:", error);
                // Ensure statsContainer is still accessible in catch block if needed
                if (statsContainer) { 
                     statsContainer.innerHTML = `<div class="error-message">Sim Error: ${error.message || 'Unknown simulation failure.'}</div>`;
                }
            }
        // }, 0);
    }
    
    /** Updates all charts with current data */
    private updateCharts(): void { 
        console.log("UI: Updating charts..."); 
        this.updatePowerTorqueChart(); 
        this.updateThermalChart(); 
    }
    
    /** Updates the power/torque chart */
     private updatePowerTorqueChart(): void {
        const canvas = document.getElementById('power-torque-chart') as HTMLCanvasElement; if (!canvas) return;
        const performance = this.simulator.simulatePerformance(); const rpmValues = this.simulator.getRpmValues() || []; const powerData = performance?.power || []; const torqueData = performance?.torque || [];
        
        // Destroy chart if no data
        if (!rpmValues.length || !powerData.length || !torqueData.length) { 
            if (this.charts['powerTorque']) { 
                this.charts['powerTorque'].destroy(); 
                delete this.charts['powerTorque']; 
            } 
            return; 
        }

        // Update existing chart data
        if (this.charts['powerTorque']) { 
            const chart = this.charts['powerTorque']; 
            chart.data.labels = rpmValues; 
            chart.data.datasets[0].data = powerData; 
            chart.data.datasets[1].data = torqueData; 
            chart.update(); 
            return; 
        }

        // Create new chart if it doesn't exist
        this.charts['powerTorque'] = new Chart(canvas, { 
            type: 'line', 
            data: { 
                labels: rpmValues, 
                datasets: [ 
                    { label: 'Power (kW)', data: powerData, borderColor: '#e74c3c', backgroundColor: 'rgba(231, 76, 60, 0.1)', borderWidth: 2, fill: true, pointRadius: 0, tension: 0.4, yAxisID: 'y' }, 
                    { label: 'Torque (Nm)', data: torqueData, borderColor: '#3498db', backgroundColor: 'rgba(52, 152, 219, 0.1)', borderWidth: 2, fill: true, pointRadius: 0, tension: 0.4, yAxisID: 'y1' } 
                ] 
            }, 
            options: { 
                responsive: true, 
                maintainAspectRatio: false, 
                interaction: { mode: 'index', intersect: false }, 
                plugins: { 
                    tooltip: { enabled: true }, 
                    legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } },
                    title: { display: true, text: 'Power & Torque Curves' } // Correct placement for title
                }, 
                scales: { 
                    x: { type: 'linear', title: { display: true, text: 'RPM' }, grid: { display: false }, ticks: { maxTicksLimit: 10 } }, 
                    y: { position: 'left', title: { display: true, text: 'Power (kW)' }, beginAtZero: true, grid: { color: 'rgba(255, 255, 255, 0.05)' } }, 
                    y1: { position: 'right', title: { display: true, text: 'Torque (Nm)' }, beginAtZero: true, grid: { display: false } } 
                } 
            } 
        });
    }
    
    /** Updates the thermal chart */
     private updateThermalChart(): void {
        const canvas = document.getElementById('thermal-chart') as HTMLCanvasElement; if (!canvas) return;
        const performance = this.simulator.simulatePerformance(); const rpmValues = this.simulator.getRpmValues() || []; const temps = performance?.temperatures;
        
        // Destroy chart if no data
        if (!temps || !rpmValues.length) { 
            if (this.charts['thermal']) { 
                this.charts['thermal'].destroy(); 
                delete this.charts['thermal']; 
            } 
            return; 
        }
        
        const colors = { cylinder: '#ff6384', exhaust: '#ff9f40', oil: '#ffcd56', coolant: '#4bc0c0', intake: '#36a2eb' };
        const datasets = [ 
            { label: 'Cylinder (°C)', data: temps.cylinder || [], borderColor: colors.cylinder, yAxisID: 'y' }, 
            { label: 'Exhaust (°C)', data: temps.exhaust || [], borderColor: colors.exhaust, yAxisID: 'y' }, 
            { label: 'Oil (°C)', data: temps.oil || [], borderColor: colors.oil, yAxisID: 'y' }, 
            { label: 'Coolant (°C)', data: temps.coolant || [], borderColor: colors.coolant, yAxisID: 'y' }, 
            { label: 'Intake (°C)', data: temps.intake || [], borderColor: colors.intake, yAxisID: 'y' } 
        ].map(ds => ({ ...ds, borderWidth: 2, pointRadius: 0, tension: 0.1, fill: false }));
        
        // Update existing chart data
        if (this.charts['thermal']) { 
            const chart = this.charts['thermal']; 
            chart.data.labels = rpmValues; 
            // Update datasets carefully
            chart.data.datasets.forEach((existingDS, index) => { 
                if (datasets[index]) { 
                    existingDS.data = datasets[index].data; 
                    existingDS.label = datasets[index].label; 
                    existingDS.borderColor = datasets[index].borderColor; 
                } 
            }); 
            // Handle potential changes in number of datasets (though unlikely here)
            if (chart.data.datasets.length > datasets.length) { chart.data.datasets.splice(datasets.length); } 
            else if (chart.data.datasets.length < datasets.length) { for (let i = chart.data.datasets.length; i < datasets.length; i++) { chart.data.datasets.push(datasets[i]); } } 
            chart.update(); 
            return; 
        }

        // Create new chart if it doesn't exist
        this.charts['thermal'] = new Chart(canvas, { 
            type: 'line', 
            data: { labels: rpmValues, datasets: datasets }, 
            options: { 
                responsive: true, 
                maintainAspectRatio: false, 
                interaction: { mode: 'index', intersect: false }, 
                plugins: { 
                    title: { display: true, text: 'Component Temperatures' }, 
                    tooltip: { enabled: true }, 
                    legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } } 
                }, 
                scales: { 
                    x: { type: 'linear', title: { display: true, text: 'RPM' }, grid: { display: false }, ticks: { maxTicksLimit: 10 } }, 
                    y: { position: 'left', title: { display: true, text: 'Temperature (°C)' }, beginAtZero: false, grid: { color: 'rgba(255, 255, 255, 0.05)' } } 
                } 
            } 
        });
    }
    
    // --- CONFIG UPDATE ---
    /** Deep merges partial config updates and triggers necessary updates */
    private updateConfig(partialConfig: DeepPartial<EngineConfig>, pushToUndo: boolean = true): void {
        if (pushToUndo) { this.pushToUndoStack(); }
        
        // Simple deep merge function (can be replaced with lodash.merge if preferred)
        const mergeDeep = (target: any, source: any): any => {
            const output = { ...target };
            const isObject = (item: any): boolean => (item && typeof item === 'object' && !Array.isArray(item));
            if (isObject(target) && isObject(source)) {
                Object.keys(source).forEach(key => {
                    const sourceValue = source[key];
                    if (isObject(sourceValue)) {
                        // If target has the key and it's an object, recurse, otherwise assign source value
                        output[key] = (key in target && isObject(target[key])) ? mergeDeep(target[key], sourceValue) : sourceValue;
                    } else if (sourceValue !== undefined) { // Assign non-object values (unless undefined)
                        output[key] = sourceValue; 
                    }
                });
            }
            return output;
        };

        this.config = mergeDeep(this.config, partialConfig);
        this.simulator.updateConfig(this.config); // Update simulator with new config
        this.updateAllDisplays(); // Refresh UI
        this.unsavedChanges = true;
        this.updateStatusMessage('Engine configuration updated');
    }
    
    /** Updates only the tuning configuration part */
    private updateTuningConfig(partialTuningConfig: Partial<TuningConfig>): void {
        const currentTuningConfig = this.config.tuningConfig || { targetAFR: 14.7, baseIgnitionTiming: 10 };
        // Use updateConfig to merge the tuning part, ensuring undo/display updates happen
        this.updateConfig({ tuningConfig: { ...currentTuningConfig, ...partialTuningConfig } });
    }

    // --- UI Creation Methods --- 
    
    /** Creates the main HTML layout for the application */
    private createMainLayout(): void {
         const appContainer = document.getElementById('app-container');
        if (!appContainer) { console.error("App container not found!"); return; }
        appContainer.innerHTML = ''; // Clear any previous content

        // Create header
        const header = document.createElement('header'); header.className = 'app-header';
         header.innerHTML = `
            <div class="logo">
                <svg width="32" height="32" viewBox="0 0 32 32"><path fill="#e74c3c" d="M16,0 C24.8366,0 32,7.16344 32,16 C32,24.8366 24.8366,32 16,32 C7.16344,32 0,24.8366 0,16 C0,7.16344 7.16344,0 16,0 Z M16,8 C11.5817,8 8,11.5817 8,16 C8,20.4183 11.5817,24 16,24 C20.4183,24 24,20.4183 24,16 C24,11.5817 20.4183,8 16,8 Z"></path></svg>
                <h1>Advanced Engine Designer</h1>
            </div>
            <div class="app-controls">
                <button id="new-engine-btn" class="icon-button" data-tooltip="New Engine"><i class="fa fa-file"></i></button>
                <button id="save-engine-btn" class="icon-button" data-tooltip="Save Engine"><i class="fa fa-save"></i></button>
                <button id="load-engine-btn" class="icon-button" data-tooltip="Load Engine"><i class="fa fa-folder-open"></i></button>
                <button id="undo-btn" class="icon-button" data-tooltip="Undo" disabled><i class="fa fa-undo"></i></button>
                <button id="redo-btn" class="icon-button" data-tooltip="Redo" disabled><i class="fa fa-redo"></i></button>
                <div class="spacer"></div>
                <button id="settings-btn" class="icon-button" data-tooltip="Settings"><i class="fa fa-cog"></i></button>
                <button id="help-btn" class="icon-button" data-tooltip="Help"><i class="fa fa-question-circle"></i></button>
            </div>`;
        appContainer.appendChild(header);

        // Create main content area
        const mainContent = document.createElement('div'); mainContent.className = 'main-content';
        // Create 3D view container
        const viewContainer = document.createElement('div'); viewContainer.className = 'view-container';
        viewContainer.innerHTML = `
            <div id="engine-container" class="engine-view"></div>
            <div class="view-controls"> <button id="rotate-view-btn" class="view-btn" data-tooltip="Rotate View"><i class="fa fa-sync"></i></button> <button id="pan-view-btn" class="view-btn" data-tooltip="Pan View"><i class="fa fa-arrows-alt"></i></button> <button id="zoom-view-btn" class="view-btn" data-tooltip="Zoom View"><i class="fa fa-search-plus"></i></button> <button id="reset-view-btn" class="view-btn" data-tooltip="Reset View"><i class="fa fa-home"></i></button> <div class="view-spacer"></div> <button id="cutaway-view-btn" class="view-btn" data-tooltip="Cutaway View"><i class="fa fa-cut"></i></button> <button id="exploded-view-btn" class="view-btn" data-tooltip="Exploded View"><i class="fa fa-cubes"></i></button> <button id="xray-view-btn" class="view-btn" data-tooltip="X-Ray View"><i class="fa fa-x-ray"></i></button> <button id="thermal-view-btn" class="view-btn" data-tooltip="Thermal View"><i class="fa fa-fire"></i></button> </div>`;
        mainContent.appendChild(viewContainer);
        // Create UI panels container (Tabs + Results Panel)
        const panelsContainer = document.createElement('div');
        panelsContainer.className = 'panels-container'; // Use flexbox for this

        // Create UI panels container (Tabs + Results Panel)
        const uiPanels = document.createElement('div'); uiPanels.className = 'ui-panels'; // This will be a flex item
        uiPanels.innerHTML = `
            <div class="tabs-container" id="tabs-container"> <!-- Flex item -->
                <div class="tabs-header"> 
                    <button class="tab-btn active" data-tab="overview">Overview</button> 
                    <button class="tab-btn" data-tab="engine-block">Block & Core</button> 
                    <button class="tab-btn" data-tab="valve-train">Valve Train</button> 
                    <button class="tab-btn" data-tab="induction">Induction</button> 
                    <button class="tab-btn" data-tab="exhaust">Exhaust</button> 
                    <button class="tab-btn" data-tab="fuel-system">Fuel System</button> 
                    <button class="tab-btn" data-tab="components">Components</button> 
                    <button class="tab-btn" data-tab="tuning">Tuning</button> 
                    <button class="tab-btn" data-tab="testing">Testing</button> 
                </div> 
                <div class="tabs-content"> 
                    <div id="overview-tab" class="tab-content active"></div> 
                    <div id="engine-block-tab" class="tab-content"></div> 
                    <div id="valve-train-tab" class="tab-content"></div> 
                    <div id="induction-tab" class="tab-content"></div> 
                    <div id="exhaust-tab" class="tab-content"></div> 
                    <div id="fuel-system-tab" class="tab-content"></div> 
                    <div id="components-tab" class="tab-content"></div> 
                    <div id="tuning-tab" class="tab-content"></div> 
                    <div id="testing-tab" class="tab-content"></div> 
                </div> 
            </div>
            <div class="resize-handle" id="resize-handle"></div> <!-- Resizer -->
            <div class="results-panel" id="results-panel"> <!-- Flex item -->
                <div class="panel-header"> 
                    <h3>Engine Performance</h3> 
                    <div class="panel-controls"> 
                        <button id="expand-results-btn" class="panel-btn" data-tooltip="Expand"><i class="fa fa-expand-alt"></i></button> 
                        <button id="export-results-btn" class="panel-btn" data-tooltip="Export"><i class="fa fa-download"></i></button> 
                    </div> 
                </div> 
                <div class="charts-container"> 
                    <div class="chart-wrapper"><canvas id="power-torque-chart"></canvas></div> 
                    <div class="chart-wrapper" style="margin-top: 15px;"><canvas id="thermal-chart"></canvas></div> 
                    <!-- Stats display removed from here --> 
                </div> 
            </div>`;
        
        panelsContainer.appendChild(uiPanels); // Add uiPanels to the flex container
        mainContent.appendChild(viewContainer); // View container might stay outside flex or be part of it
        mainContent.appendChild(panelsContainer); // Add panels container to main content

        appContainer.appendChild(mainContent);

        // Create footer programmatically
        const footer = document.createElement('footer');
        footer.className = 'app-footer';

        const performanceToolbar = document.createElement('div');
        performanceToolbar.id = 'performance-toolbar';
        performanceToolbar.className = 'performance-toolbar';

        const engineStats = document.createElement('div');
        engineStats.id = 'engine-stats'; // ID for the stats container
        engineStats.className = 'stats-grid';
        performanceToolbar.appendChild(engineStats);
        footer.appendChild(performanceToolbar);

        const engineControls = document.createElement('div');
        engineControls.className = 'engine-controls';

        const startButton = document.createElement('button');
        startButton.id = 'start-engine-btn';
        startButton.className = 'control-btn';
        startButton.innerHTML = '<i class="fa fa-play"></i> Start Engine'; // Keep innerHTML for icon+text
        engineControls.appendChild(startButton);

        const rpmControlDiv = document.createElement('div');
        rpmControlDiv.className = 'rpm-control';
        const rpmLabel = document.createElement('span');
        rpmLabel.textContent = 'RPM:';
        const rpmSliderInput = document.createElement('input');
        rpmSliderInput.type = 'range';
        rpmSliderInput.id = 'rpm-slider'; // ID for slider
        rpmSliderInput.min = '500';
        rpmSliderInput.max = this.config.redline.toString();
        rpmSliderInput.step = '100';
        rpmSliderInput.value = this.currentRPM.toString();
        const rpmDisplaySpan = document.createElement('span');
        rpmDisplaySpan.id = 'rpm-display'; // ID for display
        rpmDisplaySpan.textContent = this.currentRPM.toString();
        rpmControlDiv.appendChild(rpmLabel);
        rpmControlDiv.appendChild(rpmSliderInput);
        rpmControlDiv.appendChild(rpmDisplaySpan);
        engineControls.appendChild(rpmControlDiv);
        footer.appendChild(engineControls);

        const statusBar = document.createElement('div');
        statusBar.className = 'status-bar';
        const statusMessageSpan = document.createElement('span');
        statusMessageSpan.id = 'status-message';
        statusMessageSpan.textContent = 'Ready';
        const configNameSpan = document.createElement('span');
        configNameSpan.id = 'config-name';
        configNameSpan.textContent = this.config.name;
        statusBar.appendChild(statusMessageSpan);
        statusBar.appendChild(configNameSpan);
        footer.appendChild(statusBar);

        // Append the fully constructed footer
        appContainer.appendChild(footer);

         console.log("UI: Main layout created.");

         // --- Add hidden tooltip element --- 
         const tooltipElement = document.createElement('div');
         tooltipElement.id = 'custom-tooltip';
         appContainer.appendChild(tooltipElement);
         // --- End tooltip element --- 
    }

    /** Creates the UI tab system and attaches listeners */
    private createTabSystem(): void {
         const tabButtons = document.querySelectorAll('.tab-btn');
         const tabContents = document.querySelectorAll('.tab-content');
         if (!tabButtons.length || !tabContents.length) {
             console.error("UI Error: Tab buttons or content areas not found.");
             return;
         }
         tabButtons.forEach(button => {
             button.addEventListener('click', () => {
                 const tabName = button.getAttribute('data-tab');
                 if (!tabName) return;
                 // Deactivate all buttons and content
                 tabButtons.forEach(btn => btn.classList.remove('active'));
                 tabContents.forEach(content => content.classList.remove('active'));
                 // Activate clicked button and corresponding content
                 button.classList.add('active');
                 const activeContent = document.getElementById(`${tabName}-tab`);
                 if (activeContent) {
                      activeContent.classList.add('active');
                      this.currentTab = tabName;
                      this.updateTabContent(tabName); // Refresh content when tab becomes active
                 } else {
                     console.error(`UI Error: Tab content for '${tabName}' not found.`);
                 }
             });
         });
         // Ensure the default tab's content is loaded initially
         this.updateTabContent('overview'); 
         console.log("UI: Tab system created.");
    }

    /** Updates the content of a specific tab by calling its creation function */
     private updateTabContent(tabName: string): void {
        console.log(`UI: Attempting to update tab content for: ${tabName}`);
        const tabContent = document.getElementById(`${tabName}-tab`);
        if (!tabContent) { console.error(`UI Error: Could not find tab content element for ${tabName}-tab`); return; }
        
        // Clear previous content before adding new content
        tabContent.innerHTML = ''; 
        console.log(`UI: Cleared innerHTML for ${tabName}-tab`);

        // Call the specific function to create content for the selected tab
        switch (tabName) {
            case 'overview': this.createOverviewTab(tabContent); break;
            case 'engine-block': this.createEngineBlockTab(tabContent); break;
            case 'valve-train': this.createValveTrainTab(tabContent); break;
            case 'induction': this.createInductionTab(tabContent); break;
            case 'exhaust': this.createExhaustTab(tabContent); break;
            case 'fuel-system': this.createFuelSystemTab(tabContent); break;
            case 'components': this.createComponentsTab(tabContent); break;
            case 'tuning': this.createTuningTab(tabContent); break;
            case 'testing': this.createTestingTab(tabContent); break;
            default: console.error(`UI Error: Unknown tab name '${tabName}'`);
        }
        // Re-initialize tooltips for the newly added content within the tab
        this.initializeTooltips(tabContent);
        console.log(`UI: Finished populating ${tabName}-tab`);
    }

    /** Sets up global event listeners (for elements outside tabs) */
    private setupEventListeners(): void {
        console.log('UI: Setting up global event listeners...');
        
        // RPM Slider listener - REMOVE DEFER
        // setTimeout(() => { 
            const rpmSlider = document.getElementById('rpm-slider') as HTMLInputElement;
            const rpmDisplay = document.getElementById('rpm-display');
            if (rpmSlider && rpmDisplay) {
                rpmSlider.addEventListener('input', () => {
                    rpmDisplay.textContent = rpmSlider.value;
                    this.currentRPM = parseInt(rpmSlider.value);
                    if (this.engineRunning) { this.simulator.setRPM(this.currentRPM); }
                });
            } else {
                // Log error here if still not found
                console.error("UI Error: RPM slider or display not found."); 
            }
        // }, 0); 

        // Header/Footer button listeners (These should be fine as they are higher up)
        document.getElementById('undo-btn')?.addEventListener('click', () => this.undo());
        document.getElementById('redo-btn')?.addEventListener('click', () => this.redo());
        document.getElementById('start-engine-btn')?.addEventListener('click', () => this.toggleEngine());
        document.getElementById('new-engine-btn')?.addEventListener('click', () => alert('New Engine action placeholder'));
        document.getElementById('save-engine-btn')?.addEventListener('click', () => alert('Save Engine action placeholder'));
        document.getElementById('load-engine-btn')?.addEventListener('click', () => alert('Load Engine action placeholder'));
        document.getElementById('settings-btn')?.addEventListener('click', () => alert('Settings action placeholder'));
        document.getElementById('help-btn')?.addEventListener('click', () => alert('Help action placeholder'));
        
         console.log('UI: Global event listeners set up.');
    }
    
    // --- RESIZABLE PANEL LOGIC ---
    /** Sets up the resizable panel functionality */
    private setupResizablePanels(): void {
        const handle = document.getElementById('resize-handle');
        const leftPanel = document.getElementById('tabs-container');
        const rightPanel = document.getElementById('results-panel');
        const container = document.querySelector('.ui-panels'); // The flex container

        if (!handle || !leftPanel || !rightPanel || !container) {
            console.error("Resizable panel elements not found.");
            return;
        }

        let startX: number;
        let startLeftWidth: number;
        let startRightWidth: number;

        const onMouseMove = (e: MouseEvent) => {
            if (!this.isResizing) return;

            const dx = e.clientX - startX;
            const containerWidth = container.clientWidth;

            let newLeftWidth = startLeftWidth + dx;
            let newRightWidth = startRightWidth - dx;

            // Basic constraints (e.g., min width 200px)
            const minWidth = 200;
            if (newLeftWidth < minWidth) {
                newLeftWidth = minWidth;
                newRightWidth = containerWidth - newLeftWidth - handle.offsetWidth;
            }
            if (newRightWidth < minWidth) {
                newRightWidth = minWidth;
                newLeftWidth = containerWidth - newRightWidth - handle.offsetWidth;
            }
            
            // Prevent exceeding container bounds (might need adjustment based on flex props)
            if (newLeftWidth + newRightWidth + handle.offsetWidth > containerWidth) {
                 // If total width exceeds container, adjust one side
                 newLeftWidth = containerWidth - newRightWidth - handle.offsetWidth;
            }

            leftPanel.style.width = `${newLeftWidth}px`;
            rightPanel.style.width = `${newRightWidth}px`;
            // Use flex-grow/shrink 0 to maintain fixed widths during resize
            leftPanel.style.flexGrow = '0';
            leftPanel.style.flexShrink = '0';
            rightPanel.style.flexGrow = '0';
            rightPanel.style.flexShrink = '0';

            // Prevent text selection during drag
            e.preventDefault();
        };

        const onMouseUp = () => {
            if (!this.isResizing) return;
            this.isResizing = false;
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.body.style.cursor = 'default'; // Reset cursor
             container.classList.remove('resizing'); // Optional: remove styling class
             // Trigger chart resize after resizing stops
             Object.values(this.charts).forEach(chart => chart.resize()); 
        };

        handle.addEventListener('mousedown', (e: MouseEvent) => {
            this.isResizing = true;
            startX = e.clientX;
            startLeftWidth = leftPanel.offsetWidth;
            startRightWidth = rightPanel.offsetWidth;
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
            document.body.style.cursor = 'ew-resize'; // Change cursor
            container.classList.add('resizing'); // Optional: add styling class
            e.preventDefault(); // Prevent default drag behavior
        });
    }

    // --- TAB CONTENT IMPLEMENTATION --- 
    
    /** Creates content for the Overview tab */
    private createOverviewTab(container: HTMLElement): void {
        console.log(`UI: Running createOverviewTab...`);
        container.innerHTML = `
            <div class="parameter-card"> <div class="card-header"><h3>Engine Configuration</h3></div> <div class="card-content"> <div class="parameter-row"> ${this.createLabelWithTooltip('engine-name', 'Engine Name', 'Display name for your engine design.')} <input type="text" id="engine-name" value="${this.config.name}"> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('engine-code', 'Engine Code', 'A short code or identifier (e.g., I4D, V8M).')} <input type="text" id="engine-code" value="${this.config.engineCode || ''}"> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('engine-layout', 'Engine Layout', 'Arrangement of cylinders (Inline, V, Boxer/Flat). VR=Narrow V, U=Twin Bank Inline. Affects balance, size, and packaging.')} <select id="engine-layout">${this.createOptionsFromEnum(EngineLayout, this.config.layout)}</select> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('cylinder-count', 'Cylinder Count', 'Total number of cylinders. More cylinders generally mean smoother power but higher complexity and size.')} <div class="slider-with-input"><input type="range" id="cylinder-count-slider" min="1" max="16" value="${this.config.cylinderCount}"><input type="number" id="cylinder-count" min="1" max="16" value="${this.config.cylinderCount}"></div> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('displacement', 'Displacement (cc)', 'Total volume swept by all pistons. Larger displacement generally means more torque potential.')} <div class="slider-with-input"><input type="range" id="displacement-slider" min="250" max="8000" step="10" value="${this.config.displacement}"><input type="number" id="displacement" min="250" max="8000" step="10" value="${this.config.displacement}"></div> </div> </div> </div>
            <div class="parameter-card"> <div class="card-header"><h3>Cylinder Dimensions</h3></div> <div class="card-content"> <div class="parameter-row"> ${this.createLabelWithTooltip('bore', 'Bore (mm)', 'Diameter of each cylinder. Larger bore allows bigger valves, favouring high RPM power.')} <div class="slider-with-input"><input type="range" id="bore-slider" min="60" max="120" step="0.1" value="${this.config.bore}"><input type="number" id="bore" min="60" max="120" step="0.1" value="${this.config.bore}"></div> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('stroke', 'Stroke (mm)', 'Distance the piston travels. Longer stroke increases displacement and torque, favouring low RPM power.')} <div class="slider-with-input"><input type="range" id="stroke-slider" min="60" max="120" step="0.1" value="${this.config.stroke}"><input type="number" id="stroke" min="60" max="120" step="0.1" value="${this.config.stroke}"></div> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('compression-ratio', 'Compression Ratio', 'Ratio of cylinder volume at BDC vs TDC. Higher ratio increases efficiency and power but requires higher octane fuel.')} <div class="slider-with-input"><input type="range" id="compression-ratio-slider" min="7" max="15" step="0.1" value="${this.config.compressionRatio}"><input type="number" id="compression-ratio" min="7" max="15" step="0.1" value="${this.config.compressionRatio}"></div> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('redline', 'Redline (RPM)', 'Maximum safe engine speed. Limited by valvetrain and rotating assembly strength.')} <div class="slider-with-input"><input type="range" id="redline-slider" min="4000" max="12000" step="100" value="${this.config.redline}"><input type="number" id="redline" min="4000" max="12000" step="100" value="${this.config.redline}"></div> </div> </div> </div>
            <div class="parameter-card"> <div class="card-header"><h3>Quick Settings</h3></div> <div class="card-content"> <div class="parameter-row"> ${this.createLabelWithTooltip('valve-train-type', 'Valve Train', 'Mechanism operating the valves (Pushrod, SOHC, DOHC). Affects rev limit, complexity, and cost.')} <select id="valve-train-type">${this.createOptionsFromEnum(ValveTrainType, this.config.valveTrain)}</select> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('induction-type', 'Induction', 'How air enters the engine (Naturally Aspirated, Turbocharged, Supercharged). Forced induction increases power significantly.')} <select id="induction-type">${this.createOptionsFromEnum(InductionType, this.config.induction)}</select> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('fuel-system-type', 'Fuel System', 'How fuel is delivered (Carburetor, Multi-Point Injection, Direct Injection). Affects efficiency, emissions, and power.')} <select id="fuel-system-type">${this.createOptionsFromEnum(FuelSystemType, this.config.fuelSystem)}</select> </div> <div class="parameter-row"> ${this.createLabelWithTooltip('fuel-type', 'Fuel Type', 'Type of fuel used. Affects performance, octane requirement, and emissions (Gasoline, Diesel, E85, etc.).')} <select id="fuel-type">${this.createOptionsFromEnum(FuelType, this.config.fuelType)}</select> </div> </div> </div>
            <div class="parameter-card"> <div class="card-header"><h3>Engine Presets</h3></div> <div class="card-content"><div class="presets-grid"> <button class="preset-btn" data-preset="default"><i class="fa fa-undo"></i><span>Default I4</span></button> <button class="preset-btn" data-preset="inline4-economy"><i class="fa fa-car"></i><span>Inline-4 Eco</span></button> <button class="preset-btn" data-preset="v8-muscle"><i class="fa fa-flag-checkered"></i><span>V8 Muscle</span></button> </div></div> </div>
        `;
        this.setupOverviewTabEvents(container); 
    }

    /** Sets up event listeners specific to the Overview tab */
    private setupOverviewTabEvents(container: HTMLElement): void {
        container.querySelector('#engine-name')?.addEventListener('change', (e) => { this.updateConfig({ name: (e.target as HTMLInputElement).value }); });
        container.querySelector('#engine-code')?.addEventListener('change', (e) => { this.updateConfig({ engineCode: (e.target as HTMLInputElement).value }); });
        container.querySelector('#engine-layout')?.addEventListener('change', (e) => { this.updateConfig({ layout: (e.target as HTMLSelectElement).value as EngineLayout }); this.updateTabContent('engine-block'); /* Refresh block tab */ });
        this.setupSliderWithInput(container, 'cylinder-count', (v: string) => { this.updateConfig({ cylinderCount: Number(v) }); this.recalculateDisplacement(); this.updateTabContent('engine-block'); this.updateTabContent('fuel-system'); /* Refresh dependent tabs */ });
        this.setupSliderWithInput(container, 'displacement', (v: string) => { this.updateConfig({ displacement: Number(v) }); });
        this.setupSliderWithInput(container, 'bore', (v: string) => { this.updateConfig({ bore: Number(v) }); this.recalculateDisplacement(); });
        this.setupSliderWithInput(container, 'stroke', (v: string) => { this.updateConfig({ stroke: Number(v) }); this.recalculateDisplacement(); });
        this.setupSliderWithInput(container, 'compression-ratio', (v: string) => { this.updateConfig({ compressionRatio: Number(v) }); });
        this.setupSliderWithInput(container, 'redline', (v: string) => { this.updateConfig({ redline: Number(v) }); });
        container.querySelector('#valve-train-type')?.addEventListener('change', (e) => { this.updateConfig({ valveTrain: (e.target as HTMLSelectElement).value as ValveTrainType }); this.updateTabContent('valve-train'); /* Refresh valve train tab */ });
        container.querySelector('#induction-type')?.addEventListener('change', (e) => { this.updateConfig({ induction: (e.target as HTMLSelectElement).value as InductionType }); this.updateTabContent('induction'); /* Refresh induction tab */ });
        container.querySelector('#fuel-system-type')?.addEventListener('change', (e) => { this.updateConfig({ fuelSystem: (e.target as HTMLSelectElement).value as FuelSystemType }); this.updateTabContent('fuel-system'); /* Refresh fuel system tab */ });
        container.querySelector('#fuel-type')?.addEventListener('change', (e) => { this.updateConfig({ fuelType: (e.target as HTMLSelectElement).value as FuelType }); });
        container.querySelectorAll('.preset-btn').forEach(button => { button.addEventListener('click', () => { const presetName = button.getAttribute('data-preset'); if (presetName) { this.loadPresetConfig(presetName); } }); });
        // Add expand/collapse functionality to cards
        container.querySelectorAll('.card-header').forEach(header => { 
            header.addEventListener('click', () => { 
                header.parentElement?.querySelector('.card-content')?.classList.toggle('collapsed'); 
                // Optional: Toggle icon if using FontAwesome
                // header.querySelector('i')?.classList.toggle('fa-chevron-down'); 
                // header.querySelector('i')?.classList.toggle('fa-chevron-up'); 
            }); 
        });
    }

    /** Creates content for the Engine Block tab */
    private createEngineBlockTab(container: HTMLElement): void {
        console.log('UI: Creating Engine Block tab content...');
        const blockConfig = this.config.blockConfig || {};
        const layout = this.config.layout;
        const cylinders = this.config.cylinderCount;

        // --- Calculate Main Bearing Defaults/Range --- 
        let mbMin = 2;
        let mbMax = cylinders + 1;
        let mbDefault = Math.floor(cylinders / 2) + 1; // Default for non-inline
        let mbDisabled = false;
        const isSpecificV = layout === EngineLayout.V15 || layout === EngineLayout.V60 || layout === EngineLayout.V90;
        const isFlatOrBoxer = layout === EngineLayout.BOXER || layout === EngineLayout.FLAT;

        if (layout === EngineLayout.INLINE && cylinders > 0) {
            mbDefault = cylinders + 1;
            mbMin = Math.floor(cylinders / 2) + 1; 
            mbMax = cylinders + 1;
        } else if (isSpecificV || isFlatOrBoxer) {
            if (cylinders > 0 && cylinders % 2 === 0) { // Only valid for even cylinders
                const banks = 2;
                mbDefault = (cylinders / banks) + 1;
                mbMin = (cylinders / banks) + 1;
                mbMax = (cylinders / banks) + 2; // Allow one extra
            } else {
                 mbDisabled = true; // Disable if 0 or odd cylinders
                 mbDefault = 1; // Should probably be at least 2? Clamping below.
            }
        } else { // Other layouts (Radial, W, H, U etc.) might have different rules - disable for now
            mbDisabled = true;
            mbDefault = 3; // Fixed guess for disabled state
        }
        // Ensure min/max/default are integers and within reasonable bounds
        mbMin = Math.max(2, Math.floor(mbMin)); 
        mbMax = Math.max(mbMin, Math.floor(mbMax));
        mbDefault = Math.max(mbMin, Math.min(mbMax, Math.floor(mbDefault)));
        const currentMbValue = blockConfig.mainBearingCount || mbDefault;
        // --- End Calculation --- 

        container.innerHTML = `
            <div class="parameter-card"><div class="card-header"><h3>Block Core</h3></div><div class="card-content">
                 <div class="parameter-row">${this.createLabelWithTooltip('block-material', 'Block Material', 'Material of the engine block (Cast Iron: durable, cheap; Aluminum: lighter, better cooling).')}<select id="block-material">${this.createOptionsFromEnum(BlockMaterial, blockConfig.material)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('deck-height', 'Deck Height (mm)', 'Distance from crankshaft centerline to the top deck surface. Affects engine height and potential stroke length.')}<div class="slider-with-input"><input type="range" id="deck-height-slider" min="150" max="300" step="1" value="${blockConfig.deckHeight || 200}"><input type="number" id="deck-height" min="150" max="300" step="1" value="${blockConfig.deckHeight || 200}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('bore-spacing', 'Bore Spacing (mm)', 'Distance between the centers of adjacent cylinders. Limits maximum bore size.')}<div class="slider-with-input"><input type="range" id="bore-spacing-slider" min="80" max="150" step="0.5" value="${blockConfig.cylinderBoreSpacing || 100}"><input type="number" id="bore-spacing" min="80" max="150" step="0.5" value="${blockConfig.cylinderBoreSpacing || 100}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('open-deck', 'Open Deck', 'Deck surface has large openings around cylinders for better cooling but less rigidity.')}<input type="checkbox" id="open-deck" ${blockConfig.openDeck ? 'checked' : ''}></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('siamesed-cylinders', 'Siamesed Cylinders', 'Cylinder bores touch without coolant passages between them. Allows larger bores but can worsen cooling.')}<input type="checkbox" id="siamesed-cylinders" ${blockConfig.siamesedCylinders ? 'checked' : ''}></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('main-bearing-count', 'Main Bearings', 'Number of bearings supporting the crankshaft. More bearings increase rigidity (Inline: typically Cyl+1; V/Boxer: Cyl/2 + 1).')}<div class="slider-with-input"><input type="range" id="main-bearing-count-slider" min="${mbMin}" max="${mbMax}" step="1" value="${currentMbValue}" ${mbDisabled ? 'disabled' : ''}><input type="number" id="main-bearing-count" min="${mbMin}" max="${mbMax}" step="1" value="${currentMbValue}" ${mbDisabled ? 'disabled' : ''}></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('oiling-system', 'Oiling System', 'Method of supplying oil (Wet Sump: integrated pan; Dry Sump: external tank, better under high G-forces, more complex).')}<select id="oiling-system">${this.createOptionsFromEnum(OilingSystemType, blockConfig.oilingSystem || OilingSystemType.WET_SUMP)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('cooling-system', 'Cooling System', 'Primary method of heat dissipation (Liquid: uses coolant/radiator; Air: uses fins/airflow).')}<select id="cooling-system">${this.createOptionsFromEnum(CoolingSystemType, blockConfig.coolingSystem || CoolingSystemType.LIQUID)}</select></div>
            </div></div>`;
        // Setup Listeners
        this.setupEngineBlockTabEvents(container);
    }

    /** Sets up event listeners specific to the Engine Block tab */
    private setupEngineBlockTabEvents(container: HTMLElement): void {
        container.querySelector('#block-material')?.addEventListener('change', (e) => this.updateConfig({ blockConfig: { material: (e.target as HTMLSelectElement).value as BlockMaterial } }));
        this.setupSliderWithInput(container, 'deck-height', (v: string) => this.updateConfig({ blockConfig: { deckHeight: Number(v) } }));
        this.setupSliderWithInput(container, 'bore-spacing', (v: string) => this.updateConfig({ blockConfig: { cylinderBoreSpacing: Number(v) } }));
        container.querySelector('#open-deck')?.addEventListener('change', (e) => this.updateConfig({ blockConfig: { openDeck: (e.target as HTMLInputElement).checked } }));
        container.querySelector('#siamesed-cylinders')?.addEventListener('change', (e) => this.updateConfig({ blockConfig: { siamesedCylinders: (e.target as HTMLInputElement).checked } }));
        this.setupSliderWithInput(container, 'main-bearing-count', (v: string) => this.updateConfig({ blockConfig: { mainBearingCount: Number(v) } }));
        container.querySelector('#oiling-system')?.addEventListener('change', (e) => this.updateConfig({ blockConfig: { oilingSystem: (e.target as HTMLSelectElement).value as OilingSystemType } }));
        container.querySelector('#cooling-system')?.addEventListener('change', (e) => this.updateConfig({ blockConfig: { coolingSystem: (e.target as HTMLSelectElement).value as CoolingSystemType } }));
    }

    /** Creates content for the Valve Train tab */
    private createValveTrainTab(container: HTMLElement): void {
        console.log('UI: Creating Valve Train tab content...');
        const headConfig = this.config.headConfig || {};
        const camConfig = this.config.camConfig; // Optional camConfig
        const valveConfig = headConfig.valveConfig || { intake: { count: 0, diameter: [0], angle: 0 }, exhaust: { count: 0, diameter: [0], angle: 0 } };
        const portConfig = headConfig.portConfig || { intake: { type: PortType.STANDARD, flowRating: 0 }, exhaust: { type: PortType.STANDARD, flowRating: 0 } };
        // Determine if camshaft section should be shown (requires SOHC/DOHC)
        const hasCamConfig = this.config.valveTrain === ValveTrainType.SOHC || this.config.valveTrain === ValveTrainType.DOHC;

        container.innerHTML = `
            <div class="parameter-card"><div class="card-header"><h3>Head Configuration</h3></div><div class="card-content">
                 <div class="parameter-row">${this.createLabelWithTooltip('head-material', 'Head Material', 'Material of the cylinder head(s). Similar trade-offs as block material (Iron vs Aluminum).')}<select id="head-material">${this.createOptionsFromEnum(HeadMaterial, headConfig.material)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('comb-chamber-type', 'Chamber Type', 'Shape of the combustion chamber. Affects flame travel, squish, and efficiency (Pentroof: common 4-valve; Hemi: classic 2-valve; Wedge: common pushrod).')}<select id="comb-chamber-type">${this.createOptionsFromEnum(CombustionChamberType, headConfig.combustionChamberType || CombustionChamberType.PENTROOF)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('comb-chamber-vol', 'Chamber Volume (cc)', 'Volume of the combustion chamber in the head. Affects compression ratio.')}<div class="slider-with-input"><input type="range" id="comb-chamber-vol-slider" min="20" max="100" step="0.5" value="${headConfig.combustionChamberVolume || 50}"><input type="number" id="comb-chamber-vol" min="20" max="100" step="0.5" value="${headConfig.combustionChamberVolume || 50}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('valves-per-cyl', 'Valves/Cylinder', 'Total number of intake and exhaust valves per cylinder (2, 3, 4, 5+). More valves improve airflow at high RPM.')}<div class="slider-with-input"><input type="range" id="valves-per-cyl-slider" min="2" max="6" step="1" value="${headConfig.valvesPerCylinder || 4}"><input type="number" id="valves-per-cyl" min="2" max="6" step="1" value="${headConfig.valvesPerCylinder || 4}"></div></div>
            </div></div>
            <div class="parameter-card"><div class="card-header"><h3>Valves & Ports</h3></div><div class="card-content">
                 <div class="parameter-row"><label>Intake Valves</label><span>${valveConfig.intake?.count || (headConfig.valvesPerCylinder ? Math.ceil(headConfig.valvesPerCylinder / 2) : 2)}</span></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('intake-valve-dia', 'Intake Valve Dia (mm)', 'Diameter of the intake valve head(s). Larger diameter increases flow potential.')}<div class="slider-with-input"><input type="range" id="intake-valve-dia-slider" min="25" max="50" step="0.1" value="${valveConfig.intake?.diameter?.[0] || 35}"><input type="number" id="intake-valve-dia" min="25" max="50" step="0.1" value="${valveConfig.intake?.diameter?.[0] || 35}"></div></div>
                 <div class="parameter-row"><label>Exhaust Valves</label><span>${valveConfig.exhaust?.count || (headConfig.valvesPerCylinder ? Math.floor(headConfig.valvesPerCylinder / 2) : 2)}</span></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('exhaust-valve-dia', 'Exhaust Valve Dia (mm)', 'Diameter of the exhaust valve head(s). Typically smaller than intake.')}<div class="slider-with-input"><input type="range" id="exhaust-valve-dia-slider" min="20" max="45" step="0.1" value="${valveConfig.exhaust?.diameter?.[0] || 30}"><input type="number" id="exhaust-valve-dia" min="20" max="45" step="0.1" value="${valveConfig.exhaust?.diameter?.[0] || 30}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('intake-port-type', 'Intake Port Type', 'Design of the intake port (e.g., High Flow, Standard). Affects airflow characteristics.')}<select id="intake-port-type">${this.createOptionsFromEnum(PortType, portConfig.intake?.type || PortType.STANDARD)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('intake-port-flow', 'Intake Port Flow (CFM)', 'Maximum airflow capacity of the intake port. Higher values support more power.')}<div class="slider-with-input"><input type="range" id="intake-port-flow-slider" min="100" max="400" step="5" value="${portConfig.intake?.flowRating || 200}"><input type="number" id="intake-port-flow" min="100" max="400" step="5" value="${portConfig.intake?.flowRating || 200}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('exhaust-port-type', 'Exhaust Port Type', 'Design of the exhaust port.')}<select id="exhaust-port-type">${this.createOptionsFromEnum(PortType, portConfig.exhaust?.type || PortType.STANDARD)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('exhaust-port-flow', 'Exhaust Port Flow (CFM)', 'Maximum airflow capacity of the exhaust port.')}<div class="slider-with-input"><input type="range" id="exhaust-port-flow-slider" min="80" max="350" step="5" value="${portConfig.exhaust?.flowRating || 160}"><input type="number" id="exhaust-port-flow" min="80" max="350" step="5" value="${portConfig.exhaust?.flowRating || 160}"></div></div>
            </div></div>
             <div class="parameter-card"><div class="card-header"><h3>Camshaft Configuration</h3></div>
                 <div class="card-content ${!hasCamConfig ? 'hidden' : ''}">
                    <div class="parameter-row">${this.createLabelWithTooltip('vvt', 'VVT System', 'Variable Valve Timing (None, Intake Only, Dual). Allows optimizing timing for different RPMs.')}<select id="vvt">${this.createOptionsFromEnum(VVTType, this.config.vvt)}</select></div>
                    <div class="parameter-row">${this.createLabelWithTooltip('vvl', 'VVL System', 'Variable Valve Lift (None, Two-Stage). Allows changing valve lift for low/high RPM efficiency/power.')}<select id="vvl">${this.createOptionsFromEnum(VVLType, this.config.vvl)}</select></div>
                    <div class="parameter-row">${this.createLabelWithTooltip('intake-duration', 'Intake Duration (°)', 'How long the intake valve stays open (crankshaft degrees). Longer duration helps high RPM power but hurts low RPM.')}<div class="slider-with-input"><input type="range" id="intake-duration-slider" min="180" max="320" step="1" value="${camConfig?.duration?.intake || 240}"><input type="number" id="intake-duration" min="180" max="320" step="1" value="${camConfig?.duration?.intake || 240}"></div></div>
                    <div class="parameter-row">${this.createLabelWithTooltip('exhaust-duration', 'Exhaust Duration (°)', 'How long the exhaust valve stays open.')}<div class="slider-with-input"><input type="range" id="exhaust-duration-slider" min="180" max="320" step="1" value="${camConfig?.duration?.exhaust || 240}"><input type="number" id="exhaust-duration" min="180" max="320" step="1" value="${camConfig?.duration?.exhaust || 240}"></div></div>
                    <div class="parameter-row">${this.createLabelWithTooltip('intake-lift', 'Intake Lift (mm)', 'Maximum distance the intake valve opens. Higher lift increases airflow potential.')}<div class="slider-with-input"><input type="range" id="intake-lift-slider" min="5" max="15" step="0.1" value="${camConfig?.lift?.intake || 9.0}"><input type="number" id="intake-lift" min="5" max="15" step="0.1" value="${camConfig?.lift?.intake || 9.0}"></div></div>
                    <div class="parameter-row">${this.createLabelWithTooltip('exhaust-lift', 'Exhaust Lift (mm)', 'Maximum distance the exhaust valve opens.')}<div class="slider-with-input"><input type="range" id="exhaust-lift-slider" min="5" max="15" step="0.1" value="${camConfig?.lift?.exhaust || 9.0}"><input type="number" id="exhaust-lift" min="5" max="15" step="0.1" value="${camConfig?.lift?.exhaust || 9.0}"></div></div>
                    <div class="parameter-row">${this.createLabelWithTooltip('lsa', 'Lobe Separation Angle (°)', 'Angle between intake and exhaust cam lobe peaks. Affects overlap and engine characteristics (Lower LSA: more overlap, rougher idle; Higher LSA: less overlap, smoother).')}<div class="slider-with-input"><input type="range" id="lsa-slider" min="90" max="130" step="1" value="${camConfig?.lobeSeparationAngle || 110}"><input type="number" id="lsa" min="90" max="130" step="1" value="${camConfig?.lobeSeparationAngle || 110}"></div></div>
                    <div class="parameter-row">${this.createLabelWithTooltip('cam-advance', 'Cam Advance (°)', 'Base timing offset for the camshaft(s) relative to crankshaft (degrees). Affects overall powerband position.')}<div class="slider-with-input"><input type="range" id="cam-advance-slider" min="-10" max="10" step="0.5" value="${camConfig?.advanceTiming || 0}"><input type="number" id="cam-advance" min="-10" max="10" step="0.5" value="${camConfig?.advanceTiming || 0}"></div></div>
                 </div>
                 <div class="card-content ${hasCamConfig ? 'hidden' : ''}"><p class="note">Camshaft details require Valve Train type to be SOHC or DOHC (set in Overview).</p></div>
            </div>`;
        // Setup Listeners
        this.setupValveTrainTabEvents(container);
    }

    /** Sets up event listeners specific to the Valve Train tab */
    private setupValveTrainTabEvents(container: HTMLElement): void {
        // Head Listeners
        container.querySelector('#head-material')?.addEventListener('change', (e) => this.updateConfig({ headConfig: { material: (e.target as HTMLSelectElement).value as HeadMaterial } }));
        container.querySelector('#comb-chamber-type')?.addEventListener('change', (e) => this.updateConfig({ headConfig: { combustionChamberType: (e.target as HTMLSelectElement).value as CombustionChamberType } }));
        this.setupSliderWithInput(container, 'comb-chamber-vol', (v: string) => this.updateConfig({ headConfig: { combustionChamberVolume: Number(v) } }));
        this.setupSliderWithInput(container, 'valves-per-cyl', (v: string) => this.updateConfig({ headConfig: { valvesPerCylinder: Number(v) } }));
        // Valves/Ports Listeners
        this.setupSliderWithInput(container, 'intake-valve-dia', (v: string) => this.updateConfig({ headConfig: { valveConfig: { intake: { diameter: [Number(v)] } } } }));
        this.setupSliderWithInput(container, 'exhaust-valve-dia', (v: string) => this.updateConfig({ headConfig: { valveConfig: { exhaust: { diameter: [Number(v)] } } } }));
        container.querySelector('#intake-port-type')?.addEventListener('change', (e) => this.updateConfig({ headConfig: { portConfig: { intake: { type: (e.target as HTMLSelectElement).value as PortType } } } }));
        this.setupSliderWithInput(container, 'intake-port-flow', (v: string) => this.updateConfig({ headConfig: { portConfig: { intake: { flowRating: Number(v) } } } }));
        container.querySelector('#exhaust-port-type')?.addEventListener('change', (e) => this.updateConfig({ headConfig: { portConfig: { exhaust: { type: (e.target as HTMLSelectElement).value as PortType } } } }));
        this.setupSliderWithInput(container, 'exhaust-port-flow', (v: string) => this.updateConfig({ headConfig: { portConfig: { exhaust: { flowRating: Number(v) } } } }));
        // Cam Listeners (Use helper function to safely update nested camConfig)
        container.querySelector('#vvt')?.addEventListener('change', (e) => this.updateConfig({ vvt: (e.target as HTMLSelectElement).value as VVTType }));
        container.querySelector('#vvl')?.addEventListener('change', (e) => this.updateConfig({ vvl: (e.target as HTMLSelectElement).value as VVLType }));
        this.setupSliderWithInput(container, 'intake-duration', (v: string) => this.updateCamConfig({ duration: { intake: Number(v) } }));
        this.setupSliderWithInput(container, 'exhaust-duration', (v: string) => this.updateCamConfig({ duration: { exhaust: Number(v) } }));
        this.setupSliderWithInput(container, 'intake-lift', (v: string) => this.updateCamConfig({ lift: { intake: Number(v) } }));
        this.setupSliderWithInput(container, 'exhaust-lift', (v: string) => this.updateCamConfig({ lift: { exhaust: Number(v) } }));
        this.setupSliderWithInput(container, 'lsa', (v: string) => this.updateCamConfig({ lobeSeparationAngle: Number(v) }));
        this.setupSliderWithInput(container, 'cam-advance', (v: string) => this.updateCamConfig({ advanceTiming: Number(v) }));
    }
    
    /** Helper to safely update nested camConfig */
    private updateCamConfig(partialCamConfig: DeepPartial<EngineConfig['camConfig']> | undefined | null): void {
        // If partialCamConfig is null/undefined, there's nothing to update
        if (!partialCamConfig) {
            return;
        }

        // Ensure current config exists before trying to merge into it, provide defaults
        const currentCamConfig = this.config.camConfig || { 
            duration: { intake: 0, exhaust: 0 }, 
            lift: { intake: 0, exhaust: 0 }, 
            lobeSeparationAngle: 110,
            advanceTiming: 0 
        }; 
        
        // Construct the new camConfig object, merging safely
        // Use optional chaining on partialCamConfig and nullish coalescing with current values
        const newCamConfig: EngineConfig['camConfig'] = {
            duration: {
                intake: partialCamConfig.duration?.intake ?? currentCamConfig.duration.intake,
                exhaust: partialCamConfig.duration?.exhaust ?? currentCamConfig.duration.exhaust
            },
            lift: {
                intake: partialCamConfig.lift?.intake ?? currentCamConfig.lift.intake,
                exhaust: partialCamConfig.lift?.exhaust ?? currentCamConfig.lift.exhaust
            },
            lobeSeparationAngle: partialCamConfig.lobeSeparationAngle ?? currentCamConfig.lobeSeparationAngle,
            advanceTiming: partialCamConfig.advanceTiming ?? currentCamConfig.advanceTiming,
            vvt: partialCamConfig.vvt ?? currentCamConfig.vvt
        };

        // Only call updateConfig if something actually changed (optional optimization)
        // if (JSON.stringify(newCamConfig) !== JSON.stringify(currentCamConfig)) {
             this.updateConfig({ camConfig: newCamConfig });
        // }
    }

    /** Creates content for the Induction tab */
    private createInductionTab(container: HTMLElement): void {
        console.log('UI: Creating Induction tab content...'); 
        const inductionConfig = this.config.inductionConfig || { intakeConfig: {} };
        const intakeConfig = inductionConfig.intakeConfig || {};
        const isForcedInduction = this.config.induction !== InductionType.NATURALLY_ASPIRATED;
        const isTurbo = this.config.induction?.includes('TURBO'); // Basic check if it's any turbo type

        const htmlContent = `
             <div class="parameter-card"><div class="card-header"><h3>Intake Manifold</h3></div><div class="card-content">
                 <div class="parameter-row">${this.createLabelWithTooltip('intake-type', 'Manifold Type', 'Design of intake manifold (Standard, Performance, Race, Variable Length, ITBs). Affects airflow tuning and response.')}<select id="intake-type">${this.createOptionsFromEnum(IntakeType, intakeConfig.type)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('runner-length', 'Runner Length (mm)', 'Length of the intake runners. Longer runners favour low/mid RPM torque, shorter favour high RPM power.')}<div class="slider-with-input"><input type="range" id="runner-length-slider" min="50" max="500" step="5" value="${intakeConfig.runnerLength || 200}"><input type="number" id="runner-length" min="50" max="500" step="5" value="${intakeConfig.runnerLength || 200}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('runner-diameter', 'Runner Diameter (mm)', 'Diameter of the intake runners. Larger diameter increases high RPM flow potential.')}<div class="slider-with-input"><input type="range" id="runner-diameter-slider" min="20" max="80" step="1" value="${intakeConfig.runnerDiameter || 40}"><input type="number" id="runner-diameter" min="20" max="80" step="1" value="${intakeConfig.runnerDiameter || 40}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('plenum-volume', 'Plenum Volume (cc)', 'Volume of the shared intake plenum. Affects throttle response and airflow distribution.')}<div class="slider-with-input"><input type="range" id="plenum-volume-slider" min="500" max="5000" step="50" value="${intakeConfig.plenumVolume || 1500}"><input type="number" id="plenum-volume" min="500" max="5000" step="50" value="${intakeConfig.plenumVolume || 1500}"></div></div>
             </div></div>
             <div class="parameter-card ${!isForcedInduction ? 'hidden' : ''}"><div class="card-header"><h3>Forced Induction</h3></div><div class="card-content">
                 <div class="parameter-row">${this.createLabelWithTooltip('boost-pressure', 'Target Boost (Bar Gauge)', 'Target boost pressure above atmospheric (e.g., 1.0 Bar = ~14.5 psi). Requires appropriate fuel and tuning.')}<div class="slider-with-input"><input type="range" id="boost-pressure-slider" min="0" max="2.5" step="0.1" value="${(inductionConfig.boostPressure || 1.0) - 1.0}"><input type="number" id="boost-pressure" min="0" max="2.5" step="0.1" value="${((inductionConfig.boostPressure || 1.0) - 1.0).toFixed(1)}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('intercooler', 'Intercooler', 'Cools the compressed air charge (Air-to-Air, Air-to-Water). Denser air increases power potential.')}<select id="intercooler">${this.createOptionsFromEnum(IntercoolerType, inductionConfig.intercoolerType || IntercoolerType.NONE)}</select></div>
                 <div class="parameter-row ${!isTurbo ? 'hidden' : ''}">${this.createLabelWithTooltip('wastegate', 'Wastegate Type', '(Turbo Only) Controls boost pressure by bypassing exhaust gas (Internal: built-in; External: separate, better control).')}<select id="wastegate">${this.createOptionsFromEnum(WastegateType, inductionConfig.wastegateType || WastegateType.INTERNAL)}</select></div>
                 <div class="parameter-row ${!isTurbo ? 'hidden' : ''}">${this.createLabelWithTooltip('turbo-bearing', 'Turbo Bearing', '(Turbo Only) Type of bearing supporting the turbo shaft (Journal: oil-lubricated, common; Ball Bearing: lower friction, faster spool).')}<select id="turbo-bearing">${this.createOptionsFromEnum(TurboBearingType, inductionConfig.turboBearingType || TurboBearingType.JOURNAL)}</select></div>
             </div></div>`;
        
        container.innerHTML = htmlContent;
        this.setupInductionTabEvents(container);
    }

    /** Sets up event listeners specific to the Induction tab */
     private setupInductionTabEvents(container: HTMLElement): void {
         try {
            container.querySelector('#intake-type')?.addEventListener('change', (e) => this.updateConfig({ inductionConfig: { intakeConfig: { type: (e.target as HTMLSelectElement).value as IntakeType } } }));
            this.setupSliderWithInput(container, 'runner-length', (v: string) => this.updateConfig({ inductionConfig: { intakeConfig: { runnerLength: Number(v) } } }));
            this.setupSliderWithInput(container, 'runner-diameter', (v: string) => this.updateConfig({ inductionConfig: { intakeConfig: { runnerDiameter: Number(v) } } }));
            this.setupSliderWithInput(container, 'plenum-volume', (v: string) => this.updateConfig({ inductionConfig: { intakeConfig: { plenumVolume: Number(v) } } }));
            // Note: boostPressure in config is absolute (1.0 = atmospheric), UI shows gauge pressure (0 = atmospheric)
            this.setupSliderWithInput(container, 'boost-pressure', (v: string) => {
                 const gaugePressure = Number(v);
                 if (!isNaN(gaugePressure)) {
                     this.updateConfig({ inductionConfig: { boostPressure: gaugePressure + 1.0 } });
                 }
            });
            container.querySelector('#intercooler')?.addEventListener('change', (e) => this.updateConfig({ inductionConfig: { intercoolerType: (e.target as HTMLSelectElement).value as IntercoolerType } }));
            container.querySelector('#wastegate')?.addEventListener('change', (e) => this.updateConfig({ inductionConfig: { wastegateType: (e.target as HTMLSelectElement).value as WastegateType } }));
            container.querySelector('#turbo-bearing')?.addEventListener('change', (e) => this.updateConfig({ inductionConfig: { turboBearingType: (e.target as HTMLSelectElement).value as TurboBearingType } }));
            console.log("UI: Induction tab listeners attached successfully."); 
        } catch (error) {
             console.error("Error attaching listeners for Induction tab:", error);
        }
    }

    /** Creates content for the Exhaust tab */
    private createExhaustTab(container: HTMLElement): void {
        console.log('UI: Creating Exhaust tab content...');
        const exhaustConfig = this.config.exhaustConfig || {};
         container.innerHTML = `
            <div class="parameter-card"><div class="card-header"><h3>Exhaust Configuration</h3></div><div class="card-content">
                 <div class="parameter-row">${this.createLabelWithTooltip('header-type', 'Header Type', 'Design of exhaust manifold/headers (Cast Log: cheap, restrictive; Tubular: better flow; Long Tube/Tri-Y: tuned for specific RPM ranges).')}<select id="header-type">${this.createOptionsFromEnum(HeaderType, exhaustConfig.headerType)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('primary-length', 'Primary Length (mm)', 'Length of the primary header tubes. Affects exhaust scavenging and tuning.')}<div class="slider-with-input"><input type="range" id="primary-length-slider" min="200" max="1000" step="10" value="${exhaustConfig.primaryTubeLength || 500}"><input type="number" id="primary-length" min="200" max="1000" step="10" value="${exhaustConfig.primaryTubeLength || 500}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('primary-diameter', 'Primary Diameter (mm)', 'Diameter of the primary header tubes. Affects flow velocity and backpressure.')}<div class="slider-with-input"><input type="range" id="primary-diameter-slider" min="30" max="80" step="1" value="${exhaustConfig.primaryTubeDiameter || 45}"><input type="number" id="primary-diameter" min="30" max="80" step="1" value="${exhaustConfig.primaryTubeDiameter || 45}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('cat-type', 'Catalytic Converter', 'Reduces emissions (None, Three-Way: standard, High-Flow: less restrictive). Affects performance and legality.')}<select id="cat-type">${this.createOptionsFromEnum(CatalyticConverterType, exhaustConfig.catalyticConverterType)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('muffler-type', 'Muffler Type', 'Reduces exhaust noise (None, Baffled/Chambered: quieter, restrictive; Straight-Through: louder, less restrictive).')}<select id="muffler-type">${this.createOptionsFromEnum(MufflerType, exhaustConfig.mufflerType)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('bypass-valve', 'Exhaust Bypass Valve', 'Allows bypassing the muffler at high load/RPM for increased flow and sound.')}<input type="checkbox" id="bypass-valve" ${exhaustConfig.bypassValve ? 'checked' : ''}></div>
            </div></div>`;
         // Setup Listeners
         this.setupExhaustTabEvents(container);
    }

    /** Sets up event listeners specific to the Exhaust tab */
    private setupExhaustTabEvents(container: HTMLElement): void {
         container.querySelector('#header-type')?.addEventListener('change', (e) => this.updateConfig({ exhaustConfig: { headerType: (e.target as HTMLSelectElement).value as HeaderType } }));
         this.setupSliderWithInput(container, 'primary-length', (v: string) => this.updateConfig({ exhaustConfig: { primaryTubeLength: Number(v) } }));
         this.setupSliderWithInput(container, 'primary-diameter', (v: string) => this.updateConfig({ exhaustConfig: { primaryTubeDiameter: Number(v) } }));
         container.querySelector('#cat-type')?.addEventListener('change', (e) => this.updateConfig({ exhaustConfig: { catalyticConverterType: (e.target as HTMLSelectElement).value as CatalyticConverterType } }));
         container.querySelector('#muffler-type')?.addEventListener('change', (e) => this.updateConfig({ exhaustConfig: { mufflerType: (e.target as HTMLSelectElement).value as MufflerType } }));
         container.querySelector('#bypass-valve')?.addEventListener('change', (e) => this.updateConfig({ exhaustConfig: { bypassValve: (e.target as HTMLInputElement).checked } }));
    }

    /** Creates content for the Fuel System tab */
    private createFuelSystemTab(container: HTMLElement): void {
        console.log('UI: Creating Fuel System tab content...');
        const fuelSystemConfig = this.config.fuelSystemConfig || {};
         container.innerHTML = `
            <div class="parameter-card"><div class="card-header"><h3>Fuel Delivery</h3></div><div class="card-content">
                 <div class="parameter-row">${this.createLabelWithTooltip('fuel-sys-type', 'Fuel System Type', 'How fuel is delivered (Carburetor: old tech; TBI: simple injection; MPI: standard port injection; DI: injects into cylinder, efficient; Dual: uses both MPI and DI).')}<select id="fuel-sys-type">${this.createOptionsFromEnum(FuelSystemType, this.config.fuelSystem)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('fuel-type', 'Fuel Type', 'Type of fuel used (Gasoline variants, Ethanol blends (E85), Methanol, Diesel). Affects performance, tuning, and component compatibility.')}<select id="fuel-type">${this.createOptionsFromEnum(FuelType, this.config.fuelType)}</select></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('injector-size', 'Injector Size (cc/min)', 'Maximum flow rate of fuel injectors. Must be sufficient to support engine power target.')}<div class="slider-with-input"><input type="range" id="injector-size-slider" min="100" max="2000" step="10" value="${fuelSystemConfig.injectorSize || 300}"><input type="number" id="injector-size" min="100" max="2000" step="10" value="${fuelSystemConfig.injectorSize || 300}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('injector-count', 'Injector Count', 'Number of fuel injectors. Typically matches cylinder count for MPI/DI.')}<input type="number" id="injector-count" value="${fuelSystemConfig.injectorCount || this.config.cylinderCount}" readonly disabled></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('fuel-pressure', 'Fuel Pressure (kPa)', 'Pressure in the fuel rail. Higher pressure can improve atomization, especially for DI.')}<div class="slider-with-input"><input type="range" id="fuel-pressure-slider" min="200" max="20000" step="50" value="${fuelSystemConfig.fuelPressure || 350}"><input type="number" id="fuel-pressure" min="200" max="20000" step="50" value="${fuelSystemConfig.fuelPressure || 350}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('fuel-delivery', 'Fuel Delivery Type', 'Fuel pump/regulator setup (Return: sends excess fuel back to tank; Returnless: regulates pressure near pump).')}<input type="text" id="fuel-delivery" value="${fuelSystemConfig.fuelDeliveryType || 'returnless'}"></div>
            </div></div>`;
         // Setup Listeners
         this.setupFuelSystemTabEvents(container);
    }

    /** Sets up event listeners specific to the Fuel System tab */
    private setupFuelSystemTabEvents(container: HTMLElement): void {
         container.querySelector('#fuel-sys-type')?.addEventListener('change', (e) => this.updateConfig({ fuelSystem: (e.target as HTMLSelectElement).value as FuelSystemType }));
         container.querySelector('#fuel-type')?.addEventListener('change', (e) => this.updateConfig({ fuelType: (e.target as HTMLSelectElement).value as FuelType }));
         this.setupSliderWithInput(container, 'injector-size', (v: string) => this.updateConfig({ fuelSystemConfig: { injectorSize: Number(v) } }));
         this.setupSliderWithInput(container, 'fuel-pressure', (v: string) => this.updateConfig({ fuelSystemConfig: { fuelPressure: Number(v) } }));
         container.querySelector('#fuel-delivery')?.addEventListener('change', (e) => this.updateConfig({ fuelSystemConfig: { fuelDeliveryType: (e.target as HTMLInputElement).value } }));
    }

    /** Creates content for the Components tab (Placeholder) */
    private createComponentsTab(container: HTMLElement): void {
        console.log('UI: Creating Components tab content...');
        container.innerHTML = `<div class="parameter-card"><div class="card-content"><p class="note">Component selection (e.g., specific turbo models, piston types) is not yet implemented.</p></div></div>`;
    }

    /** Creates content for the Tuning tab */
    private createTuningTab(container: HTMLElement): void {
        console.log('UI: Creating Tuning tab content...');
        const tuningConfig = this.config.tuningConfig || { targetAFR: 14.7, baseIgnitionTiming: 10 };
        const targetAFR = tuningConfig.targetAFR;
        const baseTiming = tuningConfig.baseIgnitionTiming;

        container.innerHTML = `
            <div class="parameter-card"><div class="card-header"><h3>Fuel & Ignition Tuning</h3></div><div class="card-content">
                 <div class="parameter-row">${this.createLabelWithTooltip('target-afr', 'Target Air-Fuel Ratio', 'Target AFR under load (e.g., 14.7 stoichiometric for gas, richer like 12.5 for power, leaner for cruise). Affects power, emissions, temperature.')}<div class="slider-with-input"><input type="range" id="target-afr-slider" min="10" max="18" step="0.1" value="${targetAFR}"><input type="number" id="target-afr" min="10" max="18" step="0.1" value="${targetAFR}"></div></div>
                 <div class="parameter-row">${this.createLabelWithTooltip('base-timing', 'Base Ignition Timing (°BTDC)', 'Base timing advance before top-dead-center at idle/low load. More advance generally increases torque, but too much causes knock.')}<div class="slider-with-input"><input type="range" id="base-timing-slider" min="-5" max="45" step="0.5" value="${baseTiming}"><input type="number" id="base-timing" min="-5" max="45" step="0.5" value="${baseTiming}"></div></div>
                 <div class="parameter-row note"><i>Note: Detailed maps (Ignition, Boost, VVT) are automatically generated. Manual map editing TBD.</i></div>
            </div></div>`;
        // Setup Listeners
        this.setupTuningTabEvents(container);
    }

    /** Sets up event listeners specific to the Tuning tab */
    private setupTuningTabEvents(container: HTMLElement): void {
        this.setupSliderWithInput(container, 'target-afr', (value: string) => { this.updateTuningConfig({ targetAFR: Number(value) }); });
        this.setupSliderWithInput(container, 'base-timing', (value: string) => { this.updateTuningConfig({ baseIgnitionTiming: Number(value) }); });
    }

    /** Creates content for the Testing tab */
    private createTestingTab(container: HTMLElement): void {
        console.log('UI: Creating Testing tab content...');
        const testResult = this.simulator.getCurrentTestResult();
        container.innerHTML = `
            <div class="parameter-card"><div class="card-header"><h3>Dynamometer Test</h3></div><div class="card-content">
                 <div class="parameter-row"><button id="run-dyno-btn" class="control-btn" ${this.simulator.isTestRunning() ? 'disabled' : ''}><i class="fa fa-play"></i> Run Dyno Test</button><span id="test-status">Status: ${testResult?.testStatus || 'idle'}</span></div>
                 <div class="parameter-row note"> ${this.createLabelWithTooltip('run-dyno-btn', ' ', 'Simulates running the engine through its RPM range under full load to measure performance characteristics.')} </div>
            </div></div>
            <div class="parameter-card" id="test-results-card" style="display: ${testResult ? 'block' : 'none'};"> <div class="card-header"><h3>Latest Test Results</h3></div><div class="card-content" id="test-results-content">${this.formatTestResults(testResult)}</div></div>`;
         // Setup Listeners
         this.setupTestingTabEvents(container);
    }

    /** Sets up event listeners specific to the Testing tab */
    private setupTestingTabEvents(container: HTMLElement): void {
         container.querySelector('#run-dyno-btn')?.addEventListener('click', () => this.runDynoTest());
    }
    
    // --- TESTING HELPERS --- 
    /** Formats test results for display */
    private formatTestResults(result: TestResult | null): string {
        if (!result) return "<p>No test data available.</p>";
        const statusClass = result.testStatus === 'failed' || result.failures.length > 0 ? 'error' : '';
        
        let failureText = 'None';
        if (result.failures.length > 0) {
            failureText = result.failures.map(f => {
                if (f.toLowerCase().includes('knock')) {
                    return `${f} (Possible causes: high compression, too much timing advance, incorrect AFR, low octane fuel)`;
                } else {
                    return f;
                }
            }).join(', ');
        }

        return `
            <div class="stats-grid"> 
                <div class="stat-item"><div class="stat-label">Test Type</div><div class="stat-value">${result.testType}</div></div>
                <div class="stat-item"><div class="stat-label">Status</div><div class="stat-value ${statusClass}">${result.testStatus}</div></div>
                <div class="stat-item"><div class="stat-label">Peak Power</div><div class="stat-value">${result.peakPower.toFixed(1)} kW @ ${result.peakPowerRPM.toLocaleString()} RPM</div></div>
                <div class="stat-item"><div class="stat-label">Peak Torque</div><div class="stat-value">${result.peakTorque.toFixed(1)} Nm @ ${result.peakTorqueRPM.toLocaleString()} RPM</div></div>
                <div class="stat-item"><div class="stat-label">Avg Fuel Cons.</div><div class="stat-value">${result.averageFuelConsumption.toFixed(2)} L/h</div></div>
                <div class="stat-item"><div class="stat-label">Max Temp</div><div class="stat-value">${result.maxTemperature.toFixed(0)} °C</div></div>
                <div class="stat-item"><div class="stat-label">Max Pressure</div><div class="stat-value">${result.maxPressure.toFixed(0)} kPa</div></div>
                <div class="stat-item"><div class="stat-label">Failures</div><div class="stat-value error">${failureText}</div></div>
                <div class="stat-item"><div class="stat-label">Notes</div><div class="stat-value">${result.notes || 'N/A'}</div></div>
            </div>`;
    }
    
    /** Runs the dyno test simulation */
    private async runDynoTest(): Promise<void> {
        const button = document.getElementById('run-dyno-btn') as HTMLButtonElement;
        const statusSpan = document.getElementById('test-status');
        const resultsCard = document.getElementById('test-results-card');
        const resultsContent = document.getElementById('test-results-content');
        if (!button || !statusSpan || !resultsCard || !resultsContent) {
            console.error("UI Error: Dyno test UI elements not found.");
            return;
        }
        button.disabled = true; 
        statusSpan.textContent = 'Status: Running...'; 
        resultsCard.style.display = 'none'; // Hide previous results
        
        try {
            // Simulate test duration with a short delay
            await new Promise(resolve => setTimeout(resolve, 500)); // Reduced delay
            const result = this.simulator.runDynoTest();
            resultsContent.innerHTML = this.formatTestResults(result);
            resultsCard.style.display = 'block'; // Show new results
            statusSpan.textContent = `Status: ${result.testStatus || 'completed'}`;
            // Update main performance displays after test completes
            this.updatePerformanceStats(); 
            this.updateCharts(); 
        } catch (error: any) {
            console.error("Dyno test failed:", error);
            statusSpan.textContent = 'Status: Error';
            resultsContent.innerHTML = `<p class="error-message">Dyno test failed: ${error.message || error}</p>`;
             resultsCard.style.display = 'block';
        } finally { 
            button.disabled = false; // Re-enable button
        }
    }

    // --- Placeholder Methods (Stubs for future features) ---
    private createControlPanels(): void { console.log('UI Placeholder: createControlPanels'); }
    private createViewControls(): void { console.log('UI Placeholder: createViewControls'); }
    private createTestControls(): void { console.log('UI Placeholder: createTestControls'); }
    private createComponentBrowser(): void { console.log('UI Placeholder: createComponentBrowser'); }
    private setupContextMenus(): void { console.log('UI Placeholder: setupContextMenus'); }
    private setupDragAndDrop(): void { console.log('UI Placeholder: setupDragAndDrop'); }
    private setupKeyboardShortcuts(): void { console.log('UI Placeholder: setupKeyboardShortcuts'); }
    private setupResponsiveLayout(): void { console.log('UI Placeholder: setupResponsiveLayout'); }
    // --- END Placeholder Methods ---
}