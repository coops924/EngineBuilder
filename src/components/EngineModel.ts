import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { EngineConfig, EngineLayout } from '../core/types';
import { InductionType } from '../core/types';

export class EngineModel {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private controls: OrbitControls;
    private engineGroup: THREE.Group;
    private engineConfig: EngineConfig;
    private animationId: number | null = null;
    private running: boolean = false;
    private rpm: number = 0;

    constructor(containerId: string, config: EngineConfig) {
        this.engineConfig = config;
        
        // Create scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a1a);
        
        // Create camera
        this.camera = new THREE.PerspectiveCamera(
            75, 
            window.innerWidth / window.innerHeight, 
            0.1, 
            1000
        );
        this.camera.position.z = 5;
        
        // Create renderer
        const container = document.getElementById(containerId);
        if (!container) {
            throw new Error(`Container with id ${containerId} not found`);
        }
        
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight || window.innerHeight;
        
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(containerWidth, containerHeight);
        container.appendChild(this.renderer.domElement);
        
        // Create controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        
        // Create lighting
        this.setupLighting();
        
        // Create engine group
        this.engineGroup = new THREE.Group();
        this.scene.add(this.engineGroup);
        
        // Build engine based on config
        this.buildEngine();
        
        // Handle window resize
        window.addEventListener('resize', this.onWindowResize.bind(this));
        
        // Start animation loop
        this.animate();
    }
    
