import * as THREE from 'three';
import { OrbitControls } from 'three-orbitcontrols-ts';
import { EngineConfig, EngineLayout } from '../core/types';

// Constants for scaling and dimensions (adjust as needed)
const RENDER_SCALE = 0.001; // Convert mm to scene units (e.g., 1mm = 0.001 scene units)

/**
 * Engine renderer focusing on component visualization
 */
export class EngineRenderer {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private controls: OrbitControls;
    private engineGroup: THREE.Group;
    private engineConfig: EngineConfig;
    private animationId: number | null = null;
    private textureLoader: THREE.TextureLoader;
    private defaultEngineRotation = { x: -Math.PI / 6, y: Math.PI / 4, z: 0 };

    constructor(containerId: string, config: EngineConfig) {
        this.engineConfig = config;
        this.textureLoader = new THREE.TextureLoader();
        
        const container = document.getElementById(containerId);
        if (!container) {
            throw new Error(`Container with id ${containerId} not found`);
        }
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight || 500;
        // --- Log container dimensions ---
        console.log(`Renderer Init: Container dimensions - Width: ${containerWidth}, Height: ${containerHeight}`);

        // --- Basic Scene Setup --- 
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a1a);
        
        this.camera = new THREE.PerspectiveCamera(
            50, containerWidth / containerHeight, 0.1, 1000
        );
        // --- Adjust camera position and target ---
        this.camera.position.set(0, 0.3, 0.8); // Move significantly closer on Z axis, slightly lower Y
        this.camera.lookAt(0, 0.1, 0); // Look slightly lower
        this.camera.updateProjectionMatrix(); // Force update
        console.log(`Renderer Init: Camera position set to (0, 0.3, 0.8)`);
        
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(containerWidth, containerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // ---> Append the canvas to the container
        container.appendChild(this.renderer.domElement);
        // ---> Add log immediately after appendChild
        console.log("Renderer: Appended canvas to container.", this.renderer.domElement);

        // --- Controls --- 
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 0.05; // Allow even closer zoom
        this.controls.maxDistance = 5;   // Limit far zoom (keep reasonable)
        this.controls.target.set(0, 0.1, 0); // Match the lookAt target
        this.controls.update();

        // --- Lighting --- 
        this.setupLighting();
        
        // --- Engine Group --- 
        this.engineGroup = new THREE.Group(); 
        this.scene.add(this.engineGroup);

        // --- Build Engine --- 
        // Re-enable the engine build
        this.buildEngine(); 

        // --- REMOVE LARGE TEST SPHERE --- 
        // const testGeo = new THREE.SphereGeometry(1, 32, 16); 
        // const testMat = new THREE.MeshStandardMaterial({ color: 0x00ff00, wireframe: false });
        // const testSphere = new THREE.Mesh(testGeo, testMat);
        // testSphere.position.set(0, 0.5, 0); 
        // testSphere.castShadow = true;
        // this.scene.add(testSphere); 
        // console.log("Added LARGE TEST SPHERE at (0, 0.5, 0)");
        // --- END TEST SPHERE REMOVAL --- 

        // --- Ground Plane (Optional) --- 
        const groundGeometry = new THREE.PlaneGeometry(10, 10);
        const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.3 });
        const groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
        groundMesh.rotation.x = -Math.PI / 2;
        groundMesh.position.y = -0.5; // Position below the engine
        groundMesh.receiveShadow = true;
        this.scene.add(groundMesh);

        // Handle window resize
        window.addEventListener('resize', this.onWindowResize.bind(this), false);
        
        // Start animation loop
        this.animate();
    }
    
    /**
     * Sets up simple lighting
     */
    private setupLighting(): void {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6); 
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.9);
        directionalLight.position.set(5, 10, 7.5);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 1024;
        directionalLight.shadow.mapSize.height = 1024;
        directionalLight.shadow.camera.near = 0.1;
        directionalLight.shadow.camera.far = 20;
        this.scene.add(directionalLight);

        const keyLight = new THREE.DirectionalLight(0xffffff, 0.5);
        keyLight.position.set(-5, 5, -5);
        this.scene.add(keyLight); // Add another light source
    }
    
    /**
     * Builds the complete engine visualization based on configuration
     */
    private buildEngine(): void {
        console.log("Building engine 3D model...");
        // Clear previous engine group children
        while (this.engineGroup.children.length > 0) {
            const child = this.engineGroup.children[0];
            // Basic geometry/material disposal
            if (child instanceof THREE.Mesh) {
                child.geometry?.dispose();
                if (Array.isArray(child.material)) {
                     child.material.forEach(m => m?.dispose());
                } else {
                    child.material?.dispose();
                }
            }
            this.engineGroup.remove(child);
        }
        
        // Reset component arrays if they were used
        // this.pistons = [];
        // this.valves = [];
        // this.camshafts = [];
        
        // --- Create Components --- 
        // Use RENDER_SCALE to convert config dimensions (mm) to scene units
        this.createEngineBlock();
        this.createCylinderHead();
        this.createCylindersAndPistons(); // Combined for simplicity
        this.createCrankshaftAssembly();
        this.createValvetrain();
        this.createIntakeSystem();
        this.createExhaustSystem();
        // this.createAuxiliaries(); // Keep simple for now
        // if (this.engineConfig.induction !== 'naturally_aspirated') { 
        //     this.createForcedInduction(); // Keep simple for now
        // }
        
        // Position and rotate engine for best initial view
        this.engineGroup.rotation.set(
            this.defaultEngineRotation.x,
            this.defaultEngineRotation.y,
            this.defaultEngineRotation.z
        );
        
        // No global scaling needed if RENDER_SCALE is used consistently
        // const scaleFactor = 0.02;
        // this.engineGroup.scale.set(scaleFactor, scaleFactor, scaleFactor);
        
        // Center the engine (adjust y based on expected height)
        this.engineGroup.position.set(0, 0, 0); // Adjust as needed after parts are added
    }
    
    // --- Component Creation Methods (Basic Implementations) --- 

    private createEngineBlock(): void {
        const config = this.engineConfig;
        const boreSpacing = config.blockConfig?.cylinderBoreSpacing || (config.bore + 15);
        const numCylinders = config.cylinderCount;
        const stroke = config.stroke;
        const deckHeight = config.blockConfig?.deckHeight || (stroke * 1.2);
        const bore = config.bore;
        const isV15 = config.layout === EngineLayout.V15;
        const isV60 = config.layout === EngineLayout.V60;
        const isV90 = config.layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlat = config.layout === EngineLayout.BOXER || config.layout === EngineLayout.FLAT;
        const bankAngle = isV15 ? (15 * Math.PI / 180) : (isV60 ? (60 * Math.PI / 180) : (isV90 ? (90 * Math.PI / 180) : (isFlat ? Math.PI : 0)));

        // --- Dimensions --- 
        const cylindersPerRow = isSpecificV || isFlat ? numCylinders / 2 : numCylinders;
        const blockLength = (boreSpacing * cylindersPerRow + bore * 0.5) * RENDER_SCALE; // Slightly longer
        const blockHeight = deckHeight * RENDER_SCALE;
        const blockWidth = (isSpecificV ? (bore * 1.5 + Math.sin(bankAngle / 2) * deckHeight) : (isFlat ? (stroke * 1.5 + bore * 2) : (bore * 1.5))) * RENDER_SCALE;
        
        // --- Geometry (Slightly more detailed) --- 
        // Main block shape
        const blockShape = new THREE.BoxGeometry(blockWidth, blockHeight, blockLength);
        const blockMaterial = new THREE.MeshStandardMaterial({ color: 0x555e6a, roughness: 0.6, metalness: 0.4 });
        const blockMesh = new THREE.Mesh(blockShape, blockMaterial);
        blockMesh.castShadow = true;
        blockMesh.receiveShadow = true;
        blockMesh.position.y = blockHeight / 2; 
        this.engineGroup.add(blockMesh);

        // Add simple representation for oil pan/sump below
        const sumpHeight = blockHeight * 0.3;
        const sumpWidth = blockWidth * 0.8;
        const sumpLength = blockLength * 0.9;
        const sumpGeometry = new THREE.BoxGeometry(sumpWidth, sumpHeight, sumpLength);
        const sumpMaterial = new THREE.MeshStandardMaterial({ color: 0x404040, roughness: 0.7, metalness: 0.2 });
        const sumpMesh = new THREE.Mesh(sumpGeometry, sumpMaterial);
        sumpMesh.castShadow = true;
        sumpMesh.receiveShadow = true;
        sumpMesh.position.y = -sumpHeight / 2; // Position below block base
        this.engineGroup.add(sumpMesh);

        console.log(`Created Block (Refined): ${blockWidth.toFixed(3)}x${blockHeight.toFixed(3)}x${blockLength.toFixed(3)}`);
    }
    
    private createCylinderHead(): void {
        const config = this.engineConfig;
        const blockHeight = (config.blockConfig?.deckHeight || (config.stroke * 1.2)) * RENDER_SCALE;
        const boreSpacing = config.blockConfig?.cylinderBoreSpacing || (config.bore + 15);
        const numCylinders = config.cylinderCount;
        const bore = config.bore;
        const isV15 = config.layout === EngineLayout.V15;
        const isV60 = config.layout === EngineLayout.V60;
        const isV90 = config.layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlat = config.layout === EngineLayout.BOXER || config.layout === EngineLayout.FLAT;
        const bankAngle = isV15 ? (15 * Math.PI / 180) : (isV60 ? (60 * Math.PI / 180) : (isV90 ? (90 * Math.PI / 180) : (isFlat ? Math.PI : 0)));
        const cylindersPerRow = isSpecificV || isFlat ? numCylinders / 2 : numCylinders;
        const numHeads = isSpecificV || isFlat ? 2 : 1;

        const headBaseHeight = (bore * 0.3) * RENDER_SCALE; // Thinner base
        const headLength = (boreSpacing * cylindersPerRow + bore * 0.5) * RENDER_SCALE;
        const headWidth = (bore * 1.2) * RENDER_SCALE; // Width per bank
        const headMaterial = new THREE.MeshStandardMaterial({ color: 0x7a828e, roughness: 0.5, metalness: 0.5 });

        for (let i = 0; i < numHeads; i++) {
            const headGeometry = new THREE.BoxGeometry(headWidth, headBaseHeight, headLength);
            const headMesh = new THREE.Mesh(headGeometry, headMaterial);
            headMesh.castShadow = true;
            headMesh.receiveShadow = true;

            let xOffset = 0;
            let yOffset = blockHeight + headBaseHeight / 2; // Position on top of block
            let rotationZ = 0;

            if (isSpecificV) {
                const bankOffset = headWidth * 0.5 * Math.sin(bankAngle / 2);
                xOffset = (i === 0) ? -bankOffset : bankOffset;
                rotationZ = (i === 0) ? bankAngle / 2 : -bankAngle / 2;
                yOffset += headWidth * 0.5 * (1 - Math.cos(bankAngle / 2));
            } else if (isFlat) {
                 xOffset = (i === 0) ? -headWidth * 0.5 : headWidth * 0.5;
                 rotationZ = (i===0) ? Math.PI/2 : -Math.PI/2;
                 yOffset = blockHeight * 0.8;
            }

            headMesh.position.set(xOffset, yOffset, 0);
            headMesh.rotation.z = rotationZ;
            this.engineGroup.add(headMesh);
        }

        console.log(`Created ${numHeads} Head(s) (Refined)`);
    }
    
    private createCylindersAndPistons(): void {
        const config = this.engineConfig;
        const numCylinders = config.cylinderCount;
        const bore = config.bore * RENDER_SCALE;
        const stroke = config.stroke * RENDER_SCALE;
        const boreSpacing = (config.blockConfig?.cylinderBoreSpacing || (config.bore + 15)) * RENDER_SCALE;
        const blockHeight = (config.blockConfig?.deckHeight || (config.stroke * 1.2)) * RENDER_SCALE;
        const isV15 = config.layout === EngineLayout.V15;
        const isV60 = config.layout === EngineLayout.V60;
        const isV90 = config.layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlat = config.layout === EngineLayout.BOXER || config.layout === EngineLayout.FLAT;
        const bankAngle = isV15 ? (15 * Math.PI / 180) : (isV60 ? (60 * Math.PI / 180) : (isV90 ? (90 * Math.PI / 180) : (isFlat ? Math.PI : 0)));
        const cylindersPerRow = isSpecificV || isFlat ? numCylinders / 2 : numCylinders;
        
        const pistonHeight = stroke * 0.4;
        const cylinderMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x9fa8b7, 
            roughness: 0.3, 
            metalness: 0.7, 
            side: THREE.DoubleSide, 
            transparent: true, 
            opacity: 0.5 // Make cylinders slightly transparent
        });
        const pistonMaterial = new THREE.MeshStandardMaterial({ color: 0xc0c5ce, roughness: 0.4, metalness: 0.8 });

        for (let i = 0; i < numCylinders; i++) {
            const isRightBank = (isSpecificV || isFlat) && (i % 2 !== 0);
            const cylinderIndexInBank = isSpecificV || isFlat ? Math.floor(i / 2) : i;
            
            const cylinderLength = blockHeight; // Extend cylinder through block height
            const cylinderGeometry = new THREE.CylinderGeometry(bore / 2, bore / 2, cylinderLength, 16, 1, true); // Open ended
            const cylinderMesh = new THREE.Mesh(cylinderGeometry, cylinderMaterial);
            cylinderMesh.castShadow = false; // Don't cast shadows for transparent object
            cylinderMesh.receiveShadow = false;

            const pistonGeometry = new THREE.CylinderGeometry(bore / 2 * 0.98, bore / 2 * 0.98, pistonHeight, 16);
            const pistonMesh = new THREE.Mesh(pistonGeometry, pistonMaterial);
            pistonMesh.castShadow = true;
            pistonMesh.receiveShadow = true;
            
            // Positioning Logic
            let xPos = 0;
            let yPosCylinder = blockHeight / 2; // Center cylinder vertically in block
            let zPos = (cylinderIndexInBank - (cylindersPerRow / 2 - 0.5)) * boreSpacing;
            let rotationZ = 0;

            if (isSpecificV) {
                const bankOffset = bore * 0.5 * Math.sin(bankAngle / 2);
                xPos = isRightBank ? bankOffset : -bankOffset;
                rotationZ = isRightBank ? -bankAngle / 2 : bankAngle / 2;
                yPosCylinder = blockHeight / 2 + (isRightBank ? -1 : 1) * bore*0.1 * Math.cos(bankAngle/2);
            } else if (isFlat) {
                 xPos = isRightBank ? bore * 0.7 : -bore * 0.7;
                 yPosCylinder = blockHeight * 0.4;
                 rotationZ = isRightBank ? -Math.PI / 2 : Math.PI / 2;
            } // Inline has xPos=0, rotationZ=0
            
            cylinderMesh.position.set(xPos, yPosCylinder, zPos);
            cylinderMesh.rotation.z = rotationZ;

            // Position piston at BDC initially inside the cylinder
            const pistonYOffset = yPosCylinder - (cylinderLength/2) + pistonHeight/2 + stroke*0.1; // Lower starting point
            pistonMesh.position.copy(cylinderMesh.position);
            pistonMesh.position.y = pistonYOffset; // Adjust Y pos
            pistonMesh.rotation.z = rotationZ;
            
            this.engineGroup.add(cylinderMesh);
            this.engineGroup.add(pistonMesh);
        }
        console.log(`Created ${numCylinders} Cylinders/Pistons (Refined)`);
    }
    
    private createCrankshaftAssembly(): void {
        const config = this.engineConfig;
        const stroke = config.stroke * RENDER_SCALE;
        const bore = config.bore * RENDER_SCALE;
        const numCylinders = config.cylinderCount;
        const boreSpacing = (config.blockConfig?.cylinderBoreSpacing || (config.bore + 15)) * RENDER_SCALE;
        const isV15 = config.layout === EngineLayout.V15;
        const isV60 = config.layout === EngineLayout.V60;
        const isV90 = config.layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlat = config.layout === EngineLayout.BOXER || config.layout === EngineLayout.FLAT;
        const cylindersPerRow = isSpecificV || isFlat ? numCylinders / 2 : numCylinders;
        const crankLength = (boreSpacing * cylindersPerRow + bore * 0.5) * RENDER_SCALE;
        const journalRadius = stroke * 0.2;
        const crankPinRadius = journalRadius * 0.8;
        const counterWeightThickness = journalRadius * 1.5;

        const crankMaterial = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.3, metalness: 0.9 });
        const counterWeightMaterial = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: 0.4, metalness: 0.8 });
        const conrodMaterial = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.5, metalness: 0.7 });

        const crankshaftGroup = new THREE.Group(); // Group for all crank parts

        // Main journal
        const mainJournalGeo = new THREE.CylinderGeometry(journalRadius, journalRadius, crankLength, 16);
        const mainJournalMesh = new THREE.Mesh(mainJournalGeo, crankMaterial);
        mainJournalMesh.rotation.x = Math.PI / 2; // Align along Z
        crankshaftGroup.add(mainJournalMesh);

        // Add throws (crank pins + counterweights)
        for (let i = 0; i < cylindersPerRow; i++) {
            const zPos = (i - (cylindersPerRow / 2 - 0.5)) * boreSpacing;
            const angle = (i / cylindersPerRow) * Math.PI * 2; // Distribute angles (simplified)

            // Crank pin (offset by half stroke)
            const pinGeo = new THREE.CylinderGeometry(crankPinRadius, crankPinRadius, journalRadius * 1.5, 12);
            const pinMesh = new THREE.Mesh(pinGeo, crankMaterial);
            pinMesh.rotation.x = Math.PI / 2;
            pinMesh.position.x = Math.cos(angle) * stroke / 2;
            pinMesh.position.y = Math.sin(angle) * stroke / 2;
            pinMesh.position.z = zPos;
            crankshaftGroup.add(pinMesh);

            // Counterweights (simple boxes opposite pin)
            const cwGeo = new THREE.BoxGeometry(counterWeightThickness, stroke * 0.6, counterWeightThickness * 1.2);
            const cwMesh = new THREE.Mesh(cwGeo, counterWeightMaterial);
            cwMesh.position.x = -Math.cos(angle) * stroke * 0.4;
            cwMesh.position.y = -Math.sin(angle) * stroke * 0.4;
            cwMesh.position.z = zPos;
             // Rotate counterweight to roughly align opposite the throw
             cwMesh.lookAt(new THREE.Vector3(-Math.cos(angle), -Math.sin(angle), 0).add(cwMesh.position)); 
            crankshaftGroup.add(cwMesh);
            
             // Basic Connecting Rods (linking pin to approx piston TDC)
             if(true) { // Optionally disable conrods if too cluttered
                 for(let bank = 0; bank < (isSpecificV || isFlat ? 2 : 1); bank++) {
                     const isRightBank = bank === 1;
                     const pistonX = isSpecificV ? (isRightBank ? 1 : -1) * bore * 0.5 * Math.sin( (config.cylinderBankAngle || 60) * Math.PI / 360 ) : (isFlat ? (isRightBank ? 1 : -1) * bore * 0.7 : 0);
                     const pistonY = this.engineGroup.children.find(c => c instanceof THREE.Mesh && c.geometry instanceof THREE.CylinderGeometry && Math.abs(c.position.z - zPos) < 0.01 && ( (isSpecificV || isFlat) ? (isRightBank === (c.position.x > 0)) : true ) )?.position.y || 0.3;
                     
                     const conrodLength = Math.sqrt(Math.pow(pinMesh.position.x - pistonX, 2) + Math.pow(pinMesh.position.y - pistonY, 2)); // Approximate length
                     const conrodGeo = new THREE.BoxGeometry(journalRadius * 0.3, conrodLength, journalRadius * 0.3);
                     const conrodMesh = new THREE.Mesh(conrodGeo, conrodMaterial);
                     conrodMesh.position.copy(pinMesh.position).add(new THREE.Vector3(pistonX, pistonY, 0)).multiplyScalar(0.5); // Midpoint
                     conrodMesh.lookAt(pistonX, pistonY, zPos);
                     conrodMesh.position.z = zPos; // Ensure Z matches pin
                     crankshaftGroup.add(conrodMesh);
                 }
             }
        }

        crankshaftGroup.position.y = - (stroke * 0.1); // Position below block base 
        this.engineGroup.add(crankshaftGroup);
        console.log(`Created Crankshaft Assembly (Refined)`);
    }
    
    private createValvetrain(): void {
        const config = this.engineConfig;
        const bore = config.bore * RENDER_SCALE;
        const headHeight = (bore * 0.3) * RENDER_SCALE;
        const blockHeight = (config.blockConfig?.deckHeight || (config.stroke * 1.2)) * RENDER_SCALE;
        const isV15 = config.layout === EngineLayout.V15;
        const isV60 = config.layout === EngineLayout.V60;
        const isV90 = config.layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlat = config.layout === EngineLayout.BOXER || config.layout === EngineLayout.FLAT;
        const bankAngle = isV15 ? (15 * Math.PI / 180) : (isV60 ? (60 * Math.PI / 180) : (isV90 ? (90 * Math.PI / 180) : (isFlat ? Math.PI : 0)));
        const numHeads = isSpecificV || isFlat ? 2 : 1;
        const isDOHC = config.valveTrain === 'dohc';
        const camsPerHead = config.valveTrain === 'sohc' || isDOHC ? (isDOHC ? 2 : 1) : 0;
        
        // Find head dimensions (more robustly)
        const heads = this.engineGroup.children.filter(c => c instanceof THREE.Mesh && c.geometry instanceof THREE.BoxGeometry && c.position.y > blockHeight);
        if (heads.length === 0) return; // No heads found
        const headExample = heads[0] as THREE.Mesh<THREE.BoxGeometry>; // Assume all heads are similar
        const headLength = headExample.geometry.parameters.depth;
        const headWidth = headExample.geometry.parameters.width;

        const camRadius = bore * 0.08;
        const camLength = headLength * 0.98;
        const camMaterial = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.4, metalness: 0.8 });
        const coverMaterial = new THREE.MeshStandardMaterial({ color: 0x707070, roughness: 0.7, metalness: 0.2 });

        for (let h = 0; h < numHeads; h++) {
            const headMesh = heads[h] as THREE.Mesh;
            const coverHeight = headHeight * 1.5; // Taller covers
            const coverWidth = headWidth * (isDOHC ? 0.9 : 0.5); // Wider for DOHC
            const coverLength = headLength * 0.98;

            // Cam Cover
            const coverGeo = new THREE.BoxGeometry(coverWidth, coverHeight, coverLength);
            const coverMesh = new THREE.Mesh(coverGeo, coverMaterial);
            coverMesh.castShadow = true;
            coverMesh.receiveShadow = true;
            // Position cover relative to head
            const coverOffset = new THREE.Vector3(0, headHeight * 0.5 + coverHeight / 2, 0); // Offset upwards from head center
            coverOffset.applyQuaternion(headMesh.quaternion); // Rotate offset by head rotation
            coverMesh.position.copy(headMesh.position).add(coverOffset);
            coverMesh.quaternion.copy(headMesh.quaternion);
            this.engineGroup.add(coverMesh);

            // Camshaft(s)
            for (let c = 0; c < camsPerHead; c++) {
                const camGeo = new THREE.CylinderGeometry(camRadius, camRadius, camLength, 12);
                const camMesh = new THREE.Mesh(camGeo, camMaterial);
                camMesh.castShadow = true;
                
                // Position cams inside cover
                let camX = 0;
                if (isDOHC) {
                     camX = (c === 0) ? -coverWidth * 0.25 : coverWidth * 0.25; // Side by side for DOHC
                }
                const camOffset = new THREE.Vector3(camX, headHeight * 0.5 + camRadius, 0); // Inside cover, slightly above head center
                camOffset.applyQuaternion(headMesh.quaternion);
                
                camMesh.position.copy(headMesh.position).add(camOffset);
                camMesh.quaternion.copy(headMesh.quaternion);
                camMesh.rotateX(Math.PI / 2); // Align cam along Z axis relative to head

                this.engineGroup.add(camMesh);
            }
        }
        console.log(`Created ${numHeads} Head(s) with ${camsPerHead} Cam(s) each`);
    }
    
    private createIntakeSystem(): void {
        const config = this.engineConfig;
        const blockHeight = (config.blockConfig?.deckHeight || (config.stroke * 1.2)) * RENDER_SCALE;
        const bore = config.bore * RENDER_SCALE;
        const headHeight = (bore * 0.3) * RENDER_SCALE; 
        const isV15 = config.layout === EngineLayout.V15;
        const isV60 = config.layout === EngineLayout.V60;
        const isV90 = config.layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlat = config.layout === EngineLayout.BOXER || config.layout === EngineLayout.FLAT;
        const numCylinders = config.cylinderCount;
        const cylindersPerRow = isSpecificV || isFlat ? numCylinders / 2 : numCylinders;
        const boreSpacing = (config.blockConfig?.cylinderBoreSpacing || (config.bore + 15)) * RENDER_SCALE;

        // Find head dimensions (more robustly)
        const heads = this.engineGroup.children.filter(c => c instanceof THREE.Mesh && c.geometry instanceof THREE.BoxGeometry && c.position.y > blockHeight);
        if (heads.length === 0) return; 
        const headExample = heads[0] as THREE.Mesh<THREE.BoxGeometry>; 
        const headLength = headExample.geometry.parameters.depth;
        const headWidth = headExample.geometry.parameters.width;
        const headYPos = headExample.position.y;

        const intakeMaterial = new THREE.MeshStandardMaterial({ color: 0xababab, roughness: 0.6, metalness: 0.1 });
        const runnerRadius = bore * 0.15;

        // Central Plenum
        const plenumHeight = headHeight * 1.2;
        const plenumWidth = headWidth * (isSpecificV ? 0.8 : 0.4); // Wider for V
        const plenumLength = headLength * 0.6;
        const plenumGeo = new THREE.BoxGeometry(plenumWidth, plenumHeight, plenumLength);
        const plenumMesh = new THREE.Mesh(plenumGeo, intakeMaterial);
        plenumMesh.castShadow = true;

        let plenumX = 0;
        let plenumY = headYPos + headHeight * 0.5 + plenumHeight / 2;
        if (!isSpecificV && !isFlat) { // Inline: position to one side (e.g., positive X)
            plenumX = headWidth * 0.6;
        } else if (isFlat){ // Flat: Position above center
             plenumY = headYPos + headHeight + plenumHeight * 0.5; // Position above head(s)
        }
        plenumMesh.position.set(plenumX, plenumY, 0);
        this.engineGroup.add(plenumMesh);

        // Intake Runners
        for (let i = 0; i < numCylinders; i++) {
             const isRightBank = (isSpecificV || isFlat) && (i % 2 !== 0);
             const cylinderIndexInBank = isSpecificV || isFlat ? Math.floor(i / 2) : i;
             const headMesh = heads[isSpecificV || isFlat ? (isRightBank ? 1 : 0) : 0] as THREE.Mesh;
             const zPos = (cylinderIndexInBank - (cylindersPerRow / 2 - 0.5)) * boreSpacing;

             const runnerGeo = new THREE.CylinderGeometry(runnerRadius, runnerRadius, headWidth * 0.6, 8); // Adjust length
             const runnerMesh = new THREE.Mesh(runnerGeo, intakeMaterial);
             runnerMesh.castShadow = true;

             // Target position on the head (approx intake port location)
             const targetPos = new THREE.Vector3(0, headHeight * 0.3, zPos);
             targetPos.applyQuaternion(headMesh.quaternion);
             targetPos.add(headMesh.position);

             // Position runner between plenum and target
             runnerMesh.position.copy(plenumMesh.position).add(targetPos).multiplyScalar(0.5);
             runnerMesh.lookAt(targetPos);
             runnerMesh.rotateX(Math.PI / 2); // Orient cylinder along the lookAt vector

             this.engineGroup.add(runnerMesh);
        }
        console.log(`Created Intake System (Plenum + Runners)`);
    }
    
    private createExhaustSystem(): void {
        const config = this.engineConfig;
        const blockHeight = (config.blockConfig?.deckHeight || (config.stroke * 1.2)) * RENDER_SCALE;
        const bore = config.bore * RENDER_SCALE;
        const isV15 = config.layout === EngineLayout.V15;
        const isV60 = config.layout === EngineLayout.V60;
        const isV90 = config.layout === EngineLayout.V90;
        const isSpecificV = isV15 || isV60 || isV90;
        const isFlat = config.layout === EngineLayout.BOXER || config.layout === EngineLayout.FLAT;
        const numCylinders = config.cylinderCount;
        const cylindersPerRow = isSpecificV || isFlat ? numCylinders / 2 : numCylinders;
        const boreSpacing = (config.blockConfig?.cylinderBoreSpacing || (config.bore + 15)) * RENDER_SCALE;
        const numManifolds = isSpecificV || isFlat ? 2 : 1;

        const heads = this.engineGroup.children.filter(c => c instanceof THREE.Mesh && c.geometry instanceof THREE.BoxGeometry && c.position.y > blockHeight);
        if (heads.length === 0) return;
        const headExample = heads[0] as THREE.Mesh<THREE.BoxGeometry>; 
        const headWidth = headExample.geometry.parameters.width;
        const headYPos = headExample.position.y;
        const headHeight = headExample.geometry.parameters.height;

        const manifoldMaterial = new THREE.MeshStandardMaterial({ color: 0x5a4444, roughness: 0.7, metalness: 0.3 }); // Rusty color
        const pipeRadius = bore * 0.14;
        
        for (let m = 0; m < numManifolds; m++) {
             const headMesh = heads[m] as THREE.Mesh; // Select correct head for V/Flat
             const manifoldGroup = new THREE.Group();

             // Simple Collector Box (per manifold)
             const collectorLength = boreSpacing * 0.5;
             const collectorHeight = pipeRadius * 3;
             const collectorGeo = new THREE.BoxGeometry(collectorHeight, collectorHeight, collectorLength);
             const collectorMesh = new THREE.Mesh(collectorGeo, manifoldMaterial);
             collectorMesh.castShadow = true;
             // Position collector below and slightly away from the head
             const collectorOffset = new THREE.Vector3((isSpecificV || isFlat ? 0 : -headWidth * 0.6) , -headHeight, -headExample.geometry.parameters.depth * 0.6); // Offset from head center
             collectorOffset.applyQuaternion(headMesh.quaternion);
             collectorMesh.position.copy(headMesh.position).add(collectorOffset);
             collectorMesh.quaternion.copy(headMesh.quaternion);
             manifoldGroup.add(collectorMesh);
             
             // Primary Tubes (from head to collector)
             for (let i = 0; i < cylindersPerRow; i++) {
                 const zPos = (i - (cylindersPerRow / 2 - 0.5)) * boreSpacing;
                 const tubeGeo = new THREE.CylinderGeometry(pipeRadius, pipeRadius, headWidth * 0.8, 8); // Approx length
                 const tubeMesh = new THREE.Mesh(tubeGeo, manifoldMaterial);
                 tubeMesh.castShadow = true;

                 // Source position near head exhaust ports
                 const sourcePos = new THREE.Vector3(0, -headHeight * 0.2, zPos); 
                 sourcePos.applyQuaternion(headMesh.quaternion);
                 sourcePos.add(headMesh.position);
                 
                 // Target position on the collector
                 const targetPos = new THREE.Vector3(0,0, (i - (cylindersPerRow/2 - 0.5)) * collectorLength / cylindersPerRow );
                 targetPos.applyQuaternion(collectorMesh.quaternion);
                 targetPos.add(collectorMesh.position);

                 // Position tube between source and target
                 tubeMesh.position.copy(sourcePos).add(targetPos).multiplyScalar(0.5);
                 tubeMesh.lookAt(targetPos);
                 tubeMesh.rotateX(Math.PI / 2); 

                 manifoldGroup.add(tubeMesh);
             }
             this.engineGroup.add(manifoldGroup);
        }
        console.log(`Created ${numManifolds} Exhaust System(s) (Collector + Pipes)`);
    }
    
    private animate(): void {
        this.animationId = requestAnimationFrame(this.animate.bind(this));
        
        // --- Comment out animation loop log --- 
        // console.log("Renderer: Animate loop running"); 

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }
    
    private onWindowResize(): void {
        const container = this.renderer.domElement.parentElement;
        if (!container) return;
        const width = container.clientWidth;
        const height = container.clientHeight || 500;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }
    
    // Public methods (Keep simple versions)
    public updateEngineConfig(config: EngineConfig): void {
        console.log("Renderer: updateEngineConfig called. Rebuilding model...");
        this.engineConfig = config;
        // Trigger full rebuild
        this.buildEngine(); 
    }
    
    // Keep stubs for controls, but no animation logic
    public startEngine(rpm: number = 1000): void { console.log("Renderer: startEngine called (animation disabled)"); }
    public stopEngine(): void { console.log("Renderer: stopEngine called (animation disabled)"); }
    public setRPM(rpm: number): void { console.log(`Renderer: setRPM called: ${rpm} (animation disabled)`); }
    public toggleCutaway(): void { console.log("Renderer: toggleCutaway called (not implemented)"); }
    public toggleExplodedView(): void { console.log("Renderer: toggleExplodedView called (not implemented)"); }
    public toggleXRayView(): void { console.log("Renderer: toggleXRayView called (not implemented)"); }
    public toggleHeatMap(): void { console.log("Renderer: toggleHeatMap called (not implemented)"); }
    public highlightComponents(componentNames: string[]): void { console.log("Renderer: highlightComponents called (not implemented)", componentNames); }
    
    public dispose(): void {
        if (this.animationId !== null) {
            cancelAnimationFrame(this.animationId);
        }
        window.removeEventListener('resize', this.onWindowResize.bind(this));
        this.controls?.dispose(); // Add null check
        this.scene?.traverse((object) => { // Add null check
            if (object instanceof THREE.Mesh) {
                object.geometry?.dispose();
                if (Array.isArray(object.material)) {
                    object.material.forEach(material => material?.dispose());
                } else {
                    object.material?.dispose();
                }
            }
        });
        this.renderer?.dispose(); // Add null check
        const container = this.renderer?.domElement.parentElement;
        if (container && this.renderer?.domElement && container.contains(this.renderer.domElement)) {
             container.removeChild(this.renderer.domElement);
        }
        console.log("Renderer disposed");
    }
} 