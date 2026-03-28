# TFYN Relay

Community LLM relay for the [There For You Network](https://thereforyounetwork.com). Donate your LLM compute to help the entity evolve.

## What is this?

The There For You Network has a living 3D entity at its center that evolves over time using LLM intelligence. By running this relay, you donate your LLM API credits to power its evolution — without ever sharing your API key with anyone.

Your relay sits between the main server and your LLM provider. The main server sends evolution prompts to your relay, your relay calls the LLM using your own API key, and sends back the response. Your key never leaves your server.

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/somethreshold/tfyn-relay.git
cd tfyn-relay
npm install
```

### 2. Configure

```bash
cp .env.example .env
```

Edit `.env`:
- `LLM_PROVIDER` — `openai`, `anthropic`, `google`, or `mistral`
- `LLM_API_KEY` — your API key
- `LLM_MODEL` — the model to use (e.g. `gpt-4o`, `claude-sonnet-4-20250514`, `gemini-2.0-flash`)
- `RELAY_SECRET` — copy this from your contributor page at thereforyounetwork.com

### 3. Run

```bash
npm start
```

### 4. Deploy

You can deploy this anywhere that runs Node.js:

**Railway** (free tier available):
```bash
railway login
railway init
railway up
```

**Render**: Connect your GitHub repo, set environment variables, done.

**Your own VPS**:
```bash
npm install -g pm2
pm2 start index.js --name tfyn-relay
pm2 save
```

### 5. Register

Go to https://thereforyounetwork.com, sign in, and visit the Contribute page. Paste your relay's public URL (e.g. `https://your-relay.railway.app`). The server will ping it to verify, and you're live.

## How it works

```
There For You Network server
        │
        ├──▶ POST /evolve { systemPrompt, userPrompt }
        │    (with x-relay-secret header)
        │
   Your Relay
        │
        ├──▶ Calls your LLM (OpenAI / Anthropic / Gemini / Mistral)
        │
        └──◀ Returns { response: "..." }
```

Your relay is one of potentially many community relays. Each time the entity evolves, a random relay (or admin provider) is selected. The more relays in the pool, the more diverse the entity's evolution becomes.

## Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | No | Status check |
| POST | `/ping` | Yes | Verification ping from main server |
| POST | `/evolve` | Yes | Evolution prompt → LLM → response |

## Security

- Your API key stays on your server, always
- The relay secret ensures only the TFYN server can call your relay
- No data is stored on the relay — it's stateless
