import { 
    Material, 
    BlockMaterial, 
    HeadMaterial, 
    CrankshaftMaterial, 
    ConnectingRodMaterial, 
    PistonMaterial 
} from './types';

/**
 * Repository of material properties and data for engine components
 */
export class MaterialsRepository {
    private materials: Map<string, Material> = new Map();

    constructor() {
        this.initializeMaterials();
    }

    /**
     * Initialize the repository with default materials
     */
    private initializeMaterials(): void {
        // Add cast iron
        this.materials.set('cast_iron', {
            id: 'cast_iron',
            name: 'Cast Iron',
            density: 7200,                 // kg/m³
            thermalConductivity: 50,       // W/(m·K)
            thermalExpansion: 10.5,        // μm/(m·K)
            tensileStrength: 250,          // MPa
            yieldStrength: 170,            // MPa
            fatigueStrength: 120,          // MPa
            elasticModulus: 120,           // GPa
            poissonsRatio: 0.28,           // Dimensionless
            hardness: 180,                 // Brinell hardness
            castability: 95,               // 0-100 scale
            machinability: 65,             // 0-100 scale
            costPerKg: 1.2,                // Cost per kilogram
            maxTemperature: 450,           // Maximum operating temperature in °C
            corrosionResistance: 60,       // 0-100 scale
            thermalCapacity: 460,          // J/(kg·K)
            surfaceFinish: 5.5,            // μm Ra (roughness)
            recyclability: 90              // 0-100 scale
        });

        // Add aluminum alloy
        this.materials.set('aluminum', {
            id: 'aluminum',
            name: 'Aluminum Alloy',
            density: 2700,                 // kg/m³
            thermalConductivity: 180,      // W/(m·K)
            thermalExpansion: 23,          // μm/(m·K)
            tensileStrength: 310,          // MPa
            yieldStrength: 270,            // MPa
            fatigueStrength: 140,          // MPa
            elasticModulus: 70,            // GPa
            poissonsRatio: 0.33,           // Dimensionless
            hardness: 95,                  // Brinell hardness
            castability: 80,               // 0-100 scale
            machinability: 85,             // 0-100 scale
            costPerKg: 3.5,                // Cost per kilogram
            maxTemperature: 350,           // Maximum operating temperature in °C
            corrosionResistance: 75,       // 0-100 scale
            thermalCapacity: 900,          // J/(kg·K)
            surfaceFinish: 3.5,            // μm Ra (roughness)
            recyclability: 95              // 0-100 scale
        });

        // Add compacted graphite iron
        this.materials.set('compacted_graphite_iron', {
            id: 'compacted_graphite_iron',
            name: 'Compacted Graphite Iron',
            density: 7100,                 // kg/m³
            thermalConductivity: 35,       // W/(m·K)
            thermalExpansion: 12,          // μm/(m·K)
            tensileStrength: 450,          // MPa
            yieldStrength: 315,            // MPa
            fatigueStrength: 200,          // MPa
            elasticModulus: 145,           // GPa
            poissonsRatio: 0.26,           // Dimensionless
            hardness: 210,                 // Brinell hardness
            castability: 75,               // 0-100 scale
            machinability: 55,             // 0-100 scale
            costPerKg: 2.2,                // Cost per kilogram
            maxTemperature: 500,           // Maximum operating temperature in °C
            corrosionResistance: 65,       // 0-100 scale
            thermalCapacity: 470,          // J/(kg·K)
            surfaceFinish: 5.0,            // μm Ra (roughness)
            recyclability: 85              // 0-100 scale
        });

        // Add forged steel
        this.materials.set('forged_steel', {
            id: 'forged_steel',
            name: 'Forged Steel',
            density: 7850,                 // kg/m³
            thermalConductivity: 45,       // W/(m·K)
            thermalExpansion: 12,          // μm/(m·K)
            tensileStrength: 800,          // MPa
            yieldStrength: 600,            // MPa
            fatigueStrength: 380,          // MPa
            elasticModulus: 200,           // GPa
            poissonsRatio: 0.29,           // Dimensionless
            hardness: 250,                 // Brinell hardness
            castability: 20,               // 0-100 scale
            machinability: 60,             // 0-100 scale
            costPerKg: 4.5,                // Cost per kilogram
            maxTemperature: 600,           // Maximum operating temperature in °C
            corrosionResistance: 55,       // 0-100 scale
            thermalCapacity: 490,          // J/(kg·K)
            surfaceFinish: 2.5,            // μm Ra (roughness)
            recyclability: 90              // 0-100 scale
        });

        // Add more materials as needed...
    }

    /**
     * Gets material by ID
     */
    public getMaterial(id: string): Material | undefined {
        return this.materials.get(id);
    }

    /**
     * Gets block material properties
     */
    public getBlockMaterial(material: BlockMaterial): Material {
        switch (material) {
            case BlockMaterial.CAST_IRON:
                return this.materials.get('cast_iron') as Material;
            case BlockMaterial.ALUMINUM:
                return this.materials.get('aluminum') as Material;
            case BlockMaterial.COMPACTED_GRAPHITE_IRON:
                return this.materials.get('compacted_graphite_iron') as Material;
            // Add more cases as needed
            default:
                return this.materials.get('cast_iron') as Material;
        }
    }

    /**
     * Gets head material properties
     */
    public getHeadMaterial(material: HeadMaterial): Material {
        switch (material) {
            case HeadMaterial.CAST_IRON:
                return this.materials.get('cast_iron') as Material;
            case HeadMaterial.ALUMINUM:
                return this.materials.get('aluminum') as Material;
            // Add more cases as needed
            default:
                return this.materials.get('aluminum') as Material;
        }
    }

    /**
     * Gets crankshaft material properties
     */
    public getCrankshaftMaterial(material: CrankshaftMaterial): Material {
        switch (material) {
            case CrankshaftMaterial.CAST_IRON:
                return this.materials.get('cast_iron') as Material;
            case CrankshaftMaterial.FORGED_STEEL:
                return this.materials.get('forged_steel') as Material;
            // Add more cases as needed
            default:
                return this.materials.get('forged_steel') as Material;
        }
    }

    /**
     * Gets all materials
     */
    public getAllMaterials(): Material[] {
        return Array.from(this.materials.values());
    }
} 