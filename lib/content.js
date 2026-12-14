// ============================================================================
//  Tecnics AI Innovation Hub: curated content
//  Anyone can edit this file to add tools, courses or prompts.
//  roles: "all" (everyone), "dev", "mgmt", "mkt", "sales"
//  Pricing changes often, so "free" means a free plan or free tier exists.
// ============================================================================

export const ROLES = [
  { id: "all", label: "Everyone", icon: "✨", tagline: "AI for everyone at work" },
  { id: "dev", label: "Developers", icon: "💻", tagline: "AI for developers" },
  { id: "mgmt", label: "Management", icon: "📊", tagline: "AI for leaders & managers" },
  { id: "mkt", label: "Marketing", icon: "📣", tagline: "AI for marketing" },
  { id: "sales", label: "Sales", icon: "🤝", tagline: "AI for sales teams" },
];

// ---------------------------------------------------------------- TOOLS
export const TOOLS = [
  // Everyone (well-known assistants like ChatGPT, Claude, Gemini are left out on purpose)
  { name: "Perplexity", url: "https://www.perplexity.ai", roles: ["all", "mgmt", "sales"], price: "Free plan", what: "AI search engine that answers with sources. Great for research." },
  { name: "NotebookLM", url: "https://notebooklm.google.com", roles: ["all", "mgmt", "mkt"], price: "Free", what: "Upload docs or PDFs and ask questions. Can even make a podcast-style summary." },

  // Developers
  { name: "Google Antigravity", url: "https://antigravity.google", roles: ["dev"], price: "Free tier", what: "Google's agent-first IDE: AI agents plan, write and test code across editor, terminal and browser." },
  { name: "Kiro", url: "https://kiro.dev", roles: ["dev"], price: "Free tier", what: "AWS's AI IDE that turns prompts into specs, then code, tests and docs." },
  { name: "Windsurf", url: "https://windsurf.com", roles: ["dev"], price: "Free tier", what: "AI code editor with an agent (Cascade) that understands your whole project." },
  { name: "Cursor", url: "https://cursor.com", roles: ["dev"], price: "Free tier", what: "AI-first code editor that can edit across your whole codebase." },
  { name: "Claude Code", url: "https://www.anthropic.com/claude-code", roles: ["dev"], price: "Paid", what: "Agentic coding tool in your terminal that reads, edits and runs code." },
  { name: "Ollama", url: "https://ollama.com", roles: ["dev"], price: "Open source", what: "Run open-source models (Llama, Qwen, Gemma) on your own laptop." },
  { name: "Hugging Face", url: "https://huggingface.co", roles: ["dev"], price: "Free", what: "The home of open-source AI: models, datasets and demos." },
  { name: "Google AI Studio", url: "https://aistudio.google.com", roles: ["dev"], price: "Free tier", what: "Try Gemini models and get a free API key in minutes." },
  { name: "LM Studio", url: "https://lmstudio.ai", roles: ["dev"], price: "Free", what: "Desktop app to download and chat with local models, no code needed." },
  { name: "v0", url: "https://v0.dev", roles: ["dev", "mkt"], price: "Free tier", what: "Describe a UI or web page and get working React code." },
  { name: "Bolt.new", url: "https://bolt.new", roles: ["dev"], price: "Free tier", what: "Build and deploy full-stack web apps from a prompt in the browser." },
  { name: "Continue", url: "https://www.continue.dev", roles: ["dev"], price: "Open source", what: "Open-source AI code assistant for VS Code and JetBrains." },

  // Management
  { name: "Gamma", url: "https://gamma.app", roles: ["mgmt", "mkt", "sales"], price: "Free plan", what: "Turn an outline into a polished presentation or one-pager." },
  { name: "Otter.ai", url: "https://otter.ai", roles: ["mgmt", "sales"], price: "Free plan", what: "Records meetings and writes notes, summaries and action items." },
  { name: "Notion AI", url: "https://www.notion.so/product/ai", roles: ["mgmt"], price: "Free trial", what: "Summarize docs, draft plans and search your team's knowledge." },
  { name: "Napkin AI", url: "https://www.napkin.ai", roles: ["mgmt", "mkt"], price: "Free plan", what: "Turns text into diagrams and visuals for reports and slides." },

  // Marketing
  { name: "Canva Magic Studio", url: "https://www.canva.com/magic", roles: ["mkt"], price: "Free plan", what: "AI design: generate images, resize designs and write copy." },
  { name: "Adobe Firefly", url: "https://firefly.adobe.com", roles: ["mkt"], price: "Free credits", what: "Generate and edit images safely for commercial use." },
  { name: "Ideogram", url: "https://ideogram.ai", roles: ["mkt"], price: "Free plan", what: "Image generator that is great at text inside images (posters, ads)." },
  { name: "CapCut", url: "https://www.capcut.com", roles: ["mkt"], price: "Free plan", what: "Video editor with AI captions, effects and auto-cuts." },
  { name: "Descript", url: "https://www.descript.com", roles: ["mkt"], price: "Free plan", what: "Edit video and podcasts by editing the text transcript." },
  { name: "ElevenLabs", url: "https://elevenlabs.io", roles: ["mkt"], price: "Free plan", what: "Realistic AI voiceovers in many languages." },
  { name: "Grammarly", url: "https://www.grammarly.com", roles: ["mkt", "sales", "all"], price: "Free plan", what: "Fixes grammar and tone in emails, posts and documents." },

  // Sales
  { name: "HubSpot CRM", url: "https://www.hubspot.com/products/crm", roles: ["sales", "mkt"], price: "Free plan", what: "Free CRM with AI help for emails, notes and prospect research." },
  { name: "Apollo.io", url: "https://www.apollo.io", roles: ["sales"], price: "Free plan", what: "Find prospects and contacts, and write outreach with AI." },
  { name: "tl;dv", url: "https://tldv.io", roles: ["sales", "mgmt"], price: "Free plan", what: "Records Zoom, Meet and Teams calls and writes call summaries." },
  { name: "Lavender", url: "https://www.lavender.ai", roles: ["sales"], price: "Free plan", what: "AI coach that scores and improves your sales emails." },
  { name: "Clay", url: "https://www.clay.com", roles: ["sales"], price: "Free plan", what: "Enrich lead lists with company data and personalize outreach." },
];

