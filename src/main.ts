import { Plugin } from 'obsidian';
import { ColorFolderSettings, ColorFolderPluginInterface } from './types';
import { ColorSettingsTab } from './settings/ColorSettingsTab';
import { StyleManager } from './core/StyleManager';
import { EventManager } from './core/EventManager';
import { ConfirmModal } from './modals/ConfirmModal';

export default class ColorFolderPlugin extends Plugin implements ColorFolderPluginInterface {
    settings: ColorFolderSettings;
    private styleManager: StyleManager;
    private eventManager: EventManager;

    async onload(): Promise<void> {
        await this.loadSettings();

        this.styleManager = new StyleManager();
        this.eventManager = new EventManager(this.app, this);
        this.eventManager.registerEvents();

        this.addSettingTab(new ColorSettingsTab(this.app, this));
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
            recentColors: Array.isArray(data?.recentColors) ? [...data.recentColors] : []
        };
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
        this.updateStyles();
    }

    updateStyles(): void {
        this.styleManager.updateStyles(this.settings.styles);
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
