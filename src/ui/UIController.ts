import { EngineConfig, EngineLayout, ValveTrainType, InductionType, FuelSystemType, FuelType } from '../core/types';
import { EngineSimulator } from '../simulation/EngineSimulator';
import { EngineModel } from '../components/EngineModel';

export class UIController {
    private simulator: EngineSimulator;
    private engineModel: EngineModel;
    private config: EngineConfig;
    private parameterControls: HTMLElement | null;
    private engineStats: HTMLElement | null;
    private chartInstances: Record<string, any> = {};
    
    constructor(engineConfig: EngineConfig) {
        this.config = engineConfig;
        this.simulator = new EngineSimulator(engineConfig);
        this.engineModel = new EngineModel('engine-container', engineConfig);
        
        this.parameterControls = document.getElementById('parameter-controls');
        this.engineStats = document.getElementById('engine-stats');
        
        this.initUI();
    }
    
    private initUI(): void {
        this.createEngineConfigControls();
        this.createTestButtons();
        this.updateEngineStats();
    }
    
    private createEngineConfigControls(): void {
        if (!this.parameterControls) return;
        
        // Clear existing controls
        this.parameterControls.innerHTML = '';
        
        // Create basic engine configuration group
        this.createParameterGroup('Basic Configuration', [
            { 
                id: 'cylinderCount', 
                label: 'Cylinder Count', 
                type: 'range', 
                min: 1, 
                max: 16, 
                step: 1, 
                value: this.config.cylinderCount 
            },
            { 
                id: 'displacement', 
                label: 'Displacement (cc)', 
                type: 'range', 
                min: 250, 
                max: 8000, 
                step: 50, 
                value: this.config.displacement 
            },
            { 
                id: 'bore', 
                label: 'Bore (mm)', 
                type: 'range', 
                min: 60, 
                max: 120, 
                step: 1, 
                value: this.config.bore 
            },
            { 
                id: 'stroke', 
                label: 'Stroke (mm)', 
                type: 'range', 
                min: 60, 
                max: 120, 
                step: 1, 
                value: this.config.stroke 
            },
            { 
                id: 'compressionRatio', 
                label: 'Compression Ratio', 
                type: 'range', 
                min: 7, 
                max: 15, 
                step: 0.1, 
                value: this.config.compressionRatio 
            },
            { 
                id: 'redline', 
                label: 'Redline (RPM)', 
                type: 'range', 
                min: 4000, 
                max: 12000, 
                step: 100, 
                value: this.config.redline 
            }
        ]);
        
        // Create layout and valvetrain group
        this.createParameterGroup('Layout & Valvetrain', [
            { 
                id: 'layout', 
                label: 'Engine Layout', 
                type: 'select', 
                options: Object.values(EngineLayout),
                value: this.config.layout 
            },
            { 
                id: 'valveCount', 
                label: 'Valves per Cylinder', 
                type: 'range', 
                min: 2, 
                max: 6, 
                step: 1, 
                value: this.config.valveCount 
            },
            { 
                id: 'valveTrain', 
                label: 'Valve Train Type', 
                type: 'select', 
                options: Object.values(ValveTrainType),
                value: this.config.valveTrain
            }
        ]);
        
        // Create induction and fuel system group
        this.createParameterGroup('Induction & Fuel System', [
            { 
                id: 'induction', 
                label: 'Induction Type', 
                type: 'select', 
                options: Object.values(InductionType),
                value: this.config.induction 
            },
            { 
                id: 'inductionPressure', 
                label: 'Boost Pressure (bar)', 
                type: 'range', 
                min: 1, 
                max: 3, 
                step: 0.1, 
                value: this.config.inductionPressure || 1.5,
                disabled: this.config.induction === InductionType.NATURALLY_ASPIRATED
            },
            { 
                id: 'fuelSystem', 
                label: 'Fuel System', 
                type: 'select', 
                options: Object.values(FuelSystemType),
                value: this.config.fuelSystem 
            },
            { 
                id: 'fuelType', 
                label: 'Fuel Type', 
                type: 'select', 
                options: Object.values(FuelType),
                value: this.config.fuelType 
            }
        ]);
    }
    
