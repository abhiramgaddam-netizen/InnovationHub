"use client";
import { PROMPTS } from "@/lib/content";
import { useHub, useSection } from "@/components/HubProvider";
import { PromptCard } from "@/components/cards";
import { forRole } from "@/components/util";

export default function Prompts() {
  const { role, roleName } = useHub();
  if (!useSection("prompts")) return null;
  return (
    <div className="wrap">
      <div className="page-h"><h1>Prompt Library</h1><p>Copy, replace the <mark>[brackets]</mark>, and paste into ChatGPT, Claude, Gemini or Copilot. Picked for <b>{roleName}</b>.</p></div>
      <div className="grid g2">{forRole(PROMPTS, role).map((p) => <PromptCard key={p.title} p={p} />)}</div>
    </div>
  );
}
