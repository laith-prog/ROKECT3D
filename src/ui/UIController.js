export class UIController {
    constructor(simulationManager) {
        this.simulationManager = simulationManager;
        this.controlsContainer = document.getElementById('controls-container');
        this.currentControls = [];
        
        this.init();
    }

    init() {
        // Listen for simulation changes
        this.setupSimulationListener();
        
        // Initialize with current simulation
        this.updateControls();
    }

    setupSimulationListener() {
        const simulationSelect = document.getElementById('simulation-select');
        simulationSelect.addEventListener('change', () => {
            // Small delay to allow simulation to switch
            setTimeout(() => {
                this.updateControls();
            }, 100);
        });
    }

    updateControls() {
        // Clear existing controls
        this.clearControls();
        
        // Get controls from current simulation
        const controls = this.simulationManager.getControls();
        
        if (controls && controls.length > 0) {
            controls.forEach(control => {
                this.createControl(control);
            });
        }
        
        // Update simulation info
        this.simulationManager.updateSimulationInfo();
    }

    clearControls() {
        this.controlsContainer.innerHTML = '';
        this.currentControls = [];
    }

    createControl(controlConfig) {
        const controlGroup = document.createElement('div');
        controlGroup.className = 'control-group';
        
        // Create label
        const label = document.createElement('label');
        label.textContent = controlConfig.label;
        label.setAttribute('for', controlConfig.name);
        controlGroup.appendChild(label);
        
        // Create input based on type
        let input;
        switch (controlConfig.type) {
            case 'range':
                input = this.createRangeInput(controlConfig);
                break;
            case 'checkbox':
                input = this.createCheckboxInput(controlConfig);
                break;
            case 'select':
                input = this.createSelectInput(controlConfig);
                break;
            case 'number':
                input = this.createNumberInput(controlConfig);
                break;
            default:
                input = this.createTextInput(controlConfig);
        }
        
        controlGroup.appendChild(input);
        
        // Add value display for range inputs
        if (controlConfig.type === 'range') {
            const valueDisplay = document.createElement('div');
            valueDisplay.className = 'value-display';
            valueDisplay.textContent = this.formatValue(controlConfig.value, controlConfig);
            valueDisplay.id = `${controlConfig.name}-value`;
            controlGroup.appendChild(valueDisplay);
        }
        
        this.controlsContainer.appendChild(controlGroup);
        this.currentControls.push({
            name: controlConfig.name,
            element: input,
            config: controlConfig
        });
    }

    createRangeInput(config) {
        const input = document.createElement('input');
        input.type = 'range';
        input.id = config.name;
        input.name = config.name;
        input.min = config.min;
        input.max = config.max;
        input.step = config.step;
        input.value = config.value;
        
        // Add event listener
        input.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this.handleParameterChange(config.name, value);
            
            // Update value display
            const valueDisplay = document.getElementById(`${config.name}-value`);
            if (valueDisplay) {
                valueDisplay.textContent = this.formatValue(value, config);
            }
        });
        
        return input;
    }

    createCheckboxInput(config) {
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = config.name;
        input.name = config.name;
        input.checked = config.value;
        
        input.addEventListener('change', (e) => {
            this.handleParameterChange(config.name, e.target.checked);
        });
        
        return input;
    }

    createSelectInput(config) {
        const select = document.createElement('select');
        select.id = config.name;
        select.name = config.name;
        
        config.options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option.value;
            optionElement.textContent = option.label;
            if (option.value === config.value) {
                optionElement.selected = true;
            }
            select.appendChild(optionElement);
        });
        
        select.addEventListener('change', (e) => {
            this.handleParameterChange(config.name, e.target.value);
        });
        
        return select;
    }

    createNumberInput(config) {
        const input = document.createElement('input');
        input.type = 'number';
        input.id = config.name;
        input.name = config.name;
        input.min = config.min;
        input.max = config.max;
        input.step = config.step;
        input.value = config.value;
        
        input.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            if (!isNaN(value)) {
                this.handleParameterChange(config.name, value);
            }
        });
        
        return input;
    }

    createTextInput(config) {
        const input = document.createElement('input');
        input.type = 'text';
        input.id = config.name;
        input.name = config.name;
        input.value = config.value;
        
        input.addEventListener('input', (e) => {
            this.handleParameterChange(config.name, e.target.value);
        });
        
        return input;
    }

    handleParameterChange(name, value) {
        // Update simulation parameter
        this.simulationManager.updateParameter(name, value);
        
        // Update simulation info display
        setTimeout(() => {
            this.simulationManager.updateSimulationInfo();
        }, 50);
    }

    formatValue(value, config) {
        if (typeof value === 'number') {
            // Determine decimal places based on step
            let decimals = 0;
            if (config.step) {
                const stepStr = config.step.toString();
                if (stepStr.includes('.')) {
                    decimals = stepStr.split('.')[1].length;
                }
            }
            return value.toFixed(decimals);
        }
        return value.toString();
    }

    // Method to update a specific control value (useful for reset functionality)
    updateControlValue(name, value) {
        const control = this.currentControls.find(c => c.name === name);
        if (control) {
            control.element.value = value;
            
            // Update value display if it's a range input
            if (control.config.type === 'range') {
                const valueDisplay = document.getElementById(`${name}-value`);
                if (valueDisplay) {
                    valueDisplay.textContent = this.formatValue(value, control.config);
                }
            }
        }
    }

    // Method to disable/enable all controls
    setControlsEnabled(enabled) {
        this.currentControls.forEach(control => {
            control.element.disabled = !enabled;
        });
    }

    // Method to get current control values
    getCurrentValues() {
        const values = {};
        this.currentControls.forEach(control => {
            let value = control.element.value;
            
            // Convert to appropriate type
            if (control.config.type === 'range' || control.config.type === 'number') {
                value = parseFloat(value);
            } else if (control.config.type === 'checkbox') {
                value = control.element.checked;
            }
            
            values[control.name] = value;
        });
        return values;
    }

    // Method to set control values (useful for loading presets)
    setControlValues(values) {
        Object.entries(values).forEach(([name, value]) => {
            this.updateControlValue(name, value);
            this.handleParameterChange(name, value);
        });
    }

    // Method to create preset buttons
    createPresetButtons(presets) {
        const presetsContainer = document.createElement('div');
        presetsContainer.className = 'presets-container';
        
        const presetsLabel = document.createElement('h4');
        presetsLabel.textContent = 'Presets:';
        presetsContainer.appendChild(presetsLabel);
        
        presets.forEach(preset => {
            const button = document.createElement('button');
            button.className = 'btn preset-btn';
            button.textContent = preset.name;
            button.style.margin = '2px';
            button.style.fontSize = '12px';
            
            button.addEventListener('click', () => {
                this.setControlValues(preset.values);
            });
            
            presetsContainer.appendChild(button);
        });
        
        this.controlsContainer.appendChild(presetsContainer);
    }

    destroy() {
        this.clearControls();
        this.simulationManager = null;
    }
}