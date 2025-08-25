# Physics Calculations - 3D Interactive Simulations

A comprehensive Three.js-based physics simulation platform that demonstrates various physics concepts through interactive 3D visualizations.

## Features

### Available Simulations

1. **Projectile Motion** - Demonstrates parabolic trajectories under gravity with air resistance
2. **Simple Pendulum** - Shows harmonic motion and energy conservation
3. **Spring-Mass System** - Illustrates Hooke's law and oscillatory motion
4. **Wave Propagation** - Visualizes wave properties and behavior
5. **Particle System** - Demonstrates collective particle behavior
6. **Collision Dynamics** - Shows momentum and energy conservation in collisions
7. **Gravitational Field** - Simulates orbital mechanics and gravitational attraction
8. **Electromagnetic Field** - Demonstrates Coulomb's law and electric field interactions

### Interactive Controls

- Real-time parameter adjustment with sliders
- Play/pause/reset functionality
- Data export capabilities
- Multiple simulation presets
- Performance monitoring

### Physics Features

- Realistic physics simulation using Cannon.js
- Energy conservation visualization
- Force vector displays
- Trajectory tracking
- Mathematical equation references

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- Modern web browser with WebGL support

### Installation

1. Clone or download the project
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:3000`

### Building for Production

```bash
npm run build
```

## Usage

1. **Select a Simulation**: Use the dropdown menu to choose from available physics simulations
2. **Adjust Parameters**: Use the control sliders to modify simulation parameters in real-time
3. **Control Playback**: Use Play/Pause/Reset buttons to control the simulation
4. **Export Data**: Click the Export button to download simulation data as JSON
5. **View Information**: Check the info panel for equations and current values

## Technical Details

### Architecture

- **Three.js**: 3D rendering and visualization
- **Cannon.js**: Physics simulation engine
- **Vite**: Build tool and development server
- **Modular Design**: Separate classes for each simulation type

### Key Components

- `SceneManager`: Handles 3D scene setup and rendering
- `PhysicsEngine`: Manages physics world and calculations
- `SimulationManager`: Coordinates different simulation types
- `UIController`: Manages user interface and controls
- `BaseSimulation`: Abstract base class for all simulations

### Simulation Classes

Each simulation extends `BaseSimulation` and implements:
- `initialize()`: Set up simulation objects and physics
- `update(deltaTime)`: Update simulation state each frame
- `getControls()`: Define UI controls for parameters
- `getInfo()`: Provide educational information and equations

## Educational Value

This project serves as an educational tool for:
- Physics students learning fundamental concepts
- Educators demonstrating physics principles
- Developers interested in physics simulation
- Anyone curious about how physics works in 3D space

### Physics Concepts Covered

- **Mechanics**: Motion, forces, energy, momentum
- **Oscillations**: Simple harmonic motion, damping, resonance
- **Waves**: Propagation, frequency, wavelength, amplitude
- **Gravitation**: Orbital mechanics, gravitational fields
- **Electromagnetism**: Coulomb's law, electric fields
- **Collisions**: Elastic and inelastic collisions, conservation laws

## Customization

### Adding New Simulations

1. Create a new class extending `BaseSimulation`
2. Implement required methods (`initialize`, `update`, `getControls`, `getInfo`)
3. Register the simulation in `SimulationManager`
4. Add the option to the HTML select element

### Modifying Existing Simulations

Each simulation class contains:
- `parameters`: Adjustable simulation parameters
- Physics setup in `initialize()`
- Real-time updates in `update()`
- UI controls definition in `getControls()`

## Performance

- Optimized rendering with Three.js
- Efficient physics calculations with Cannon.js
- Real-time performance monitoring with Stats.js
- Responsive design for various screen sizes

## Browser Compatibility

- Chrome (recommended)
- Firefox
- Safari
- Edge

Requires WebGL support for 3D rendering.

## License

MIT License - Feel free to use for educational purposes.

## Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues for:
- New simulation types
- Bug fixes
- Performance improvements
- Educational content enhancements

## Acknowledgments

- Three.js community for excellent 3D library
- Cannon.js for physics simulation
- Physics educators for inspiration and validation