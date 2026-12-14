"use client";
import { useState } from "react";
import { COURSES } from "@/lib/content";
import { useHub, useSection } from "@/components/HubProvider";
import { CourseCard, Pills } from "@/components/cards";
import { forRole } from "@/components/util";

const LEVELS = [["All", "All levels"], ["Certificate", "🎓 With certificate"], ["Beginner", "Beginner"], ["Intermediate", "Intermediate"], ["Advanced", "Advanced"]];

export default function Learn() {
  const { role, roleName } = useHub();
  const [level, setLevel] = useState("All");
  const [q, setQ] = useState("");
  if (!useSection("learn")) return null;
  let list = q ? COURSES.filter((c) => `${c.title} ${c.by} ${c.what}`.toLowerCase().includes(q.toLowerCase())) : forRole(COURSES, role);
  if (level === "Certificate") list = list.filter((c) => c.cert).sort((x, y) => /^free/i.test(y.cert) - /^free/i.test(x.cert));
  else if (level !== "All") list = list.filter((c) => c.level === level);
  return (
    <div className="wrap">
      <div className="page-h"><h1>Free AI Courses</h1><p>The best free courses for <b>{roleName}</b>, from beginner to advanced. Tap <b>🎓 With certificate</b> to see only courses that give you a certificate or badge.</p></div>
      <div className="toolbar"><Pills options={LEVELS} value={level} onChange={setLevel} /><input className="search" placeholder="Search courses…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="grid g3">{list.length ? list.map((c) => <CourseCard key={c.url} c={c} />) : <p className="empty">No courses match.</p>}</div>
    </div>
  );
}
