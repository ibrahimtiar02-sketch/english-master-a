# AI Proxy Setup (Cloudflare Worker — Free & Secure)

This proxy keeps your `GEMINI_API_KEY` secret on Cloudflare so **all users of your APK** can use the Gemini AI Teacher without entering any API key.

## Steps (works from phone or desktop)

1. Sign in to [dash.cloudflare.com](https://dash.cloudflare.com) -> **Workers & Pages** -> **Create** -> **Create Worker**.
2. Name it (e.g. `english-master-ai-proxy`) and click **Deploy**, then **Edit code**.
3. Replace the default code with the contents of `proxy/cloudflare-worker.js` and click **Deploy**.
4. Open the Worker's **Settings -> Variables and Secrets** -> **Add**:
   - Type: **Secret**
   - Variable name: `GEMINI_API_KEY`
   - Value: your Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
5. Copy your Worker URL (e.g. `https://english-master-ai-proxy.<your-subdomain>.workers.dev`).
6. In your GitHub repository: **Settings -> Secrets and variables -> Actions -> Variables -> New repository variable**:
   - Name: `EXPO_PUBLIC_AI_PROXY_URL`
   - Value: your Worker URL
7. Run **Build Android APK** in GitHub Actions — the proxy URL is automatically embedded in `app.json` for the APK!
