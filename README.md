# Color Folders and Files

Customize the appearance of folders and files in Obsidian through an easy-to-use context menu with color picker and style options.

The aim is to provide a more robust, customizable, plugin-based solution inspired
by .css snippet applications like https://github.com/CyanVoxel/Obsidian-Colored-Sidebar.

Tested with Obsidian's default theme on Windows and Android. Compatible with the Iconize plugin, which takes precedence (default icon colors are changed with text, while defined icon colors remain).

New in version 1.6.0:
- Automatic note coloring with an editable palette and contrast-aware text, plus a bulk **Assign colors** action/command
- **Join nested backgrounds** and **Indent nested backgrounds** layout options
- **Clear nested styles** folder action, and styles now follow renamed files/folders
- Clearable background/text colors, 8-digit hex alpha support, and recent-color swatches
- Accent outline for the active/selected item on styled rows
- Reset now properly returns items to the unstyled theme default

Highlights from version 1.5.0:
- "Inherited child style" option: apply either the full style or just a text accent to nested folders and files
- Live nested item preview in the styling modal
- Nested styles reliably override styles inherited from parent folders
- Fixed single-preset application, preview updates, and opacity handling
- Refactored and cleaned up the plugin internals

Highlights from version 1.4.0:
- New style snippet (custom-file-styles.css) to style filenames based on their extension. Designed to work with the Style Settings plugin (https://github.com/mgmeyers/obsidian-style-settings). Supports a wide number of file types, with default colors matching the common software that use them. You can easily add your own extensions as well by editing the file.
- Automatic hover styling
- Settings menu preset selector

<img src="res/contextual.png" alt="Context Menu" width="300"/> <img src="res/settings.png" alt="Settings" width="500"/>

## Features

- Right-click any file or folder to customize its appearance
- Change background and text colors with a color picker
- Adjust font weight (normal/bold) and style (normal/italic)
- Control opacity
- Save and apply style presets
- Works in both light and dark themes
- Apply styles to subfolders and contained files (optional)
- Choose how nested items inherit styling: full style or text accent only (uses the parent's background color as the child text color)
- Join nested backgrounds into one continuous block or indent them to keep folder levels and tree guides visible
- Right-click a folder and choose **Clear nested styles** to remove styles from its children
- Clear colors to remove a background or text color, use 3/4/6/8-digit hex colors with alpha, and reuse recent colors
- Automatic note coloring with a customizable palette: optionally color new Markdown notes and assign colors to uncolored notes from settings or the command palette

## Usage

1. Right-click any file or folder in the file explorer
2. Select "Customize appearance"
3. Use the color pickers and style options to customize the appearance:
   - Background color
   - Text color
   - Font weight (normal/bold)
   - Font style (normal/italic)
   - Opacity
   - Apply to subfolders (optional)
   - Apply to files (optional)
   - Inherited child style: full style or text accent only (when applying to nested items)
   - Join / indent nested backgrounds (when inheriting the full style)
4. Click "Apply changes" to save

### Clearing nested styles

To remove styling from all items inside a folder while keeping the folder's own style, right-click the folder and choose **Clear nested styles**. This also disables the folder's **Apply to subfolders / Apply to files** inheritance so the nested items actually return to the theme default.

### Presets

Save your favorite style combinations as presets to quickly apply them to other files and folders:

1. Create a preset:
   - Customize a file/folder appearance as desired
   - Enter a name in the "Save as preset" field
   - Click "Save preset"

2. Apply a preset:
   - Select a preset from the "Apply preset" dropdown
   - Click "Apply changes"

You can also manage presets in the plugin settings:
- Create new presets
- Preview existing presets
- Delete unwanted presets

## Installation

### Manually
1. Download the `main.js`, `manifest.json`, and `styles.css` files from the releases page
2. Copy these into a folder called `color-folders-files` inside of your vault,
for example: \vault\.obsidian\plugins\color-folders-files
3. Restart Obsidian



### Within Obsidian
1. Open Obsidian Settings
2. Navigate to Community Plugins and disable Safe Mode
3. Click Browse and search for "Color Folders and Files"
4. Install the plugin
5. Enable the plugin in the Community Plugins tab


## Future improvements
1. Apply opacity only to background (not to text, icon, or arrows)
2. Fix bug where changing a parent folder without "apply to subfolders" removes styling from subfolders.
3. Apply to subfolders should apply once, not in perpetuity. *Debatable

## Credits

Thanks to [Gleb Molaev](https://github.com/glebm814) for exploring depth-ordered styling and an alternate color inheritance scheme in their fork of this plugin. This version builds on those ideas with a generalized inheritance option. Settings using the fork's old "color inversion scheme" flag are migrated automatically.

## Support

If you find this plugin helpful and would like to support its development:

[![Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/mithadon)
