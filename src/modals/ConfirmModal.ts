import { App, Modal } from 'obsidian';

export class ConfirmModal extends Modal {
    private resolved = false;

    constructor(
        app: App,
        private readonly title: string,
        private readonly message: string,
        private readonly confirmLabel: string,
        private readonly resolve: (value: boolean) => void
    ) {
        super(app);
    }

    onOpen(): void {
        this.titleEl.setText(this.title);
        this.contentEl.createEl('p', { text: this.message });

        this.contentEl.createDiv('modal-button-container', buttonContainer => {
            buttonContainer.createEl('button', { text: 'Cancel' })
                .addEventListener('click', () => this.finish(false));

            buttonContainer.createEl('button', {
                cls: 'mod-cta',
                text: this.confirmLabel
            }).addEventListener('click', () => this.finish(true));
        });
    }

    onClose(): void {
        this.contentEl.empty();
        if (!this.resolved) {
            this.resolve(false);
            this.resolved = true;
        }
    }

    private finish(value: boolean): void {
        if (this.resolved) return;
        this.resolved = true;
        this.resolve(value);
        this.close();
    }
}
