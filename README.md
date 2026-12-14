# Tecnics AI Innovation Hub

A single place for everyone in the company to follow AI: live news, free tools, free courses and ready-to-use prompts. Pick your role (Developers, Management, Marketing, Sales or Everyone) and every page shows what's relevant to you.

## Run on your PC
Double-click `start.bat`, or run:
```
npm install
npm run dev      # open http://localhost:3000
```

## Put it on Vercel
1. Push this folder to a GitHub repository. `.env` and `legacy/` are already left out by `.gitignore`.
2. In Vercel: **Add New → Project**, import the repository and keep the detected **Next.js** settings.
3. Under **Environment Variables**, add the values from your `.env`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_EMAIL_DOMAINS`. Also add `GITHUB_TOKEN` (GitHub limits shared servers without one) and any AI model keys.
4. **Deploy**. Then in Supabase, open **Authentication → URL Configuration** and set the Site URL and Redirect URLs to your Vercel address, so password-reset links work.

Vercel's free Hobby plan is for personal, non-commercial projects. Check that this is allowed for a company tool, or use the Pro plan.

## Where things are
| Folder | What's in it |
|---|---|
| `app/` | Pages (one folder per page) and API routes (`app/api/`) |
| `components/` | Header, cards, sign-in window, tool drawer and shared state |
| `lib/` | Server logic (news, benchmarks, accounts) and curated content |
| `db/` | Database setup and migrations |
| `legacy/` | The earlier plain-JavaScript version, kept for reference. Delete it when you're happy |

## Pages
| Page | What it does |
|---|---|
| **Home** | Highlights for your role: latest news with photos, tools to try, courses, prompt of the day |
| **News** | Live AI news from 17 sources, filtered by your role, with category filters and search |
| **Tools** | 30+ hand-picked AI tools with logos and free/paid labels, plus trending models and repos (live) |
| **Open Source** | 44 open-source projects, including coding tools (OpenCode, Kimi CLI, Gemini CLI, Codex, Qwen Code, Cline, Aider…) and platforms (Dify, LibreChat, Open WebUI, n8n, LangChain, Ollama…) with live GitHub stars and activity |
| **Benchmarks** | Which AI is best right now: live LMArena leaderboards (chat, coding, agents, vision, image, video), newest models with prices (OpenRouter), Artificial Analysis (needs a free `ARTIFICIAL_ANALYSIS_API_KEY` in `.env`), and 10 leaderboards to bookmark |
| **Learn** | 40+ free courses from Great Learning, Google, Microsoft, Anthropic, IBM, Hugging Face, Kaggle, HubSpot and more. Filter "🎓 With certificate" for courses that give a certificate or badge |
| **Prompts** | Copy-paste prompts for each role. Replace the [brackets] and paste into any AI assistant |
| **🚀 Share** | Sign in with your @tecnics.com email and password, and share your own GitHub repos, hosted agents or apps. Colleagues like, comment and open them. Needs the community setup in `db/SETUP.md` |
| **🏆 Leaderboard** | Top tools, top builders and most-opened tools for the last 30 days or all time |
| **Weekly Digest** | An AI model writes a one-page summary of the week (see "AI model" below) |

## Personalization and community
People create an account with their work email and a password. On the same form they pick their role and interests, and untick any sections they don't need (News, Tools, Open source, Courses, Prompts, Benchmarks, Digest, Leaderboard). Unticked sections disappear from the menu and the Home page. All of this can be changed later from the profile menu. With accounts switched on, the "I work in" role bar is gone from the header. People can also pin (📌) or hide (✕) any tool, and the Tools and Home pages put pinned tools first, then tools for their role and interests. Data is stored in a free Supabase database. See **[db/SETUP.md](db/SETUP.md)** to switch it on. Without it, the hub works as before.

## Notifications and sharing with colleagues
The 🔔 in the header shows a red count of new notifications and opens a sidebar. Anyone signed in can share a course (**Learn → Share with colleagues**) with one or more people. They mark it as completed, and the person who shared it verifies it or sends it back. Tools and agents can be sent the same way (📤 on any tool, or **🔔 → Shared by me**), with nothing to complete. Each person can switch off course, tool or email notifications in the sidebar.

Emails are optional: set `BREVO_API_KEY` and `MAIL_FROM` (see `.env.example`). They show the sender's name, and replies go to the sender's own address.

## Add your own tools, courses, prompts or projects
Tools, courses and prompts: edit `lib/content.js`. Open-source projects: add a line to `lib/opensource.json` (just the GitHub `owner/repo`, a group and a one-line "use it for"). Each entry is one line, tagged with roles: `all`, `dev`, `mgmt`, `mkt`, `sales`. Then refresh the browser.

## AI model for the Weekly Digest (optional)
Copy `.env.example` to `.env` and choose a provider: Groq or OpenRouter (free keys, open-source models like Llama and Qwen), Together, a local Ollama, or any OpenAI-compatible endpoint. Restart the app. Without a model, the hub writes a simpler summary itself.

## How it works
1. **Collect:** the server reads company blogs (OpenAI, Google, DeepMind, NVIDIA, AWS, Hugging Face), tech news (TechCrunch, The Verge, MIT Tech Review, Ars Technica), arXiv, Hacker News, Product Hunt, Hugging Face and GitHub when someone visits and the cached copy is old (news 15 minutes, benchmarks 6 hours, GitHub stats 12 hours).
2. **Clean:** keeps AI items from the last 30 days, removes duplicates, filters out unsafe content.
3. **Sort:** tags each story (Models / Tools / Research / Business) and ranks it by how new, popular and official it is.
4. **Show:** the dashboard filters everything by the reader's role.

Built with Next.js (React) and Supabase.
