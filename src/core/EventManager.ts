import { App, Menu, TAbstractFile } from 'obsidian';
import { ColorSettingsModal } from '../modals/ColorSettingsModal';
import { ColorFolderPluginInterface } from '../types';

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
    }

    private addFileMenuItem(menu: Menu, file: TAbstractFile): void {
        menu.addItem(item => {
            item
                .setTitle('Customize appearance')
                .setIcon('palette')
                .onClick(() => this.openStyleModal(file.path));
        });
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
