# Titan Golf Club — email-locked admin setup

Folder layout (keep it exactly like this):

    public/index.html                 <- the website
    netlify/functions/site-data.mjs   <- checks your login, stores edits for all visitors
    netlify.toml
    package.json

## One-time setup
1. **Deploy from GitHub or with the Netlify CLI** (`npm i -g netlify-cli`, then `netlify deploy --prod`).
   Plain drag-and-drop of only index.html will NOT run the function.
2. In Netlify: **Identity -> Enable Identity**. Set registration to **Invite only**.
3. In Netlify: **Project configuration -> Environment variables** -> add
   `ADMIN_EMAIL` = the email you will log in with (comma-separate for more than one). Redeploy.
4. In Netlify: **Identity -> Invite users** -> invite that same email. Open the invite email,
   click the link (it opens your site), and choose a password.

## Using it
- Scroll to the footer and click the small **Admin** link, sign in.
- Edit mode turns on. Everything you change publishes automatically (watch the status line in the orange bar).
- Click the number on the **Full Member** or **Alumni & Faculty** card to edit the price. Changing Full Member dues also updates the amounts in the homepage join button and dues stat.
- Change colors under **Manage Sections -> Color Scheme**. **Save & Exit** (bottom-left) publishes and leaves edit mode. **Log out** is in the orange bar.

## Notes
- Photos are stored inside the saved data (limit about 5 MB total). Use small/compressed photos.
- Existing edits saved in your browser are published the first time you sign in.
- Forgot your password? Use the Netlify Identity dashboard to send a new invite/recovery email.
