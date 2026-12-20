import { Notice, Plugin } from 'obsidian';
import { ColorFolderSettings, ColorFolderPluginInterface } from './types';
import { ColorSettingsTab } from './settings/ColorSettingsTab';
import { StyleManager } from './core/StyleManager';
import { EventManager } from './core/EventManager';
import { AutoColorManager } from './core/AutoColorManager';
import { ConfirmModal } from './modals/ConfirmModal';
import { DEFAULT_AUTO_COLORS } from './constants';
import { normalizePaletteColors } from './utils/colors';

export default class ColorFolderPlugin extends Plugin implements ColorFolderPluginInterface {
    settings: ColorFolderSettings;
    private styleManager: StyleManager;
    private eventManager: EventManager;
    private autoColorManager: AutoColorManager;

    async onload(): Promise<void> {
        await this.loadSettings();

        this.styleManager = new StyleManager();
        this.eventManager = new EventManager(this.app, this);
        this.eventManager.registerEvents();
        this.autoColorManager = new AutoColorManager(this.app, this);
        this.autoColorManager.registerEvents();

        this.addSettingTab(new ColorSettingsTab(this.app, this));
        this.addCommand({
            id: 'assign-colors-to-uncolored-notes',
            name: 'Assign palette colors to uncolored notes',
            callback: async () => {
                const count = await this.assignColorsToUncoloredNotes();
                new Notice(
                    count === 0
                        ? 'No uncolored notes found'
                        : `Colored ${count} note${count === 1 ? '' : 's'}`
                );
            }
        });
        this.updateStyles();
    }

    onunload(): void {
        this.styleManager.cleanup();
        this.eventManager.cleanup();
    }

    async loadSettings(): Promise<void> {
        const data = await this.loadData();
        this.settings = {
            styles: { ...(data?.styles ?? {}) },
            presets: { ...(data?.presets ?? {}) },
            presetOrder: Array.isArray(data?.presetOrder) ? [...data.presetOrder] : [],
            recentColors: Array.isArray(data?.recentColors) ? [...data.recentColors] : [],
            autoAssignNewNotes: Boolean(data?.autoAssignNewNotes),
            autoColorPalette: normalizePaletteColors(
                data?.autoColorPalette,
                DEFAULT_AUTO_COLORS
            )
        };
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
        this.updateStyles();
    }

    updateStyles(): void {
        this.styleManager.updateStyles(this.settings.styles);
    }

    assignColorsToUncoloredNotes(): Promise<number> {
        return this.autoColorManager.assignColorsToUncoloredNotes();
    }

    confirmOverwritePreset(name: string): Promise<boolean> {
        return new Promise(resolve => {
            new ConfirmModal(
                this.app,
                'Overwrite preset',
                `A preset named "${name}" already exists. Do you want to overwrite it?`,
                'Overwrite',
                resolve
            ).open();
        });
    }
}
