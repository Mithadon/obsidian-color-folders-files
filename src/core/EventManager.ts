import { App, Menu, Notice, TAbstractFile, TFolder } from 'obsidian';
import { ColorSettingsModal } from '../modals/ColorSettingsModal';
import { ColorFolderPluginInterface, StyleSettings } from '../types';

export class EventManager {
    private activeModal: ColorSettingsModal | null = null;

    constructor(
        private readonly app: App,
        private readonly plugin: ColorFolderPluginInterface
    ) {}

    registerEvents(): void {
        this.plugin.registerEvent(
            this.app.workspace.on('file-menu', (menu: Menu, file: TAbstractFile) => {
                this.addFileMenuItem(menu, file);
            })
        );

        this.plugin.registerEvent(
            this.app.vault.on('rename', (file: TAbstractFile, oldPath: string) => {
                this.migrateStylePaths(oldPath, file.path);
            })
        );
    }

    private migrateStylePaths(oldPath: string, newPath: string): void {
        const styles = this.plugin.settings.styles;
        const updatedStyles: Record<string, StyleSettings> = {};
        let changed = false;

        for (const [path, style] of Object.entries(styles)) {
            if (path === oldPath) {
                updatedStyles[newPath] = style;
                changed = true;
            } else if (path.startsWith(`${oldPath}/`)) {
                updatedStyles[`${newPath}${path.slice(oldPath.length)}`] = style;
                changed = true;
            } else {
                updatedStyles[path] = style;
            }
        }

        if (!changed) return;

        this.plugin.settings.styles = updatedStyles;
        void this.plugin.saveSettings();
    }

    private addFileMenuItem(menu: Menu, file: TAbstractFile): void {
        menu.addItem(item => {
            item
                .setTitle('Customize appearance')
                .setIcon('palette')
                .onClick(() => this.openStyleModal(file.path));
        });

        if (file instanceof TFolder && file.path && file.path !== '/') {
            menu.addItem(item => {
                item
                    .setTitle('Clear nested styles')
                    .setIcon('eraser')
                    .onClick(() => {
                        void this.clearNestedStyles(file.path);
                    });
            });
        }
    }

    private async clearNestedStyles(folderPath: string): Promise<void> {
        const prefix = `${folderPath}/`;
        let removed = 0;

        for (const path of Object.keys(this.plugin.settings.styles)) {
            if (path.startsWith(prefix)) {
                delete this.plugin.settings.styles[path];
                removed++;
            }
        }

        if (removed === 0) {
            new Notice('No nested styles found');
            return;
        }

        await this.plugin.saveSettings();
        new Notice(`Removed ${removed} nested style${removed === 1 ? '' : 's'}`);
    }

    private openStyleModal(filePath: string): void {
        this.activeModal?.close();

        const modal = new ColorSettingsModal(
            this.app,
            this.plugin,
            filePath,
            () => {
                if (this.activeModal === modal) {
                    this.activeModal = null;
                }
            }
        );

        this.activeModal = modal;
        modal.open();
    }

    cleanup(): void {
        this.activeModal?.close();
        this.activeModal = null;
    }
}