    private createParameterGroup(title: string, parameters: any[]): void {
        if (!this.parameterControls) return;
        
        const group = document.createElement('div');
        group.className = 'parameter-group';
        
        const titleElement = document.createElement('div');
        titleElement.className = 'parameter-title';
        titleElement.textContent = title;
        group.appendChild(titleElement);
        
        parameters.forEach(param => {
            const controlContainer = document.createElement('div');
            controlContainer.className = 'parameter-control';
            
            const label = document.createElement('label');
            label.htmlFor = param.id;
            label.textContent = param.label;
            controlContainer.appendChild(label);
            
            let input: HTMLInputElement | HTMLSelectElement;
            
            if (param.type === 'select') {
                input = document.createElement('select');
                param.options.forEach((option: string) => {
                    const optionElement = document.createElement('option');
                    optionElement.value = option;
                    optionElement.textContent = this.formatDisplayName(option);
                    optionElement.selected = option === param.value;
                    input.appendChild(optionElement);
                });
            } else {
                input = document.createElement('input');
                input.type = param.type;
                input.min = param.min?.toString() || '';
                input.max = param.max?.toString() || '';
                input.step = param.step?.toString() || '';
                input.value = param.value?.toString() || '';
                
                if (param.disabled) {
                    input.disabled = true;
                }
            }
            
            input.id = param.id;
            input.name = param.id;
            
            input.addEventListener('change', (event) => {
                const target = event.target as HTMLInputElement | HTMLSelectElement;
                let value: any = target.value;
                
                // Convert value to appropriate type
                if (param.type === 'range') {
                    value = parseFloat(value);
                }
                
                // Update config
                this.updateConfig({ [param.id]: value });
                
                // Update interdependent controls
                this.updateInterdependentControls(param.id, value);
                
                // If it's a value that affects the 3D model, update it
                if (['cylinderCount', 'layout', 'induction'].includes(param.id)) {
                    this.engineModel.updateEngineConfig(this.config);
                }
                
                // Update engine stats
                this.updateEngineStats();
            });
            
            controlContainer.appendChild(input);
            
            // Add value display for range inputs
            if (param.type === 'range') {
                const valueDisplay = document.createElement('div');
                valueDisplay.className = 'value-display';
                valueDisplay.textContent = param.value.toString();
                
                input.addEventListener('input', (event) => {
                    const target = event.target as HTMLInputElement;
                    valueDisplay.textContent = target.value;
                });
                
                controlContainer.appendChild(valueDisplay);
            }
            
            group.appendChild(controlContainer);
        });
        
        this.parameterControls.appendChild(group);
    }
    
    private createTestButtons(): void {
        if (!this.parameterControls) return;
        
        const buttonsGroup = document.createElement('div');
        buttonsGroup.className = 'parameter-group';
        
        // Create dyno test button
        const dynoButton = document.createElement('button');
        dynoButton.textContent = 'Run Dyno Test';
        dynoButton.style.margin = '10px 0';
        dynoButton.style.padding = '8px 16px';
        dynoButton.style.backgroundColor = '#4CAF50';
        dynoButton.style.color = 'white';
        dynoButton.style.border = 'none';
        dynoButton.style.borderRadius = '4px';
        dynoButton.style.cursor = 'pointer';
        
        dynoButton.addEventListener('click', () => {
            this.runDynoTest();
        });
        
        buttonsGroup.appendChild(dynoButton);
        
        // Create engine start/stop button
        const engineButton = document.createElement('button');
        engineButton.textContent = 'Start Engine';
        engineButton.style.margin = '10px 0 10px 10px';
        engineButton.style.padding = '8px 16px';
        engineButton.style.backgroundColor = '#2196F3';
        engineButton.style.color = 'white';
        engineButton.style.border = 'none';
        engineButton.style.borderRadius = '4px';
        engineButton.style.cursor = 'pointer';
        
        let engineRunning = false;
        
        engineButton.addEventListener('click', () => {
            if (!engineRunning) {
                this.engineModel.startEngine(this.simulator.getConfig().redline / 2);
                engineButton.textContent = 'Stop Engine';
                engineRunning = true;
            } else {
                this.engineModel.stopEngine();
                engineButton.textContent = 'Start Engine';
                engineRunning = false;
            }
        });
        
        buttonsGroup.appendChild(engineButton);
        
        this.parameterControls.appendChild(buttonsGroup);
    }
    
    private updateInterdependentControls(changedParamId: string, value: any): void {
        // Handle interdependent parameters
        if (changedParamId === 'induction') {
            const boostControl = document.getElementById('inductionPressure') as HTMLInputElement;
            if (boostControl) {
                boostControl.disabled = value === InductionType.NATURALLY_ASPIRATED;
            }
        }
        
        // Recalculate displacement when bore or stroke changes
        if (changedParamId === 'bore' || changedParamId === 'stroke') {
            const bore = changedParamId === 'bore' ? value : this.config.bore;
            const stroke = changedParamId === 'stroke' ? value : this.config.stroke;
            
            // Displacement calculation: π * (bore/2)² * stroke * cylinders (in cc)
            const newDisplacement = Math.round(
                Math.PI * Math.pow(bore / 2, 2) * stroke * this.config.cylinderCount / 1000
            );
            
            this.updateConfig({ displacement: newDisplacement });
            
            // Update displacement slider if it exists
            const displacementControl = document.getElementById('displacement') as HTMLInputElement;
            if (displacementControl) {
                displacementControl.value = newDisplacement.toString();
                
                // Update display value
                const container = displacementControl.parentElement;
                if (container) {
                    const valueDisplay = container.querySelector('.value-display');
                    if (valueDisplay) {
                        valueDisplay.textContent = newDisplacement.toString();
                    }
                }
            }
        }
    }
    
