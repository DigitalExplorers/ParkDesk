export enum LayoutType {
    GRID = "GRID",
    U_SHAPE = "U_SHAPE",
    CUSTOM = "CUSTOM",
}

export interface LayoutSection {
    name: string;
    label: string;
    spots: number;
    orientation: "horizontal" | "vertical";
    startNumber: number;
}

export interface LayoutFeatures {
    centerBuilding?: boolean;
    buildingType?: "hotel" | "mall" | "office";
    gates?: string[];
    compass?: boolean;
}

export interface LayoutConfig {
    sections: LayoutSection[];
    features: LayoutFeatures;
}

export interface ParkingLayout {
    id: string;
    name: string;
    layout_type: LayoutType;
    total_spots: number;
    config: LayoutConfig;
    is_active: boolean;
    tenant_id: string;
    created_at: Date;
    updated_at: Date;
}

export interface LayoutPreset {
    name: string;
    layout_type: LayoutType;
    config: LayoutConfig;
}
