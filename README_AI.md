# AI Chat Support (Local Proxy)

This repository now includes a minimal Node.js server that proxies chat requests to OpenAI and serves the static site.

### Files added
- `server.js` - Express server with `POST /api/ai` endpoint.
- `.env.example` - example environment variables (copy to `.env`).

### Setup
1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file (copy `.env.example`) and set your OpenAI API key:

```
OPENAI_API_KEY=sk-...your key...
PORT=3000
```

3. Start server (development):

```bash
npm run dev
```

or production:

```bash
npm start
```

4. Open `http://localhost:3000` in your browser. The support chat will now send queries to the server which forwards them to the OpenAI Chat Completions API.

### Notes & Security
- Never commit your real `.env` file or API key to source control.
- This proxy avoids exposing your API key in client-side code.
- You can customize the system prompt in `server.js` to adapt the assistant's behavior for FarmerHub.

### Troubleshooting
- If you see `OPENAI_API_KEY not set` in server logs, ensure `.env` exists and contains a valid key.
- If using older Node versions (<18) ensure `node-fetch` installed (this repo uses `node-fetch` v2 compatible with CommonJS).
