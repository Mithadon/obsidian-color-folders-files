import { App, DropdownComponent, Modal, Notice, Setting, SliderComponent, TextComponent, ToggleComponent } from 'obsidian';
import { ColorFolderPluginInterface, InheritanceMode, StyleSettings } from '../types';
import { DEFAULT_BACKGROUND_COLOR, DEFAULT_TEXT_COLOR } from '../constants';
import { addColorSetting, ColorControl } from '../ui/colorSetting';
import { applyPreviewStyle } from '../ui/preview';
import { updateRecentColors } from '../ui/recentColors';
import { getInheritanceMode, getInheritedStyle, normalizeStyle } from '../core/inheritance';

export class ColorSettingsModal extends Modal {
    private style: StyleSettings;
    private previewEl: HTMLElement;
    private childPreviewEl: HTMLElement;
    private bgColorControl: ColorControl;
    private textColorControl: ColorControl;
    private boldToggle: ToggleComponent;
    private italicToggle: ToggleComponent;
    private opacitySlider: SliderComponent;
    private subfolderToggle: ToggleComponent;
    private filesToggle: ToggleComponent;
    private inheritanceSetting: Setting;
    private inheritanceDropdown: DropdownComponent;
    private joinBackgroundsSetting: Setting;
    private joinBackgroundsToggle: ToggleComponent;
    private indentBackgroundsSetting: Setting;
    private indentBackgroundsToggle: ToggleComponent;
    private updatingControls = false;

    constructor(
        app: App,
        private readonly plugin: ColorFolderPluginInterface,
        private readonly filePath: string,
        private readonly onClosed?: () => void
    ) {
        super(app);
        this.style = normalizeStyle(plugin.settings.styles[filePath] || {});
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
        const fileName = this.filePath.split('/').pop() || this.filePath;
        this.previewEl.createSpan().setText(fileName);

        this.childPreviewEl = previewSection.createDiv('preview-item preview-item--nested');
        this.childPreviewEl.createSpan().setText('Nested item');
        this.updatePreview();

        this.bgColorControl = addColorSetting(
            contentEl,
            'Background color',
            this.style.backgroundColor,
            DEFAULT_BACKGROUND_COLOR,
            value => {
                if (this.updatingControls) return;
                if (value === undefined) {
                    delete this.style.backgroundColor;
                } else {
                    this.style.backgroundColor = value;
                }
                this.updatePreview();
            },
            {
                clearable: true,
                recentColors: this.plugin.settings.recentColors ?? []
            }
        );

        this.textColorControl = addColorSetting(
            contentEl,
            'Text color',
            this.style.textColor,
            DEFAULT_TEXT_COLOR,
            value => {
                if (this.updatingControls) return;
                if (value === undefined) {
                    delete this.style.textColor;
                } else {
                    this.style.textColor = value;
                }
                this.updatePreview();
            },
            {
                clearable: true,
                recentColors: this.plugin.settings.recentColors ?? []
            }
        );

        new Setting(contentEl)
            .setName('Bold')
            .addToggle(toggle => {
                this.boldToggle = toggle;
                toggle.setValue(this.style.isBold ?? false)
                    .onChange(value => {
                        if (this.updatingControls) return;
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
                        if (this.updatingControls) return;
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
                        if (this.updatingControls) return;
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
                        if (this.updatingControls) return;
                        this.style.applyToSubfolders = value;
                        this.updateInheritanceVisibility();
                        this.updatePreview();
                    });
            });

        new Setting(contentEl)
            .setName('Apply to files')
            .addToggle(toggle => {
                this.filesToggle = toggle;
                toggle.setValue(this.style.applyToFiles ?? false)
                    .onChange(value => {
                        if (this.updatingControls) return;
                        this.style.applyToFiles = value;
                        this.updateInheritanceVisibility();
                        this.updatePreview();
                    });
            });

        this.inheritanceSetting = new Setting(contentEl)
            .setName('Inherited child style')
            .setDesc('How this style applies to nested folders and files.')
            .addDropdown(dropdown => {
                this.inheritanceDropdown = dropdown;
                dropdown.addOption('full', 'Full style');
                dropdown.addOption('accentText', 'Text accent only');
                dropdown.setValue(getInheritanceMode(this.style));
                return dropdown.onChange(value => {
                    if (this.updatingControls) return;
                    this.style.inheritanceMode = value as InheritanceMode;
                    delete this.style.useInversionScheme;
                    this.updateInheritanceVisibility();
                    this.updatePreview();
                });
            });

        this.joinBackgroundsSetting = new Setting(contentEl)
            .setName('Join nested backgrounds')
            .setDesc('Remove gaps and rounded corners so nested rows form one continuous block.')
            .addToggle(toggle => {
                this.joinBackgroundsToggle = toggle;
                toggle.setValue(this.style.joinChildBackgrounds ?? false)
                    .onChange(value => {
                        if (this.updatingControls) return;
                        if (value) {
                            this.style.joinChildBackgrounds = true;
                        } else {
                            delete this.style.joinChildBackgrounds;
                        }
                    });
            });

        this.indentBackgroundsSetting = new Setting(contentEl)
            .setName('Indent nested backgrounds')
            .setDesc('Clip nested backgrounds to their indentation level so tree guides stay visible.')
            .addToggle(toggle => {
                this.indentBackgroundsToggle = toggle;
                toggle.setValue(this.style.indentNestedBackgrounds ?? false)
                    .onChange(value => {
                        if (this.updatingControls) return;
                        if (value) {
                            this.style.indentNestedBackgrounds = true;
                        } else {
                            delete this.style.indentNestedBackgrounds;
                        }
                    });
            });
        this.updateInheritanceVisibility();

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
                        this.style = normalizeStyle(this.plugin.settings.presets[value]);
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
                    this.plugin.settings.recentColors = updateRecentColors(
                        this.plugin.settings.recentColors ?? [],
                        [this.style.backgroundColor, this.style.textColor]
                    );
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
                this.style = {};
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
        this.updatingControls = true;
        try {
            this.bgColorControl?.setValue(this.style.backgroundColor);
            this.textColorControl?.setValue(this.style.textColor);
            this.boldToggle?.setValue(this.style.isBold ?? false);
            this.italicToggle?.setValue(this.style.isItalic ?? false);
            this.opacitySlider?.setValue(this.style.opacity ?? 1);
            this.subfolderToggle?.setValue(this.style.applyToSubfolders ?? false);
            this.filesToggle?.setValue(this.style.applyToFiles ?? false);
            this.inheritanceDropdown?.setValue(getInheritanceMode(this.style));
            this.joinBackgroundsToggle?.setValue(this.style.joinChildBackgrounds ?? false);
            this.indentBackgroundsToggle?.setValue(this.style.indentNestedBackgrounds ?? false);
        } finally {
            this.updatingControls = false;
        }
        this.updateInheritanceVisibility();
    }

