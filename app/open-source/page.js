"use client";
import { useState } from "react";
import { useHub, useSection } from "@/components/HubProvider";
import { OssCard, Pills } from "@/components/cards";

export default function OpenSource() {
  const { oss } = useHub();
  const [group, setGroup] = useState("All");
  const [q, setQ] = useState("");
  if (!useSection("oss")) return null;
  let list = group === "All" ? oss : oss.filter((p) => p.group === group);
  if (q) list = list.filter((p) => `${p.repo} ${p.use} ${p.about || ""} ${p.group}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="wrap">
      <div className="page-h"><h1>Open-source AI to build with</h1><p>Proven, free projects your team can self-host or build on, from ready-made AI chat apps to agent frameworks. Stars and activity update live from GitHub.</p></div>
      <div className="toolbar">
        <Pills options={["All", ...new Set(oss.map((p) => p.group))].map((g) => [g, g])} value={group} onChange={setGroup} />
        <input className="search" placeholder="Search projects…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="grid g3">{list.length ? list.map((p) => <OssCard key={p.repo} p={p} />) : <p className="empty">{oss.length ? "No projects match." : "Loading projects…"}</p>}</div>
    </div>
  );
}
