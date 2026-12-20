import { App, Notice, Plugin, PluginSettingTab, Setting, SliderComponent, TextComponent, ToggleComponent } from 'obsidian';
import { ColorFolderPluginInterface, ColorFolderSettings, StyleSettings } from '../types';
import { DEFAULT_AUTO_COLORS, DEFAULT_BACKGROUND_COLOR, DEFAULT_TEXT_COLOR } from '../constants';
import { addColorSetting, ColorControl } from '../ui/colorSetting';
import { applyPreviewStyle } from '../ui/preview';
import { updateRecentColors } from '../ui/recentColors';
import { normalizePaletteColor, normalizePaletteColors } from '../utils/colors';

export class ColorSettingsTab extends PluginSettingTab {
    private presetStyle: StyleSettings;
    private readonly plugin: Plugin & ColorFolderPluginInterface;
    private bgColorControl?: ColorControl;
    private textColorControl?: ColorControl;
    private boldToggle?: ToggleComponent;
    private italicToggle?: ToggleComponent;
    private opacitySlider?: SliderComponent;
    private updatingControls = false;

    constructor(app: App, plugin: Plugin & ColorFolderPluginInterface) {
        super(app, plugin);
        this.plugin = plugin;
        this.resetPresetStyle();
        this.syncPresetOrder();
    }

    private syncPresetOrder(): void {
        const presetNames = Object.keys(this.plugin.settings.presets);
        const previousOrder = this.plugin.settings.presetOrder ?? [];

        const nextOrder = previousOrder.filter(name => presetNames.includes(name));
        for (const name of presetNames) {
            if (!nextOrder.includes(name)) {
                nextOrder.push(name);
            }
        }

        const changed =
            nextOrder.length !== previousOrder.length ||
            nextOrder.some((name, index) => name !== previousOrder[index]);

        this.plugin.settings.presetOrder = nextOrder;
        if (changed) {
            void this.plugin.saveSettings();
        }
    }

