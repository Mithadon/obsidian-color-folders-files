# Changelog

## 1.6.0 — 2026-12-20

This release adds automatic note coloring, richer color controls, nested background layout options, and several workflow improvements.

### Added

- Automatic note coloring:
  - **Auto-color new notes** toggle for newly created Markdown notes.
  - Editable color palette with automatic contrast-aware text colors.
  - **Assign colors** settings action and command palette command for coloring all uncolored Markdown notes without touching already-styled notes.
- New nested-background layout options:
  - **Join nested backgrounds** renders a folder and its nested rows as one continuous rounded block.
  - **Indent nested backgrounds** clips nested backgrounds to their nesting level so tree guides and rounded row shapes remain visible.
- Folder context menu action **Clear nested styles** removes stored styles from child items and stops the folder from re-applying inherited styling.
- Styles now follow renamed files and folders, including styles stored for their nested items.
- Clear buttons for background and text colors, allowing an item to have no background while keeping other styling.
- Hex color inputs now accept 3-, 4-, 6-, and 8-digit hex values, including alpha transparency.
- Recent-color swatches in the color settings, remembering the last 10 colors applied or saved in presets.

### Changed

- Styled items now show an accent outline when active/selected so the selected note remains easy to identify.
- Reset in the styling modal now returns an item to the unstyled theme default instead of applying white background/black text defaults.
- New presets also start unstyled instead of defaulting to a white background and black text.
- Inherited styles can now be joined into a continuous rounded block or indented to preserve rounded row shapes and visual hierarchy.

### Fixed

- Applying an unstyled item or resetting an existing style now removes its style entry instead of saving default values.
- Programmatic control updates when resetting or applying presets no longer mutate the current style back to defaults.
- Preset selection cleanly replaces the current style with exactly the preset's properties.

## 1.5.0 — 2026-12-20

This release cleans up and modernizes the plugin internals, adds more control over how styles cascade to nested items, and fixes several long-standing rough edges.

### Added

- **Inherited child style option** when applying a style to subfolders and/or files:
  - **Full style** — nested items inherit background, text color, bold/italic, and opacity, as before.
  - **Text accent only** — nested items use the parent's background color as their text color, without inheriting the background, font styling, or opacity.
  - The option works for subfolders and files independently, so you no longer need to enable both to customize inheritance.
- **Live nested preview** in the styling modal showing how inherited styling will look on a child item.
- **Automatic migration** of the legacy `useInversionScheme` setting from `glebm814`'s fork to the new text-accent mode.

### Changed

- Generated CSS rules are now ordered parent-first by path depth, so a more specific child style reliably overrides styles inherited from a parent folder.
- Refactored styling, preview, settings, and confirmation-dialog code to remove duplication and make behavior more predictable.
- Improved settings loading and defensive handling of malformed or missing settings fields.

### Fixed

- Applying a preset now works when there is only one preset defined.
- Preview updates when changing text color, font styling, or opacity — including preview background colors that were previously overridden by modal CSS.
- Opacity set to `0` is preserved instead of being reset to `1`.
- Closing the overwrite-preset confirmation dialog with Escape or the close button now cancels cleanly instead of leaving the action hanging.
- Fixed `version-bump.mjs` when reading `versions.json` and added npm-version fallback support.

### Credits

Special thanks to [Gleb Molaev](https://github.com/glebm814) for exploring depth-ordered styling and an alternate color inheritance scheme in [their fork](https://github.com/glebm814/obsidian-color-folders-files). This release reworks and generalizes those ideas with attribution.