    private updateConfig(partialConfig: Partial<EngineConfig>): void {
        this.config = { ...this.config, ...partialConfig };
        this.simulator.updateConfig(this.config);
    }
    
    private updateEngineStats(): void {
        if (!this.engineStats) return;
        
        // Clear stats area
        this.engineStats.innerHTML = '';
        
        // Run simulation
        const performance = this.simulator.simulatePerformance();
        
        // Create stats container
        const statsContainer = document.createElement('div');
        statsContainer.style.padding = '10px 0';
        
        // Display key stats
        const peakPower = Math.max(...performance.power);
        const peakTorque = Math.max(...performance.torque);
        const peakPowerRPM = this.simulator.getRpmValues()[performance.power.indexOf(peakPower)];
        const peakTorqueRPM = this.simulator.getRpmValues()[performance.torque.indexOf(peakTorque)];
        
        const stats = [
            { label: 'Peak Power', value: `${peakPower.toFixed(1)} kW (${Math.round(peakPower * 1.34)} hp) @ ${peakPowerRPM} RPM` },
            { label: 'Peak Torque', value: `${peakTorque.toFixed(1)} Nm @ ${peakTorqueRPM} RPM` },
            { label: 'Reliability', value: `${performance.reliability.toFixed(1)}%` },
            { label: 'Avg. Efficiency', value: `${(performance.efficiency.reduce((a: number, b: number) => a + b, 0) / performance.efficiency.length).toFixed(1)}%` },
            { label: 'Avg. Emissions', value: `CO₂: ${(performance.emissions.co2.reduce((a: number, b: number) => a + b, 0) / performance.emissions.co2.length).toFixed(1)} g/km, NOₓ: ${(performance.emissions.nox.reduce((a: number, b: number) => a + b, 0) / performance.emissions.nox.length).toFixed(3)} g/km` }
        ];
        
        stats.forEach(stat => {
            const statRow = document.createElement('div');
            statRow.style.margin = '5px 0';
            statRow.style.display = 'flex';
            statRow.style.justifyContent = 'space-between';
            
            const label = document.createElement('span');
            label.style.fontWeight = 'bold';
            label.textContent = stat.label + ':';
            
            const value = document.createElement('span');
            value.textContent = stat.value;
            
            statRow.appendChild(label);
            statRow.appendChild(value);
            statsContainer.appendChild(statRow);
        });
        
        this.engineStats.appendChild(statsContainer);
        
        // Create canvas for power/torque chart
        const chartContainer = document.createElement('div');
        chartContainer.style.marginTop = '20px';
        
        const chartCanvas = document.createElement('canvas');
        chartCanvas.id = 'performance-chart';
        chartCanvas.height = 200;
        
        chartContainer.appendChild(chartCanvas);
        this.engineStats.appendChild(chartContainer);
        
        // We'd need to implement the actual chart drawing here
        // In a real implementation, you would use a library like Chart.js
        this.drawPerformanceChart();
    }
    