    private resetPresetStyle(): void {
        this.presetStyle = {};
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();
        this.syncPresetOrder();

        new Setting(containerEl).setHeading().setName('Create new preset');

        const previewEl = containerEl.createDiv('preview-item');
        previewEl.setAttribute('data-path', 'new-preset-preview');
        previewEl.createSpan().setText('Preview');
        this.updatePreview(previewEl);

        if (Object.keys(this.plugin.settings.presets).length > 0) {
            new Setting(containerEl)
                .setName('Start from preset')
                .setDesc('Select an existing preset as a starting point')
                .addDropdown(dropdown => {
                    dropdown.addOption('', 'Select a preset...');
                    Object.keys(this.plugin.settings.presets).forEach(preset => {
                        dropdown.addOption(preset, preset);
                    });
                    return dropdown.onChange(value => {
                        if (!value) return;
                        this.presetStyle = { ...this.plugin.settings.presets[value] };
                        this.updatePresetControls();
                        this.updatePreview(previewEl);
                        dropdown.setValue('');
                    });
                });
        }

        this.bgColorControl = addColorSetting(
            containerEl,
            'Background color',
            this.presetStyle.backgroundColor,
            DEFAULT_BACKGROUND_COLOR,
            value => {
                if (this.updatingControls) return;
                if (value === undefined) {
                    delete this.presetStyle.backgroundColor;
                } else {
                    this.presetStyle.backgroundColor = value;
                }
                this.updatePreview(previewEl);
            },
            {
                clearable: true,
                recentColors: this.plugin.settings.recentColors ?? []
            }
        );

        this.textColorControl = addColorSetting(
            containerEl,
            'Text color',
            this.presetStyle.textColor,
            DEFAULT_TEXT_COLOR,
            value => {
                if (this.updatingControls) return;
                if (value === undefined) {
                    delete this.presetStyle.textColor;
                } else {
                    this.presetStyle.textColor = value;
                }
                this.updatePreview(previewEl);
            },
            {
                clearable: true,
                recentColors: this.plugin.settings.recentColors ?? []
            }
        );

        new Setting(containerEl)
            .setName('Bold')
            .addToggle(toggle => {
                this.boldToggle = toggle;
                toggle.setValue(this.presetStyle.isBold ?? false)
                    .onChange(value => {
                        if (this.updatingControls) return;
                        this.presetStyle.isBold = value;
                        this.updatePreview(previewEl);
                    });
            });

        new Setting(containerEl)
            .setName('Italic')
            .addToggle(toggle => {
                this.italicToggle = toggle;
                toggle.setValue(this.presetStyle.isItalic ?? false)
                    .onChange(value => {
                        if (this.updatingControls) return;
                        this.presetStyle.isItalic = value;
                        this.updatePreview(previewEl);
                    });
            });

        new Setting(containerEl)
            .setName('Opacity')
            .addSlider(slider => {
                this.opacitySlider = slider;
                slider.setLimits(0, 1, 0.1)
                    .setValue(this.presetStyle.opacity ?? 1)
                    .onChange(value => {
                        if (this.updatingControls) return;
                        this.presetStyle.opacity = value;
                        this.updatePreview(previewEl);
                    });
            });

        let presetNameInput: TextComponent;
        new Setting(containerEl)
            .setName('Save preset')
            .addText(text => {
                presetNameInput = text;
                text.setPlaceholder('Preset name').setValue('');
            })
            .addButton(button => button
                .setButtonText('Reset')
                .onClick(() => {
                    this.resetPresetStyle();
                    this.updatePresetControls();
                    this.updatePreview(previewEl);
                }))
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

                    this.plugin.settings.presets[presetName] = { ...this.presetStyle };
                    this.plugin.settings.recentColors = updateRecentColors(
                        this.plugin.settings.recentColors ?? [],
                        [this.presetStyle.backgroundColor, this.presetStyle.textColor]
                    );
                    if (!this.plugin.settings.presetOrder.includes(presetName)) {
                        this.plugin.settings.presetOrder.push(presetName);
                    }
                    await this.plugin.saveSettings();
                    presetNameInput.setValue('');
                    this.display();
                    new Notice(`Preset "${presetName}" saved`);
                }));

        new Setting(containerEl).setHeading().setName('Existing presets');

        const presetsContainer = containerEl.createDiv('presets-container');
        this.plugin.settings.presetOrder.forEach(name => {
            const preset = this.plugin.settings.presets[name];
            if (!preset) return;

            this.renderPreset(presetsContainer, name, preset);
        });

        this.renderAutoColorSection(containerEl);

        new Setting(containerEl).setHeading().setName('Import/export');

        const importExportContainer = containerEl.createDiv('settings-import-export');

        importExportContainer.createEl('button', { text: 'Import' })
            .addEventListener('click', () => this.importSettings());

        importExportContainer.createEl('button', { text: 'Export' })
            .addEventListener('click', () => this.exportSettings());
    }

    private renderAutoColorSection(containerEl: HTMLElement): void {
        new Setting(containerEl).setHeading().setName('Automatic colors');

        new Setting(containerEl)
            .setName('Auto-color new notes')
            .setDesc('Automatically assign a palette color to newly created Markdown notes.')
            .addToggle(toggle => {
                toggle.setValue(this.plugin.settings.autoAssignNewNotes)
                    .onChange(async value => {
                        this.plugin.settings.autoAssignNewNotes = value;
                        await this.plugin.saveSettings();
                    });
            });

        new Setting(containerEl)
            .setName('Color palette')
            .setDesc('Colors used for automatic note coloring. Text color is chosen automatically for contrast.');

        const paletteContainer = containerEl.createDiv('auto-color-palette');
        const palette = normalizePaletteColors(
            this.plugin.settings.autoColorPalette,
            DEFAULT_AUTO_COLORS
        );

        palette.forEach((color, index) => {
            const row = paletteContainer.createDiv('auto-color-row');
            const picker = row.createEl('input', {
                type: 'color',
                cls: 'auto-color-picker',
                value: color
            });
            const hexInput = row.createEl('input', {
                type: 'text',
                cls: 'color-hex-input',
                value: color
            });

            picker.addEventListener('change', async () => {
                const updated = [...this.plugin.settings.autoColorPalette];
                updated[index] = picker.value.toLowerCase();
                hexInput.value = updated[index];
                this.plugin.settings.autoColorPalette = normalizePaletteColors(
                    updated,
                    DEFAULT_AUTO_COLORS
                );
                await this.plugin.saveSettings();
            });

            hexInput.addEventListener('change', async () => {
                const normalized = normalizePaletteColor(hexInput.value);
                if (!normalized) {
                    hexInput.value = picker.value;
                    new Notice('Enter a 3- or 6-digit hex color');
                    return;
                }
                const updated = [...this.plugin.settings.autoColorPalette];
                updated[index] = normalized;
                picker.value = normalized;
                hexInput.value = normalized;
                this.plugin.settings.autoColorPalette = normalizePaletteColors(
                    updated,
                    DEFAULT_AUTO_COLORS
                );
                await this.plugin.saveSettings();
            });

            row.createEl('button', {
                type: 'button',
                text: 'Remove',
                cls: 'auto-color-remove'
            }).addEventListener('click', async () => {
                if (this.plugin.settings.autoColorPalette.length <= 1) {
                    new Notice('Keep at least one palette color');
                    return;
                }
                const updated = [...this.plugin.settings.autoColorPalette];
                updated.splice(index, 1);
                this.plugin.settings.autoColorPalette = normalizePaletteColors(
                    updated,
                    DEFAULT_AUTO_COLORS
                );
                await this.plugin.saveSettings();
                this.display();
            });
        });

        paletteContainer.createEl('button', {
            type: 'button',
            text: 'Add color',
            cls: 'auto-color-add'
        }).addEventListener('click', async () => {
            const existing = new Set(
                this.plugin.settings.autoColorPalette.map(color => color.toLowerCase())
            );
            const nextColor =
                DEFAULT_AUTO_COLORS.find(color => !existing.has(color)) || '#cccccc';
            this.plugin.settings.autoColorPalette = [
                ...this.plugin.settings.autoColorPalette,
                nextColor
            ];
            await this.plugin.saveSettings();
            this.display();
        });

        new Setting(containerEl)
            .setName('Color uncolored notes')
            .setDesc('Assign random palette colors to all uncolored Markdown notes in this vault.')
            .addButton(button => button
                .setButtonText('Assign colors')
                .onClick(async () => {
                    const count = await this.plugin.assignColorsToUncoloredNotes();
                    new Notice(
                        count === 0
                            ? 'No uncolored notes found'
                            : `Colored ${count} note${count === 1 ? '' : 's'}`
                    );
                }));
    }

    private renderPreset(containerEl: HTMLElement, name: string, preset: StyleSettings): void {
        const presetContainer = containerEl.createDiv('preset-container');
        presetContainer.setAttribute('draggable', 'true');
        presetContainer.dataset.presetName = name;

        presetContainer.addEventListener('dragstart', event => {
            if (event.dataTransfer) {
                event.dataTransfer.setData('text/plain', name);
                presetContainer.addClass('dragging');
            }
        });

        presetContainer.addEventListener('dragend', () => {
            presetContainer.removeClass('dragging');
        });

        presetContainer.addEventListener('dragover', event => {
            event.preventDefault();
            const dragging = containerEl.querySelector('.dragging');
            if (!dragging) return;

            const siblings = Array.from(
                containerEl.querySelectorAll('.preset-container:not(.dragging)')
            );
            const nextSibling = siblings.find(sibling => {
                const rect = sibling.getBoundingClientRect();
                const offset = event.clientY - rect.top - rect.height / 2;
                return offset < 0;
            });

            if (nextSibling) {
                containerEl.insertBefore(dragging, nextSibling);
            } else {
                containerEl.appendChild(dragging);
            }
        });

        presetContainer.addEventListener('drop', async event => {
            event.preventDefault();
            const containers = Array.from(
                containerEl.querySelectorAll<HTMLElement>('.preset-container')
            );
            const newOrder = containers
                .map(container => container.dataset.presetName)
                .filter((presetName): presetName is string => presetName !== undefined);

            this.plugin.settings.presetOrder = newOrder;
            await this.plugin.saveSettings();
        });

        const previewEl = presetContainer.createDiv('preview-item');
        previewEl.setAttribute('data-path', `preset-${name}`);
        previewEl.createSpan().setText(name);
        this.updatePreview(previewEl, preset);

        const dragHandle = presetContainer.createDiv('drag-handle');
        dragHandle.createSpan().setText('⋮⋮');

        new Setting(presetContainer)
            .addButton(button => button
                .setIcon('trash')
                .setTooltip('Delete preset')
                .onClick(async () => {
                    delete this.plugin.settings.presets[name];
                    this.plugin.settings.presetOrder = this.plugin.settings.presetOrder
                        .filter(presetName => presetName !== name);
                    await this.plugin.saveSettings();
                    this.display();
                    new Notice(`Preset "${name}" deleted`);
                }));
    }

    private updatePresetControls(): void {
        this.updatingControls = true;
        try {
            this.bgColorControl?.setValue(this.presetStyle.backgroundColor);
            this.textColorControl?.setValue(this.presetStyle.textColor);
            this.boldToggle?.setValue(this.presetStyle.isBold ?? false);
            this.italicToggle?.setValue(this.presetStyle.isItalic ?? false);
            this.opacitySlider?.setValue(this.presetStyle.opacity ?? 1);
        } finally {
            this.updatingControls = false;
        }
    }

    private updatePreview(previewEl: HTMLElement, style: StyleSettings = this.presetStyle): void {
        applyPreviewStyle(previewEl, style);
    }

    private importSettings(): void {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';

        input.onchange = async () => {
            const file = input.files?.[0];
            if (!file) return;

            try {
                const imported = JSON.parse(await file.text()) as Partial<ColorFolderSettings>;
                if (
                    !imported ||
                    typeof imported !== 'object' ||
                    !imported.styles ||
                    !imported.presets
                ) {
                    new Notice('Invalid settings file format');
                    return;
                }

                this.plugin.settings = {
                    styles: { ...imported.styles },
                    presets: { ...imported.presets },
                    presetOrder: Array.isArray(imported.presetOrder)
                        ? [...imported.presetOrder]
                        : [],
                    recentColors: Array.isArray(imported.recentColors)
                        ? [...imported.recentColors]
                        : [],
                    autoAssignNewNotes: Boolean(imported.autoAssignNewNotes),
                    autoColorPalette: normalizePaletteColors(
                        imported.autoColorPalette,
                        DEFAULT_AUTO_COLORS
                    )
                };
                this.syncPresetOrder();
                await this.plugin.saveSettings();
                this.display();
                new Notice('Settings imported successfully');
            } catch (error) {
                console.error('Error importing settings:', error);
                new Notice('Error importing settings');
            }
        };

        input.click();
    }

    private exportSettings(): void {
        const settingsJson = JSON.stringify(this.plugin.settings, null, 2);
        const blob = new Blob([settingsJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `color-folders-files-settings-v${this.plugin.manifest.version}.json`;
        document.body.appendChild(a);
        a.click();

        setTimeout(() => {
            a.remove();
            URL.revokeObjectURL(url);
        }, 0);
    }
}
