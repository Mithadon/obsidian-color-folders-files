import { EventRef } from 'obsidian';

export type InheritanceMode = 'full' | 'accentText';

export interface StyleSettings {
    backgroundColor?: string;
    textColor?: string;
    isBold?: boolean;
    isItalic?: boolean;
    opacity?: number;
    applyToSubfolders?: boolean;
    applyToFiles?: boolean;
    joinChildBackgrounds?: boolean;
    indentNestedBackgrounds?: boolean;
    inheritanceMode?: InheritanceMode;
    /** @deprecated Legacy option from glebm814's fork; mapped to inheritanceMode. */
    useInversionScheme?: boolean;
}

export interface ColorFolderSettings {
    styles: Record<string, StyleSettings>;
    presets: Record<string, StyleSettings>;
    presetOrder: string[];
    recentColors: string[];
    autoAssignNewNotes: boolean;
    autoColorPalette: string[];
}

export interface ColorFolderPluginInterface {
    settings: ColorFolderSettings;
    manifest: {
        version: string;
    };
    saveSettings(): Promise<void>;
    confirmOverwritePreset(name: string): Promise<boolean>;
    assignColorsToUncoloredNotes(): Promise<number>;
    registerEvent(event: EventRef): void;
}
