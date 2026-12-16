## Intro

**Project** in the top bar opens the **Project panel**: one window for everything about the project as a whole, instead of a long menu. A list of sections runs down the left; the chosen section shows on the right with big buttons and a line explaining each. On a narrow screen the list becomes a row along the top.

## How to use

- **Open:** two tabs. **This device**: open a project file, with the last few **recent copies in this browser** under it. **Google Drive** (optional; nothing is sent to Google until you press a button): sign in once, then your ZineNow folder's files are listed right there to pick from.
- **Save:** the same two tabs. **This device**: Save (Ctrl+S, shows the file it saves over) and Save As… (Ctrl+Shift+S). **Google Drive**: a file name and Save, with Overwrite or Save as a copy if the file changed on Drive.
- **New project:** start again; erases unsaved work after two confirmations.
- **Data template:** save a shareable file of your designs and merge settings, without the spreadsheet or photos.
- **Fonts:** the **Embed system fonts** switch, and *Fonts in this project…* to choose which fonts to embed.
- **Backups:** the copies ZEditor keeps in this browser while you edit (on this device only), with Open and Delete all.
- **Downloaded files:** the AI models and Chinese fonts downloaded to this device, with their size.
- Up and Down move through the list, Esc closes the window. Opening a project or a copy replaces what is open now, so save first if you want to keep it.

## How it works

### One window, two layers

The window itself (the list, the content area, Esc, the narrow-screen layout) is a shared piece, `shared/js/sidePanelDialog/`, that knows nothing about ZEditor: it is given a list of sections and the content of the open one. ZEditor's `ui/project/ProjectPanel.jsx` says which sections exist and what each holds, using the shared building blocks (`PanelHead`, `ActionCard`, `PanelNote`).

### Buttons call the old actions

Nothing about saving or opening changed. Each button closes the panel and then runs the same function the old menu entry ran (`handleSaveProject`, `openDrive`, `handleLoadProjectClick`, `openEmbedFonts`…), so a file picker or confirmation dialog opens on its own, not stacked on top of the panel.

### Recent copies are the automatic backups

*Recent copies in this browser* and *Backups* are the same list: the copies `io/autoBackup.js` keeps in the browser a few seconds after you stop editing and before each save. They are not saved project files, and the panel says so.