// ---------------------------------------------------------------- FREE COURSES
export const COURSES = [
  // Everyone / beginners
  { title: "Elements of AI", cert: "Free certificate", by: "University of Helsinki", url: "https://www.elementsofai.com", roles: ["all", "mgmt", "mkt", "sales"], level: "Beginner", what: "The classic free intro to what AI is and isn't. No math, no code." },
  { title: "AI For Everyone", cert: "Certificate (paid)", by: "DeepLearning.AI · Coursera", url: "https://www.coursera.org/learn/ai-for-everyone", roles: ["all", "mgmt"], level: "Beginner", what: "Andrew Ng explains AI for non-technical people. Free to audit." },
  { title: "Generative AI for Everyone", cert: "Certificate (paid)", by: "DeepLearning.AI · Coursera", url: "https://www.coursera.org/learn/generative-ai-for-everyone", roles: ["all", "mgmt", "mkt", "sales"], level: "Beginner", what: "How ChatGPT-style tools work and how to use them at work. Free to audit." },
  { title: "Introduction to Generative AI", cert: "Free badge", by: "Google Cloud Skills Boost", url: "https://www.cloudskillsboost.google/course_templates/536", roles: ["all", "mgmt"], level: "Beginner", what: "Short, free micro-course on generative AI basics from Google." },
  { title: "Anthropic Academy", cert: "Free certificate", by: "Anthropic", url: "https://www.anthropic.com/learn", roles: ["all", "dev"], level: "All levels", what: "Free courses on using Claude, prompting and building with the API." },
  { title: "Prompt Engineering Guide", by: "DAIR.AI", url: "https://www.promptingguide.ai", roles: ["all", "dev", "mkt"], level: "All levels", what: "Free, practical guide to writing better prompts." },
  { title: "Microsoft Learn: AI training", by: "Microsoft", url: "https://learn.microsoft.com/en-us/training/browse/?terms=generative%20ai", roles: ["all", "dev", "mgmt"], level: "All levels", what: "Free modules on Copilot, Azure AI and generative AI." },
  { title: "IBM SkillsBuild: AI", cert: "Free badge", by: "IBM", url: "https://skillsbuild.org/adult-learners/explore-learning/artificial-intelligence", roles: ["all"], level: "Beginner", what: "Free AI fundamentals courses with digital badges." },

  // Developers
  { title: "DeepLearning.AI Short Courses", by: "DeepLearning.AI", url: "https://www.deeplearning.ai/short-courses/", roles: ["dev"], level: "Intermediate", what: "1-2 hour hands-on courses: RAG, agents, MCP, fine-tuning and more." },
  { title: "Hugging Face Learn (LLM Course)", by: "Hugging Face", url: "https://huggingface.co/learn", roles: ["dev"], level: "Intermediate", what: "Free courses on LLMs, transformers, agents and diffusion." },
  { title: "Hugging Face Agents Course", cert: "Free certificate", by: "Hugging Face", url: "https://huggingface.co/learn/agents-course", roles: ["dev"], level: "Intermediate", what: "Build AI agents from scratch, with certificate." },
  { title: "Generative AI for Beginners", by: "Microsoft · GitHub", url: "https://github.com/microsoft/generative-ai-for-beginners", roles: ["dev"], level: "Beginner", what: "21 lessons on building generative AI apps." },
  { title: "AI Agents for Beginners", by: "Microsoft · GitHub", url: "https://github.com/microsoft/ai-agents-for-beginners", roles: ["dev"], level: "Beginner", what: "Lessons to start building AI agents." },
  { title: "Practical Deep Learning", by: "fast.ai", url: "https://course.fast.ai", roles: ["dev"], level: "Intermediate", what: "Top-rated free course for coders who want to train models." },
  { title: "Neural Networks: Zero to Hero", by: "Andrej Karpathy", url: "https://karpathy.ai/zero-to-hero.html", roles: ["dev"], level: "Advanced", what: "Build GPT from scratch, explained step by step in videos." },
  { title: "Machine Learning Crash Course", by: "Google", url: "https://developers.google.com/machine-learning/crash-course", roles: ["dev"], level: "Beginner", what: "Google's fast-paced intro to ML with exercises." },
  { title: "Anthropic Courses (GitHub)", by: "Anthropic", url: "https://github.com/anthropics/courses", roles: ["dev"], level: "Intermediate", what: "Notebooks on prompting, tool use and the Claude API." },
  { title: "OpenAI Cookbook", by: "OpenAI", url: "https://cookbook.openai.com", roles: ["dev"], level: "Intermediate", what: "Code examples and guides for building with LLM APIs." },
  { title: "Model Context Protocol docs", by: "MCP", url: "https://modelcontextprotocol.io", roles: ["dev"], level: "Intermediate", what: "Learn MCP, the standard for connecting AI to tools and data." },

  // Marketing
  { title: "HubSpot Academy: AI courses", cert: "Free certificate", by: "HubSpot", url: "https://academy.hubspot.com", roles: ["mkt", "sales"], level: "Beginner", what: "Free certifications on AI for marketing, content and sales." },
  { title: "Google Skillshop", cert: "Free certificate", by: "Google", url: "https://skillshop.withgoogle.com", roles: ["mkt"], level: "Beginner", what: "Free training on Google Ads, including AI-powered campaigns." },
  { title: "Semrush Academy", cert: "Free certificate", by: "Semrush", url: "https://www.semrush.com/academy/", roles: ["mkt"], level: "Beginner", what: "Free SEO and content marketing courses, including AI topics." },
  { title: "Meta Blueprint", by: "Meta", url: "https://www.facebook.com/business/learn", roles: ["mkt"], level: "Beginner", what: "Free training on Facebook and Instagram ads and AI tools." },

  // Sales
  { title: "Salesforce Trailhead: AI", cert: "Free badges", by: "Salesforce", url: "https://trailhead.salesforce.com", roles: ["sales", "mgmt"], level: "Beginner", what: "Free, gamified lessons on AI for CRM, sales and service." },
  { title: "AWS Skill Builder: Generative AI", by: "Amazon", url: "https://skillbuilder.aws", roles: ["mgmt", "dev"], level: "All levels", what: "Free generative AI learning plans, including for business leaders." },
  // Courses that give a certificate or badge
  { title: "Introduction to Artificial Intelligence", cert: "Free certificate", by: "Great Learning", url: "https://www.mygreatlearning.com/academy/learn-for-free/courses/introduction-to-artificial-intelligence", roles: ["all", "mgmt", "mkt", "sales"], level: "Beginner", what: "Short beginner course on what AI is and where it is used. Certificate on completion." },
  { title: "Generative AI for Beginners", cert: "Free certificate", by: "Great Learning", url: "https://www.mygreatlearning.com/academy/learn-for-free/courses/generative-ai-for-beginners", roles: ["all", "mgmt", "mkt", "sales"], level: "Beginner", what: "How generative AI works and how to use it day to day. Certificate on completion." },
  { title: "Prompt Engineering for ChatGPT", cert: "Free certificate", by: "Great Learning", url: "https://www.mygreatlearning.com/academy/learn-for-free/courses/prompt-engineering-for-chatgpt", roles: ["all", "mkt", "sales", "dev"], level: "Beginner", what: "Write better prompts and get reliable answers from AI assistants." },
  { title: "ChatGPT for Excel", cert: "Free certificate", by: "Great Learning", url: "https://www.mygreatlearning.com/academy/learn-for-free/courses/chatgpt-for-excel", roles: ["mgmt", "sales", "all"], level: "Beginner", what: "Use AI to write formulas, clean data and build reports in Excel." },
  { title: "ChatGPT for Marketing", cert: "Free certificate", by: "Great Learning", url: "https://www.mygreatlearning.com/academy/learn-for-free/courses/chatgpt-for-marketing", roles: ["mkt"], level: "Beginner", what: "Use AI for campaign ideas, copy, social posts and content plans." },
  { title: "AI for Marketing Analytics Essentials", cert: "Free certificate", by: "Great Learning", url: "https://www.mygreatlearning.com/academy/learn-for-free/courses/ai-for-marketing-analytics-essentials", roles: ["mkt", "mgmt"], level: "Beginner", what: "Use AI to analyse campaign data and customer behaviour." },
  { title: "Machine Learning with Python", cert: "Free certificate", by: "Great Learning", url: "https://www.mygreatlearning.com/academy/learn-for-free/courses/machine-learning-with-python", roles: ["dev"], level: "Intermediate", what: "Hands-on ML basics in Python: regression, classification and model evaluation." },
  { title: "More free AI courses", cert: "Free certificate", by: "Great Learning", url: "https://www.mygreatlearning.com/ai/free-courses", roles: ["all", "dev", "mgmt", "mkt", "sales"], level: "All levels", what: "Great Learning Academy catalogue: dozens of free AI courses with certificates." },
  { title: "AI Fluency: Framework & Foundations", cert: "Free certificate", by: "Anthropic Academy", url: "https://anthropic.skilljar.com/ai-fluency-framework-foundations", roles: ["all", "mgmt", "mkt", "sales"], level: "Beginner", what: "How to work with AI effectively, safely and responsibly at work." },
  { title: "Claude Code in Action", cert: "Free certificate", by: "Anthropic Academy", url: "https://anthropic.skilljar.com/claude-code-in-action", roles: ["dev"], level: "Intermediate", what: "Use an AI coding agent on real projects: context, tools, MCP and workflows." },
  { title: "Google AI Essentials", cert: "Certificate (paid)", by: "Google", url: "https://grow.google/ai-essentials/", roles: ["all", "mgmt", "mkt", "sales"], level: "Beginner", what: "Google's practical course on using AI at work. Certificate via Coursera (financial aid available)." },
  { title: "Career Essentials in Generative AI", cert: "Certificate (LinkedIn Learning)", by: "Microsoft · LinkedIn", url: "https://www.linkedin.com/learning/paths/career-essentials-in-generative-ai-by-microsoft-and-linkedin", roles: ["all", "mgmt", "mkt", "sales"], level: "Beginner", what: "Learning path on generative AI basics and responsible use. Certificate shows on your LinkedIn profile." },
  { title: "Azure AI Fundamentals (AI-900)", cert: "Industry certification (exam fee)", by: "Microsoft", url: "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/", roles: ["dev", "mgmt"], level: "Beginner", what: "Free study path for a recognised Microsoft certification. The exam itself costs a fee." },
  { title: "Microsoft Applied Skills", cert: "Free credential", by: "Microsoft", url: "https://learn.microsoft.com/en-us/credentials/applied-skills/", roles: ["dev"], level: "Intermediate", what: "Prove hands-on skills (e.g. building AI agents and apps on Azure) with a free lab-based assessment." },
  { title: "Generative AI Fundamentals", cert: "Free badge", by: "Databricks", url: "https://www.databricks.com/learn/training/generative-ai-fundamentals-accreditation", roles: ["dev", "mgmt"], level: "Beginner", what: "Short on-demand course on generative AI and LLMs in business, with a free accreditation badge." },
  { title: "Intro to Machine Learning", cert: "Free certificate", by: "Kaggle Learn", url: "https://www.kaggle.com/learn/intro-to-machine-learning", roles: ["dev"], level: "Beginner", what: "Hands-on ML in your browser in a few hours. Certificate of completion." },
  { title: "Machine Learning with Python", cert: "Free certificate", by: "freeCodeCamp", url: "https://www.freecodecamp.org/learn/machine-learning-with-python/", roles: ["dev"], level: "Intermediate", what: "Full ML curriculum with projects. Free certification when you complete the projects." },
];

