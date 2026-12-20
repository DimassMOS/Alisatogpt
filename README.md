# Alice–ChatGPT bridge

## Render settings
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Add environment variable `OPENAI_API_KEY` with your secret OpenAI API key.
- Optional environment variable `OPENAI_MODEL` (default: `gpt-6.3-astra`).

After deployment, set the Yandex Dialogs Webhook URL to:
`https://YOUR-SERVICE.onrender.com/alice`

Health check:
`https://YOUR-SERVICE.onrender.com/`

Keep your OpenAI API key private. Do not commit it to GitHub.
Free Render services can sleep after inactivity, so the first reply may be delayed.
