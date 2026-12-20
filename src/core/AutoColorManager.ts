import { App, TAbstractFile, TFile } from 'obsidian';
import { ColorFolderPluginInterface, StyleSettings } from '../types';
import { DEFAULT_AUTO_COLORS } from '../constants';
import { getContrastTextColor, normalizePaletteColors } from '../utils/colors';

export class AutoColorManager {
    constructor(
        private readonly app: App,
        private readonly plugin: ColorFolderPluginInterface
    ) {}

    registerEvents(): void {
        this.plugin.registerEvent(
            this.app.vault.on('create', (file: TAbstractFile) => {
                this.handleCreate(file);
            })
        );
    }

    private getPalette(): string[] {
        return normalizePaletteColors(
            this.plugin.settings.autoColorPalette,
            DEFAULT_AUTO_COLORS
        );
    }

    private createStyle(backgroundColor: string): StyleSettings {
        return {
            backgroundColor,
            textColor: getContrastTextColor(backgroundColor)
        };
    }

    private handleCreate(file: TAbstractFile): void {
        if (!this.plugin.settings.autoAssignNewNotes) return;
        if (!(file instanceof TFile) || file.extension !== 'md') return;
        if (this.plugin.settings.styles[file.path]) return;

        const palette = this.getPalette();
        if (palette.length === 0) return;

        const color = palette[Math.floor(Math.random() * palette.length)];
        this.plugin.settings.styles[file.path] = this.createStyle(color);
        void this.plugin.saveSettings();
    }

    async assignColorsToUncoloredNotes(): Promise<number> {
        const palette = this.getPalette();
        if (palette.length === 0) return 0;

        const uncoloredNotes = this.app.vault
            .getMarkdownFiles()
            .filter(file => !this.plugin.settings.styles[file.path]);

        if (uncoloredNotes.length === 0) return 0;

        let paletteIndex = Math.floor(Math.random() * palette.length);
        let previousColor: string | undefined;

        for (const file of uncoloredNotes) {
            let color = palette[paletteIndex % palette.length];
            paletteIndex++;

            if (palette.length > 1 && color === previousColor) {
                color = palette[paletteIndex % palette.length];
                paletteIndex++;
            }

            previousColor = color;
            this.plugin.settings.styles[file.path] = this.createStyle(color);
        }

        await this.plugin.saveSettings();
        return uncoloredNotes.length;
    }
}