// ---------------------------------------------------------------- PROMPTS
// Use [brackets] for the parts people should replace.
export const PROMPTS = [
  // Everyone
  { title: "Write a professional email", roles: ["all"], text: "Write a short, polite, professional email to [person/role] about [topic]. The goal is [what you want]. Keep it under 120 words and end with a clear next step." },
  { title: "Summarize a long document", roles: ["all", "mgmt"], text: "Summarize the text below for a busy reader. Give: 1) a 2-sentence summary, 2) the 5 most important points as bullets, 3) any deadlines, numbers or decisions.\n\n[paste text]" },
  { title: "Explain it simply", roles: ["all"], text: "Explain [concept] in simple words, as if to a smart colleague from a different department. Use one everyday example and keep it under 150 words." },
  { title: "Excel / Sheets formula", roles: ["all", "mgmt", "sales"], text: "I have a spreadsheet with columns [A: ..., B: ..., C: ...]. Write a formula that [what you want to calculate]. Explain how it works in one line." },

  // Developers
  { title: "Code review", roles: ["dev"], text: "Review this [language] code like a senior engineer. List bugs, security issues and readability problems in order of importance, and show the fixed code for the top issues.\n\n[paste code]" },
  { title: "Write unit tests", roles: ["dev"], text: "Write unit tests for the function below using [test framework]. Cover normal cases, edge cases and error cases. Use clear test names.\n\n[paste code]" },
  { title: "Explain legacy code", roles: ["dev"], text: "Explain what this code does, step by step, for a developer new to the project. Then point out anything risky or outdated.\n\n[paste code]" },
  { title: "Debug an error", roles: ["dev"], text: "I get this error: [paste error and stack trace]. Here is the related code: [paste code]. What is the most likely cause, and how do I fix it? Give the 3 most likely causes in order." },
  { title: "SQL from plain English", roles: ["dev", "mgmt"], text: "My tables are: [table names and columns]. Write a [PostgreSQL/MySQL/SQL Server] query that returns [what you need]. Add a short comment for each step." },

  // Management
  { title: "Meeting notes → actions", roles: ["mgmt"], text: "Turn these meeting notes into: 1) decisions made, 2) action items with owner and due date, 3) open questions. Use a table for the action items.\n\n[paste notes]" },
  { title: "Weekly status report", roles: ["mgmt"], text: "Write a weekly status report for [project] for senior leadership. Inputs: done this week [..], planned next week [..], risks [..]. Use RAG status (Red/Amber/Green) and keep it to one page." },
  { title: "Decision memo", roles: ["mgmt"], text: "Help me write a one-page decision memo. Decision: [what]. Options: [A, B, C]. For each option give pros, cons, cost and risk, then recommend one with reasoning." },
  { title: "Prepare a 1:1", roles: ["mgmt"], text: "I have a 1:1 with [role] who is working on [projects] and recently [context]. Suggest 6 thoughtful questions covering wellbeing, progress, blockers and growth." },
  { title: "Find risks in a plan", roles: ["mgmt"], text: "Act as a critical reviewer. Here is our plan: [paste plan]. List the 7 biggest risks, how likely and how serious each is, and one way to reduce each." },

  // Marketing
  { title: "LinkedIn post", roles: ["mkt", "sales"], text: "Write a LinkedIn post announcing [news] for [audience]. Start with a strong first line, keep it under 150 words, use short paragraphs, and end with a question to drive comments. Give 3 versions." },
  { title: "Campaign ideas", roles: ["mkt"], text: "Give me 10 creative campaign ideas to promote [product/service] to [target audience] on [channels]. For each: a name, the hook, and one example post." },
  { title: "SEO blog outline", roles: ["mkt"], text: "Create an SEO-friendly blog outline for the keyword \"[keyword]\". Include a title, meta description (155 characters), H2/H3 headings, and the questions people also ask." },
  { title: "Ad copy variations", roles: ["mkt"], text: "Write 5 Google Ads headline + description pairs for [product]. Headlines max 30 characters, descriptions max 90. Focus on [benefit] and include a call to action." },
  { title: "Customer persona", roles: ["mkt", "sales"], text: "Create a detailed buyer persona for [product] targeting [industry/role]. Include goals, pain points, objections, where they get information, and the message that would convince them." },

  // Sales
  { title: "Personalized cold email", roles: ["sales"], text: "Write a short cold email to [name], [role] at [company]. They likely care about [pain point]. We offer [solution] that helped [similar customer] achieve [result]. Under 100 words, no hype, one clear ask." },
  { title: "Handle an objection", roles: ["sales"], text: "A prospect said: \"[objection, e.g. it's too expensive]\". Give me 3 ways to respond that are honest, empathetic and move the conversation forward." },
  { title: "Call preparation", roles: ["sales"], text: "I have a discovery call with [company] ([industry], [size]). Give me: a quick company summary to research, 5 likely challenges, and 8 smart discovery questions." },
  { title: "Follow-up after a call", roles: ["sales"], text: "Write a follow-up email after my call with [name]. We discussed [points]. Next steps: [steps]. Keep it friendly, under 120 words, and confirm the next meeting." },
  { title: "Proposal summary", roles: ["sales", "mgmt"], text: "Write a one-paragraph executive summary for a proposal to [client]. Their problem: [..]. Our solution: [..]. Expected results: [..]. Make it clear and confident." },
];