    private setupLighting(): void {
        // Add ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 1.5);
        this.scene.add(ambientLight);
        
        // Add directional light
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(5, 10, 7.5);
        this.scene.add(directionalLight);
        
        // Add point lights for more realistic engine bay lighting
        const pointLight1 = new THREE.PointLight(0xffffff, 0.8);
        pointLight1.position.set(5, 5, 5);
        this.scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0xffffff, 0.8);
        pointLight2.position.set(-5, 5, -5);
        this.scene.add(pointLight2);
    }
    
    private buildEngine(): void {
        // Clear previous engine
        while (this.engineGroup.children.length > 0) {
            this.engineGroup.remove(this.engineGroup.children[0]);
        }
        
        // Create engine block
        this.createEngineBlock();
        
        // Create cylinders
        this.createCylinders();
        
        // Create crankshaft
        this.createCrankshaft();
        
        // Add other components based on engine configuration
        if (this.engineConfig.induction !== 'naturally_aspirated') {
            this.createForcedInduction();
        }
        
        // Center the engine in the scene
        this.engineGroup.position.set(0, 0, 0);
    }
    
    private createEngineBlock(): void {
        // Determine block dimensions based on engine parameters
        let blockWidth = 1 + (this.engineConfig.cylinderCount * 0.2);
        let blockHeight = 1.5;
        let blockDepth = 1.2;
        
        const isV15 = this.engineConfig.layout === EngineLayout.V15;
        const isV60 = this.engineConfig.layout === EngineLayout.V60;
        const isV90 = this.engineConfig.layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlatOrBoxer = this.engineConfig.layout === EngineLayout.BOXER || this.engineConfig.layout === EngineLayout.FLAT;

        // Adjust dimensions based on layout
        if (isSpecificV) {
            blockWidth = blockWidth * 0.7;
            blockHeight = blockHeight * 1.2;
        } else if (isFlatOrBoxer) {
            blockWidth = blockWidth * 0.7;
            blockDepth = blockDepth * 1.5;
        } else if (this.engineConfig.layout === EngineLayout.W) {
            blockWidth = blockWidth * 0.7;
            blockHeight = blockHeight * 1.3;
            blockDepth = blockDepth * 1.2;
        }
        
        // Create engine block geometry
        const blockGeometry = new THREE.BoxGeometry(blockWidth, blockHeight, blockDepth);
        
        // Create engine block material
        const blockMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x888888, 
            specular: 0x111111, 
            shininess: 20 
        });
        
        // Create engine block mesh
        const blockMesh = new THREE.Mesh(blockGeometry, blockMaterial);
        this.engineGroup.add(blockMesh);
    }
    
    private createCylinders(): void {
        const cylinderCount = this.engineConfig.cylinderCount;
        const cylinderDiameter = this.engineConfig.bore / 100; // Convert mm to scaled units
        const cylinderHeight = this.engineConfig.stroke / 80; // Convert mm to scaled units
        
        const cylinderGeometry = new THREE.CylinderGeometry(
            cylinderDiameter / 2,
            cylinderDiameter / 2,
            cylinderHeight,
            32
        );
        
        const cylinderMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x444444, 
            specular: 0x222222, 
            shininess: 30 
        });
        
        const layout = this.engineConfig.layout;
        const isV15 = layout === EngineLayout.V15;
        const isV60 = layout === EngineLayout.V60;
        const isV90 = layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlatOrBoxer = layout === EngineLayout.BOXER || layout === EngineLayout.FLAT;

        // Position cylinders based on engine layout
        if (layout === EngineLayout.INLINE) {
            this.createInlineCylinders(cylinderCount, cylinderGeometry, cylinderMaterial, cylinderHeight);
        } else if (isSpecificV) {
            const bankAngle = isV15 ? (15 * Math.PI/180) : (isV60 ? (60 * Math.PI/180) : (90 * Math.PI/180));
            this.createVCylinders(cylinderCount, cylinderGeometry, cylinderMaterial, cylinderHeight, bankAngle);
        } else if (isFlatOrBoxer) {
            this.createBoxerCylinders(cylinderCount, cylinderGeometry, cylinderMaterial, cylinderHeight);
        } else if (layout === EngineLayout.RADIAL) {
            this.createRadialCylinders(cylinderCount, cylinderGeometry, cylinderMaterial, cylinderHeight);
        } else if (layout === EngineLayout.W) {
             this.createWCylinders(cylinderCount, cylinderGeometry, cylinderMaterial, cylinderHeight);
        } else {
             this.createInlineCylinders(cylinderCount, cylinderGeometry, cylinderMaterial, cylinderHeight);
        }
    }
    
    private createInlineCylinders(
        count: number, 
        geometry: THREE.CylinderGeometry, 
        material: THREE.MeshPhongMaterial,
        height: number
    ): void {
        const spacing = 0.25;
        const startX = -((count - 1) * spacing) / 2;
        
        for (let i = 0; i < count; i++) {
            const cylinder = new THREE.Mesh(geometry, material);
            cylinder.position.set(startX + i * spacing, height / 2 + 0.2, 0);
            cylinder.rotation.x = Math.PI / 2;
            this.engineGroup.add(cylinder);
            
            // Add piston
            this.createPiston(cylinder.position.x, cylinder.position.y - height / 2, cylinder.position.z, geometry.parameters.radiusTop * 0.9);
        }
    }
    
    private createVCylinders(
        count: number, 
        geometry: THREE.CylinderGeometry, 
        material: THREE.MeshPhongMaterial,
        height: number,
        bankAngle: number
    ): void {
        const spacing = 0.25;
        const startX = -((Math.ceil(count / 2) - 1) * spacing) / 2;
        
        for (let i = 0; i < Math.ceil(count / 2); i++) {
            // Left bank
            const cylinderLeft = new THREE.Mesh(geometry, material);
            cylinderLeft.position.set(startX + i * spacing, height / 2 + 0.3, -0.2);
            cylinderLeft.rotation.x = Math.PI / 2 - bankAngle / 2;
            cylinderLeft.rotation.z = -bankAngle / 2;
            this.engineGroup.add(cylinderLeft);
            
            // Add piston
            this.createPiston(
                cylinderLeft.position.x, 
                cylinderLeft.position.y - (height / 2) * Math.cos(bankAngle), 
                cylinderLeft.position.z + (height / 2) * Math.sin(bankAngle), 
                geometry.parameters.radiusTop * 0.9
            );
            
            // Right bank (if needed)
            if (i < Math.floor(count / 2)) {
                const cylinderRight = new THREE.Mesh(geometry, material);
                cylinderRight.position.set(startX + i * spacing, height / 2 + 0.3, 0.2);
                cylinderRight.rotation.x = Math.PI / 2 + bankAngle / 2;
                cylinderRight.rotation.z = bankAngle / 2;
                this.engineGroup.add(cylinderRight);
                
                // Add piston
                this.createPiston(
                    cylinderRight.position.x, 
                    cylinderRight.position.y - (height / 2) * Math.cos(bankAngle), 
                    cylinderRight.position.z - (height / 2) * Math.sin(bankAngle), 
                    geometry.parameters.radiusTop * 0.9
                );
            }
        }
    }
    
    private createBoxerCylinders(
        count: number, 
        geometry: THREE.CylinderGeometry, 
        material: THREE.MeshPhongMaterial,
        height: number
    ): void {
        const spacing = 0.25;
        const startX = -((Math.ceil(count / 2) - 1) * spacing) / 2;
        
        for (let i = 0; i < Math.ceil(count / 2); i++) {
            // Left side
            const cylinderLeft = new THREE.Mesh(geometry, material);
            cylinderLeft.position.set(startX + i * spacing, 0, -0.5);
            cylinderLeft.rotation.z = Math.PI / 2;
            this.engineGroup.add(cylinderLeft);
            
            // Add piston
            this.createPiston(
                cylinderLeft.position.x, 
                cylinderLeft.position.y, 
                cylinderLeft.position.z + height / 2, 
                geometry.parameters.radiusTop * 0.9
            );
            
            // Right side (if needed)
            if (i < Math.floor(count / 2)) {
                const cylinderRight = new THREE.Mesh(geometry, material);
                cylinderRight.position.set(startX + i * spacing, 0, 0.5);
                cylinderRight.rotation.z = -Math.PI / 2;
                this.engineGroup.add(cylinderRight);
                
                // Add piston
                this.createPiston(
                    cylinderRight.position.x, 
                    cylinderRight.position.y, 
                    cylinderRight.position.z - height / 2, 
                    geometry.parameters.radiusTop * 0.9
                );
            }
        }
    }
    
    private createRadialCylinders(
        count: number, 
        geometry: THREE.CylinderGeometry, 
        material: THREE.MeshPhongMaterial,
        height: number
    ): void {
        const radius = 0.8;
        
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const cylinderX = Math.cos(angle) * radius;
            const cylinderZ = Math.sin(angle) * radius;
            
            const cylinder = new THREE.Mesh(geometry, material);
            cylinder.position.set(cylinderX, 0, cylinderZ);
            
            // Rotate cylinder to point outward from center
            cylinder.rotation.x = Math.PI / 2;
            cylinder.rotation.z = -angle;
            
            this.engineGroup.add(cylinder);
            
            // Add piston
            this.createPiston(
                cylinderX - Math.cos(angle) * (height / 2), 
                0, 
                cylinderZ - Math.sin(angle) * (height / 2), 
                geometry.parameters.radiusTop * 0.9
            );
        }
    }
    
    private createWCylinders(
        count: number, 
        geometry: THREE.CylinderGeometry, 
        material: THREE.MeshPhongMaterial,
        height: number
    ): void {
        // W engines typically have 3 cylinder banks
        const cylindersPerBank = Math.ceil(count / 3);
        const spacing = 0.25;
        const startX = -((cylindersPerBank - 1) * spacing) / 2;
        const bankAngle = Math.PI / 6; // 30 degrees
        
        for (let i = 0; i < cylindersPerBank; i++) {
            // Left bank
            if (i < count) {
                const cylinderLeft = new THREE.Mesh(geometry, material);
                cylinderLeft.position.set(startX + i * spacing, height / 2 + 0.3, -0.3);
                cylinderLeft.rotation.x = Math.PI / 2 - bankAngle;
                cylinderLeft.rotation.z = -bankAngle;
                this.engineGroup.add(cylinderLeft);
                
                // Add piston
                this.createPiston(
                    cylinderLeft.position.x, 
                    cylinderLeft.position.y - (height / 2) * Math.cos(bankAngle), 
                    cylinderLeft.position.z + (height / 2) * Math.sin(bankAngle), 
                    geometry.parameters.radiusTop * 0.9
                );
            }
            
            // Center bank
            if (i + cylindersPerBank < count) {
                const cylinderCenter = new THREE.Mesh(geometry, material);
                cylinderCenter.position.set(startX + i * spacing, height / 2 + 0.4, 0);
                cylinderCenter.rotation.x = Math.PI / 2;
                this.engineGroup.add(cylinderCenter);
                
                // Add piston
                this.createPiston(
                    cylinderCenter.position.x, 
                    cylinderCenter.position.y - height / 2, 
                    cylinderCenter.position.z, 
                    geometry.parameters.radiusTop * 0.9
                );
            }
            
            // Right bank
            if (i + 2 * cylindersPerBank < count) {
                const cylinderRight = new THREE.Mesh(geometry, material);
                cylinderRight.position.set(startX + i * spacing, height / 2 + 0.3, 0.3);
                cylinderRight.rotation.x = Math.PI / 2 + bankAngle;
                cylinderRight.rotation.z = bankAngle;
                this.engineGroup.add(cylinderRight);
                
                // Add piston
                this.createPiston(
                    cylinderRight.position.x, 
                    cylinderRight.position.y - (height / 2) * Math.cos(bankAngle), 
                    cylinderRight.position.z - (height / 2) * Math.sin(bankAngle), 
                    geometry.parameters.radiusTop * 0.9
                );
            }
        }
    }
    
    private createPiston(x: number, y: number, z: number, radius: number): void {
        const pistonGeometry = new THREE.CylinderGeometry(radius, radius, 0.1, 32);
        const pistonMaterial = new THREE.MeshPhongMaterial({
            color: 0xCCCCCC,
            specular: 0x444444,
            shininess: 60
        });
        
        const piston = new THREE.Mesh(pistonGeometry, pistonMaterial);
        piston.position.set(x, y, z);
        this.engineGroup.add(piston);
    }
    
    private createCrankshaft(): void {
        const crankshaftGeometry = new THREE.CylinderGeometry(0.1, 0.1, 1.2, 32);
        const crankshaftMaterial = new THREE.MeshPhongMaterial({
            color: 0x333333,
            specular: 0x555555,
            shininess: 80
        });
        
        const crankshaft = new THREE.Mesh(crankshaftGeometry, crankshaftMaterial);
        crankshaft.rotation.z = Math.PI / 2;
        crankshaft.position.y = -0.5;
        this.engineGroup.add(crankshaft);
        
        // Add journals
        this.createCrankJournals();
    }
    
    private createCrankJournals(): void {
        const journalCount = this.engineConfig.cylinderCount;
        const spacing = 0.2;
        const startX = -((journalCount - 1) * spacing) / 2;
        
        const journalGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.1, 32);
        const journalMaterial = new THREE.MeshPhongMaterial({
            color: 0x555555,
            specular: 0x888888,
            shininess: 80
        });
        
        for (let i = 0; i < journalCount; i++) {
            const journal = new THREE.Mesh(journalGeometry, journalMaterial);
            journal.position.set(startX + i * spacing, -0.5, 0);
            journal.rotation.z = Math.PI / 2;
            this.engineGroup.add(journal);
        }
    }
    
    private createForcedInduction(): void {
        switch (this.engineConfig.induction) {
            case InductionType.SINGLE_TURBOCHARGER:
            case InductionType.TWIN_TURBOCHARGER:
            case InductionType.TWIN_SCROLL_TURBO:
            case InductionType.VARIABLE_GEOMETRY_TURBO:
            case InductionType.SEQUENTIAL_TURBO:
            case InductionType.QUAD_TURBO:
                this.createTurbocharger();
                break;
            case InductionType.ROOTS_SUPERCHARGER:
            case InductionType.TWIN_SCREW_SUPERCHARGER:
            case InductionType.CENTRIFUGAL_SUPERCHARGER:
            case InductionType.ELECTRIC_SUPERCHARGER:
                this.createSupercharger();
                break;
            case InductionType.TWINCHARGER:
            case InductionType.COMPOUND_CHARGING:
                this.createTurbocharger();
                this.createSupercharger();
                break;
        }
    }
    
    private createTurbocharger(): void {
        // Create compressor housing
        const compressorGeometry = new THREE.SphereGeometry(0.25, 32, 32);
        const compressorMaterial = new THREE.MeshPhongMaterial({
            color: 0xAAAAAA,
            specular: 0xCCCCCC,
            shininess: 90
        });
        
        const compressor = new THREE.Mesh(compressorGeometry, compressorMaterial);
        compressor.position.set(0.8, 0, 0.5);
        this.engineGroup.add(compressor);
        
        // Create turbine housing
        const turbineGeometry = new THREE.SphereGeometry(0.25, 32, 32);
        const turbineMaterial = new THREE.MeshPhongMaterial({
            color: 0x555555,
            specular: 0x888888,
            shininess: 70
        });
        
        const turbine = new THREE.Mesh(turbineGeometry, turbineMaterial);
        turbine.position.set(0.8, 0, -0.5);
        this.engineGroup.add(turbine);
        
        // Create connecting shaft
        const shaftGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1, 32);
        const shaftMaterial = new THREE.MeshPhongMaterial({
            color: 0x888888,
            specular: 0xAAAAAA,
            shininess: 80
        });
        
        const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
        shaft.position.set(0.8, 0, 0);
        shaft.rotation.x = Math.PI / 2;
        this.engineGroup.add(shaft);
    }
    
    private createSupercharger(): void {
        const superchargerGeometry = new THREE.BoxGeometry(0.4, 0.3, 0.5);
        const superchargerMaterial = new THREE.MeshPhongMaterial({
            color: 0x777777,
            specular: 0xAAAAAA,
            shininess: 80
        });
        
        const supercharger = new THREE.Mesh(superchargerGeometry, superchargerMaterial);
        supercharger.position.set(0, 0.7, 0);
        this.engineGroup.add(supercharger);
        
        // Create pulley
        const pulleyGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 32);
        const pulleyMaterial = new THREE.MeshPhongMaterial({
            color: 0x555555,
            specular: 0x888888,
            shininess: 70
        });
        
        const pulley = new THREE.Mesh(pulleyGeometry, pulleyMaterial);
        pulley.position.set(0.3, 0.7, 0);
        pulley.rotation.z = Math.PI / 2;
        this.engineGroup.add(pulley);
    }
    
    private onWindowResize(): void {
        const container = this.renderer.domElement.parentElement;
        if (!container) return;
        
        const width = container.clientWidth;
        const height = container.clientHeight || window.innerHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }
    
    private animate(): void {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // Update controls
        this.controls.update();
        
        // If engine is running, animate components
        if (this.running) {
            this.animateEngine();
        }
        
        // Render scene
        this.renderer.render(this.scene, this.camera);
    }
    
    private animateEngine(): void {
        // Animate based on engine RPM
        // For demonstration, rotate the engine group slightly
        this.engineGroup.rotation.y += 0.001 * (this.rpm / 1000);
    }
    
    // Public methods
    
    public updateEngineConfig(config: EngineConfig): void {
        this.engineConfig = config;
        this.buildEngine();
    }
    
    public startEngine(rpm: number = 1000): void {
        this.running = true;
        this.rpm = rpm;
    }
    
    public stopEngine(): void {
        this.running = false;
        this.rpm = 0;
    }
    
    public setRPM(rpm: number): void {
        this.rpm = rpm;
    }
    
    public dispose(): void {
        if (this.animationId !== null) {
            cancelAnimationFrame(this.animationId);
        }
        
        // Remove event listeners
        window.removeEventListener('resize', this.onWindowResize.bind(this));
        
        // Dispose of Three.js resources
        this.scene.traverse((object) => {
            if (object instanceof THREE.Mesh) {
                object.geometry.dispose();
                
                if (object.material instanceof THREE.Material) {
                    object.material.dispose();
                } else if (Array.isArray(object.material)) {
                    object.material.forEach(material => material.dispose());
                }
            }
        });
        
        // Remove renderer from DOM
        const container = this.renderer.domElement.parentElement;
        if (container) {
            container.removeChild(this.renderer.domElement);
        }
        
        // Dispose of renderer
        this.renderer.dispose();
    }
} 