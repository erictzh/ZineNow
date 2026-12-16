## Intro

**Project → Open → Google Drive** and **Project → Save → Google Drive** let you carry a project between a tablet and a computer. It is optional: nothing is sent to Google until you press a button in that window, and it is blocked while Airplane Mode is on.

## How to use

- **One-time set-up:** make your own Google client ID (Google Cloud: turn on the Drive API, create an OAuth client of type *Web application*, add the redirect address the window shows). Paste it into the window once; it stays in this browser.
- **Sign in** with Google's own pop-up. The sign-in lasts about an hour and is never stored.
- **Only a "ZineNow" folder** on your Drive is used (the narrow *drive.file* permission), so ZEditor cannot see your other files.
- **Save** goes back to the Drive file the project came from. If that file changed meanwhile (say from the other device) you choose **Overwrite it**, **Save as a copy** or **Cancel**.
- System fonts are not put inside the Drive copy.