// ---------------------------------------------------------------- AI LEADERBOARDS
export const BENCHMARKS = [
  { name: "Artificial Analysis", url: "https://artificialanalysis.ai/leaderboards/models", measures: "Independent ranking of all major models on intelligence, coding, speed and price.", good: "Best overall view. Great for choosing a model on quality vs cost." },
  { name: "LMArena", url: "https://lmarena.ai/leaderboard", measures: "Millions of people vote on which of two anonymous answers is better.", good: "Which model people actually prefer for chat, writing and vision." },
  { name: "SWE-bench", url: "https://www.swebench.com", measures: "Can an AI fix real GitHub issues in real Python projects?", good: "The classic coding-agent test. Note: its public leaderboard updates slowly." },
  { name: "Terminal-Bench", url: "https://www.tbench.ai/leaderboard", measures: "How well AI agents complete real tasks in a terminal.", good: "Comparing coding agents like Claude Code, Codex and OpenCode." },
  { name: "Aider Polyglot", url: "https://aider.chat/docs/leaderboards/", measures: "Coding exercises in C++, Go, Java, JavaScript, Python and Rust.", good: "Multi-language code editing quality, with cost per run." },
  { name: "LiveBench", url: "https://livebench.ai", measures: "Fresh questions every month (math, coding, reasoning) so models can't memorize them.", good: "A contamination-free general score." },
  { name: "ARC-AGI", url: "https://arcprize.org/leaderboard", measures: "Visual puzzles that are easy for humans but hard for AI.", good: "Tracking progress toward general reasoning." },
  { name: "Humanity's Last Exam", url: "https://lastexam.ai", measures: "Expert-level questions across 100+ subjects.", good: "Where the frontier of AI knowledge is today." },
  { name: "OpenRouter Rankings", url: "https://openrouter.ai/rankings", measures: "Which models developers actually use most, by token volume.", good: "Real-world popularity and adoption trends." },
  { name: "Epoch AI Benchmarks", url: "https://epoch.ai/benchmarks", measures: "Research group tracking model results across many benchmarks over time.", good: "Trends and long-term progress, for leaders and strategy." },
];

// Keywords that decide which live news is relevant for each role
export const ROLE_NEWS = {
  dev: /\b(api|sdk|open[- ]?source|github|code|coding|developer|agent|agents|mcp|framework|library|python|benchmark|inference|gpu|model|weights|release|cli|ide|copilot|cursor)\b/i,
  mgmt: /\b(enterprise|business|strategy|funding|raises|regulat\w*|policy|cost|pricing|adoption|productivity|workforce|jobs|ceo|governance|security|compliance|partnership|revenue|investment|law|risk)\b/i,
  mkt: /\b(marketing|content|brand|image|images|video|creative|ads?|advertis\w*|social|seo|design|campaign|voice|music|search|youtube|instagram|tiktok|creator|canva|adobe)\b/i,
  sales: /\b(sales|customer|customers|crm|salesforce|hubspot|revenue|deal|buyer|enterprise|support|chatbot|pricing|commerce|shopping|agent|agents|assistant)\b/i,
};
