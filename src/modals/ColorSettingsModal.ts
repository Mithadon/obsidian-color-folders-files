import { App, Modal, Notice, Setting, SliderComponent, TextComponent, ToggleComponent } from 'obsidian';
import { ColorFolderPluginInterface, StyleSettings } from '../types';
import { DEFAULT_BACKGROUND_COLOR, DEFAULT_STYLE, DEFAULT_TEXT_COLOR } from '../constants';
import { addColorSetting, ColorControl } from '../ui/colorSetting';
import { applyPreviewStyle } from '../ui/preview';

export class ColorSettingsModal extends Modal {
    private style: StyleSettings;
    private previewEl: HTMLElement;
    private bgColorControl: ColorControl;
    private textColorControl: ColorControl;
    private boldToggle: ToggleComponent;
    private italicToggle: ToggleComponent;
    private opacitySlider: SliderComponent;
    private subfolderToggle: ToggleComponent;
    private filesToggle: ToggleComponent;

    constructor(
        app: App,
        private readonly plugin: ColorFolderPluginInterface,
        private readonly filePath: string,
        private readonly onClosed?: () => void
    ) {
        super(app);
        this.style = { ...(plugin.settings.styles[filePath] || {}) };
    }

    onOpen(): void {
        this.modalEl.addClass('color-folders-files-modal');
        this.render();
    }

    private render(): void {
        const { contentEl } = this;
        contentEl.empty();

        const previewSection = contentEl.createDiv('preview-section');
        this.previewEl = previewSection.createDiv('preview-item');
        this.previewEl.setAttribute('data-path', this.filePath);
        const fileName = this.filePath.split('/').pop() || this.filePath;
        this.previewEl.createSpan().setText(fileName);
        this.updatePreview();

        this.bgColorControl = addColorSetting(
            contentEl,
            'Background color',
            this.style.backgroundColor,
            DEFAULT_BACKGROUND_COLOR,
            value => {
                this.style.backgroundColor = value;
                this.updatePreview();
            }
        );

        this.textColorControl = addColorSetting(
            contentEl,
            'Text color',
            this.style.textColor,
            DEFAULT_TEXT_COLOR,
            value => {
                this.style.textColor = value;
                this.updatePreview();
            }
        );

        new Setting(contentEl)
            .setName('Bold')
            .addToggle(toggle => {
                this.boldToggle = toggle;
                toggle.setValue(this.style.isBold ?? false)
                    .onChange(value => {
                        this.style.isBold = value;
                        this.updatePreview();
                    });
            });

        new Setting(contentEl)
            .setName('Italic')
            .addToggle(toggle => {
                this.italicToggle = toggle;
                toggle.setValue(this.style.isItalic ?? false)
                    .onChange(value => {
                        this.style.isItalic = value;
                        this.updatePreview();
                    });
            });

        new Setting(contentEl)
            .setName('Opacity')
            .addSlider(slider => {
                this.opacitySlider = slider;
                slider.setLimits(0, 1, 0.1)
                    .setValue(this.style.opacity ?? 1)
                    .onChange(value => {
                        this.style.opacity = value;
                        this.updatePreview();
                    });
            });

        new Setting(contentEl)
            .setName('Apply to subfolders')
            .addToggle(toggle => {
                this.subfolderToggle = toggle;
                toggle.setValue(this.style.applyToSubfolders ?? false)
                    .onChange(value => {
                        this.style.applyToSubfolders = value;
                    });
            });

        new Setting(contentEl)
            .setName('Apply to files')
            .addToggle(toggle => {
                this.filesToggle = toggle;
                toggle.setValue(this.style.applyToFiles ?? false)
                    .onChange(value => {
                        this.style.applyToFiles = value;
                    });
            });

        if (Object.keys(this.plugin.settings.presets).length > 0) {
            new Setting(contentEl)
                .setName('Apply preset')
                .addDropdown(dropdown => {
                    dropdown.addOption('', 'Select a preset...');
                    Object.keys(this.plugin.settings.presets).forEach(preset => {
                        dropdown.addOption(preset, preset);
                    });
                    return dropdown.onChange(value => {
                        if (!value) return;
                        this.style = { ...this.plugin.settings.presets[value] };
                        this.updateControls();
                        this.updatePreview();
                    });
                });
        }

        let presetNameInput: TextComponent;
        new Setting(contentEl)
            .setClass('preset-save')
            .setName('Save as preset')
            .addText(text => {
                presetNameInput = text;
                text.setPlaceholder('Preset name');
            })
            .addButton(button => button
                .setButtonText('Save')
                .setCta()
                .onClick(async () => {
                    const presetName = presetNameInput.getValue().trim();
                    if (!presetName) return;

                    if (this.plugin.settings.presets[presetName]) {
                        const shouldOverwrite = await this.plugin.confirmOverwritePreset(presetName);
                        if (!shouldOverwrite) return;
                    }

                    this.plugin.settings.presets[presetName] = { ...this.style };
                    if (!this.plugin.settings.presetOrder.includes(presetName)) {
                        this.plugin.settings.presetOrder.push(presetName);
                    }
                    await this.plugin.saveSettings();
                    new Notice(`Preset "${presetName}" saved`);
                    this.render();
                }));

        const buttonSection = contentEl.createDiv('button-section');

        buttonSection.createEl('button', { text: 'Remove styling' })
            .addEventListener('click', async () => {
                delete this.plugin.settings.styles[this.filePath];
                await this.plugin.saveSettings();
                new Notice('Styling removed');
                this.close();
            });

        buttonSection.createEl('button', { text: 'Reset' })
            .addEventListener('click', () => {
                this.style = { ...DEFAULT_STYLE };
                this.updateControls();
                this.updatePreview();
            });

        buttonSection.createEl('button', {
            text: 'Apply',
            cls: 'mod-cta'
        }).addEventListener('click', async () => {
            await this.saveChanges();
            new Notice('Changes applied');
            this.close();
        });

        buttonSection.createEl('button', { text: 'Close' })
            .addEventListener('click', () => this.close());
    }

    private updateControls(): void {
        this.bgColorControl?.setValue(this.style.backgroundColor);
        this.textColorControl?.setValue(this.style.textColor);
        this.boldToggle?.setValue(this.style.isBold ?? false);
        this.italicToggle?.setValue(this.style.isItalic ?? false);
        this.opacitySlider?.setValue(this.style.opacity ?? 1);
        this.subfolderToggle?.setValue(this.style.applyToSubfolders ?? false);
        this.filesToggle?.setValue(this.style.applyToFiles ?? false);
    }

    private updatePreview(): void {
        applyPreviewStyle(this.previewEl, this.style);
    }

    private async saveChanges(): Promise<void> {
        this.plugin.settings.styles[this.filePath] = { ...this.style };
        await this.plugin.saveSettings();
    }

    onClose(): void {
        this.modalEl.removeClass('color-folders-files-modal');
        this.contentEl.empty();
        this.onClosed?.();
    }
}