    private drawPerformanceChart(): void {
        // In a real implementation, this would create a line chart showing power and torque curves
        // using a library like Chart.js
        
        // This is a placeholder for actual chart implementation
        const chartCanvas = document.getElementById('performance-chart') as HTMLCanvasElement;
        if (!chartCanvas) return;
        
        const ctx = chartCanvas.getContext('2d');
        if (!ctx) return;
        
        // Clear canvas
        ctx.clearRect(0, 0, chartCanvas.width, chartCanvas.height);
        
        // Get performance data
        const performance = this.simulator.simulatePerformance();
        const rpmValues = this.simulator.getRpmValues();
        
        // Define chart area
        const margin = { top: 20, right: 20, bottom: 30, left: 40 };
        const width = chartCanvas.width - margin.left - margin.right;
        const height = chartCanvas.height - margin.top - margin.bottom;
        
        // Draw chart background
        ctx.fillStyle = '#f0f0f0';
        ctx.fillRect(margin.left, margin.top, width, height);
        
        // Draw axes
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(margin.left, margin.top);
        ctx.lineTo(margin.left, margin.top + height);
        ctx.lineTo(margin.left + width, margin.top + height);
        ctx.stroke();
        
        // Helper function to scale data to fit the chart
        const scaleX = (rpm: number) => {
            const minRPM = rpmValues[0];
            const maxRPM = rpmValues[rpmValues.length - 1];
            return margin.left + (rpm - minRPM) / (maxRPM - minRPM) * width;
        };
        
        const scaleY = (value: number, max: number) => {
            return margin.top + height - (value / max) * height;
        };
        
        // Find max values for scaling
        const maxPower = Math.max(...performance.power) * 1.1; // Add 10% margin
        const maxTorque = Math.max(...performance.torque) * 1.1;
        
        // Draw power curve
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        for (let i = 0; i < rpmValues.length; i++) {
            const x = scaleX(rpmValues[i]);
            const y = scaleY(performance.power[i], maxPower);
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
        
        // Draw torque curve
        ctx.strokeStyle = '#0000ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        for (let i = 0; i < rpmValues.length; i++) {
            const x = scaleX(rpmValues[i]);
            const y = scaleY(performance.torque[i], maxTorque);
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
        
        // Draw axis labels
        ctx.fillStyle = '#000';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        
        // X-axis labels (RPM)
        for (let i = 0; i < rpmValues.length; i += 4) {
            const x = scaleX(rpmValues[i]);
            ctx.fillText(rpmValues[i].toString(), x, margin.top + height + 15);
        }
        
        // Y-axis label (left - power)
        ctx.save();
        ctx.translate(margin.left - 25, margin.top + height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = '#ff0000';
        ctx.textAlign = 'center';
        ctx.fillText('Power (kW)', 0, 0);
        ctx.restore();
        
        // Y-axis label (right - torque)
        ctx.save();
        ctx.translate(margin.left + width + 25, margin.top + height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#0000ff';
        ctx.textAlign = 'center';
        ctx.fillText('Torque (Nm)', 0, 0);
        ctx.restore();
        
        // Legend
        ctx.fillStyle = '#000';
        ctx.textAlign = 'left';
        ctx.fillText('Power', margin.left + 10, margin.top + 10);
        ctx.fillText('Torque', margin.left + 80, margin.top + 10);
        
        ctx.strokeStyle = '#ff0000';
        ctx.beginPath();
        ctx.moveTo(margin.left + 50, margin.top + 10);
        ctx.lineTo(margin.left + 70, margin.top + 10);
        ctx.stroke();
        
        ctx.strokeStyle = '#0000ff';
        ctx.beginPath();
        ctx.moveTo(margin.left + 120, margin.top + 10);
        ctx.lineTo(margin.left + 140, margin.top + 10);
        ctx.stroke();
    }
    
    private runDynoTest(): void {
        // Run the test
        const testResult = this.simulator.runDynoTest();
        
        // Update engine stats
        this.updateEngineStats();
        
        // Display test results
        if (!this.engineStats) return;
        
        const resultContainer = document.createElement('div');
        resultContainer.style.marginTop = '20px';
        resultContainer.style.padding = '10px';
        resultContainer.style.backgroundColor = '#f0f0f0';
        resultContainer.style.borderRadius = '4px';
        
        const title = document.createElement('h3');
        title.textContent = 'Dyno Test Results';
        title.style.margin = '0 0 10px 0';
        resultContainer.appendChild(title);
        
        const resultsList = document.createElement('ul');
        resultsList.style.margin = '0';
        resultsList.style.paddingLeft = '20px';
        
        const resultItems = [
            `Peak Power: ${testResult.peakPower.toFixed(1)} kW (${Math.round(testResult.peakPower * 1.34)} hp)`,
            `Peak Torque: ${testResult.peakTorque.toFixed(1)} Nm`,
            `Average Fuel Consumption: ${testResult.averageFuelConsumption.toFixed(1)} g/kWh`,
            `Test Duration: ${testResult.duration} seconds`
        ];
        
        resultItems.forEach(item => {
            const listItem = document.createElement('li');
            listItem.textContent = item;
            resultsList.appendChild(listItem);
        });
        
        resultContainer.appendChild(resultsList);
        
        // Add failures if any
        if (testResult.failures.length > 0) {
            const failuresTitle = document.createElement('h4');
            failuresTitle.textContent = 'Issues Detected:';
            failuresTitle.style.color = '#d32f2f';
            failuresTitle.style.margin = '10px 0 5px 0';
            resultContainer.appendChild(failuresTitle);
            
            const failuresList = document.createElement('ul');
            failuresList.style.margin = '0';
            failuresList.style.paddingLeft = '20px';
            
            testResult.failures.forEach(failure => {
                const listItem = document.createElement('li');
                listItem.textContent = failure;
                listItem.style.color = '#d32f2f';
                failuresList.appendChild(listItem);
            });
            
            resultContainer.appendChild(failuresList);
        }
        
        this.engineStats.appendChild(resultContainer);
    }
    
    // Helper to format enum values for display
    private formatDisplayName(value: string): string {
        return value
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }
} 