    private updateInheritanceVisibility(): void {
        const hasNestedItems = Boolean(
            this.style.applyToSubfolders || this.style.applyToFiles
        );
        const showLayoutOptions =
            hasNestedItems && getInheritanceMode(this.style) === 'full';
        const showJoinOption =
            showLayoutOptions &&
            Boolean(this.style.applyToSubfolders && this.style.applyToFiles);

        this.inheritanceSetting.settingEl.toggle(hasNestedItems);
        this.joinBackgroundsSetting.settingEl.toggle(showJoinOption);
        this.indentBackgroundsSetting.settingEl.toggle(showLayoutOptions);
    }

    private updatePreview(): void {
        applyPreviewStyle(this.previewEl, this.style);

        const showChildPreview = Boolean(
            this.style.applyToSubfolders || this.style.applyToFiles
        );
        this.childPreviewEl.style.display = showChildPreview ? '' : 'none';
        if (showChildPreview) {
            applyPreviewStyle(this.childPreviewEl, getInheritedStyle(this.style));
        }
    }

    private async saveChanges(): Promise<void> {
        if (Object.keys(this.style).length === 0) {
            delete this.plugin.settings.styles[this.filePath];
        } else {
            this.plugin.settings.styles[this.filePath] = { ...this.style };
            this.plugin.settings.recentColors = updateRecentColors(
                this.plugin.settings.recentColors ?? [],
                [this.style.backgroundColor, this.style.textColor]
            );
        }
        await this.plugin.saveSettings();
    }

    onClose(): void {
        this.modalEl.removeClass('color-folders-files-modal');
        this.contentEl.empty();
        this.onClosed?.();
    }
}
