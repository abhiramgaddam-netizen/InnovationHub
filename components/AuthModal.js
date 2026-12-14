"use client";
// Sign in / create account / forgot password / new password. No codes: email + password.
import { useEffect, useState } from "react";
import { ROLES } from "@/lib/content";
import { useHub } from "./HubProvider";
import { Chips } from "./cards";
import { SECTION_LIST } from "./util";

const AUTH = {
  signin: { title: "Sign in", lead: "Use your work email and password.", btn: "Sign in", pw: "Password" },
  signup: { title: "Create your account", lead: "Set a password, pick your role and choose what you want to see. The hub is set up for you right away.", btn: "Create account", pw: "Password (at least 8 characters)" },
  forgot: { title: "Reset your password", lead: "Enter your work email and we'll send you a link to set a new password.", btn: "Send reset link" },
  reset: { title: "Choose a new password", lead: "Enter a new password for your account.", btn: "Save new password", pw: "New password (at least 8 characters)" },
};

export default function AuthModal() {
  const { authMode: mode, setAuthMode, cfg, role, sb, api, toast } = useHub();
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setErr(""); setOk(""); }, [mode]);
  if (!mode) return null;
  const a = AUTH[mode];
  const close = () => setAuthMode(null);

  async function submit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = String(fd.get("email") || "").trim().toLowerCase(), pw = String(fd.get("password") || "");
    const name = String(fd.get("name") || "").trim();
    setErr(""); setOk("");
    if (mode !== "reset") {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setErr("Please enter your work email address.");
      if (cfg.domains.length && !cfg.domains.some((d) => email.endsWith("@" + d))) return setErr(`Please use your ${cfg.domains.map((d) => "@" + d).join(" or ")} email.`);
    }
    if (mode === "signin" && !pw) return setErr("Please enter your password.");
    if (mode === "signup" && !name) return setErr("Please enter your name.");
    if (mode === "signup" || mode === "reset") {
      if (pw.length < 8) return setErr("Your password needs at least 8 characters.");
      if (pw !== fd.get("password2")) return setErr("The two passwords don't match.");
    }
    setBusy(true);
    try {
      const auth = sb.current.auth;
      if (mode === "signin") {
        const { error } = await auth.signInWithPassword({ email, password: pw });
        if (error) return setErr(/invalid/i.test(error.message) ? 'Wrong email or password. Use "Forgot password?" if you need a new one.' : error.message);
        close();
        toast("Signed in ✓");
      } else if (mode === "signup") {
        // the hub server creates the account (no email or code), then we sign straight in
        const shown = fd.getAll("sections");
        await api("/api/signup", { method: "POST", body: { email, password: pw, name, dept: fd.get("dept"), role: fd.get("role") || "all", interests: fd.getAll("interests"), hiddenSections: SECTION_LIST.map(([id]) => id).filter((id) => !shown.includes(id)) } });
        const { error } = await auth.signInWithPassword({ email, password: pw });
        if (error) return setAuthMode("signin");
        close();
        toast("Account created. Welcome! ✨");
      } else if (mode === "forgot") {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/" });
        if (error) return setErr(/rate|second/i.test(error.message) ? "Too many emails requested. Please wait a while and try again." : error.message);
        setOk(`If an account exists for ${email}, a link to set a new password is on its way. Check spam too.`);
      } else {
        const { error } = await auth.updateUser({ password: pw });
        if (error) return setErr(/different/i.test(error.message) ? "Please choose a password you haven't used before." : error.message);
        close();
        toast("Password saved ✓");
      }
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }

  return (
    <div className="modal">
      <form className="modal-card login-card" onSubmit={submit} noValidate>
        <button type="button" className="icon-btn close" onClick={close} title="Close">✕</button>
        {(mode === "signin" || mode === "signup") && (
          <div className="auth-tabs">
            <button type="button" className={mode === "signin" ? "on" : ""} onClick={() => setAuthMode("signin")}>Sign in</button>
            <button type="button" className={mode === "signup" ? "on" : ""} onClick={() => setAuthMode("signup")}>Create account</button>
          </div>
        )}
        <h2>{a.title}</h2>
        <p className="muted">{a.lead}</p>
        {mode === "signup" && <label>Your name <input name="name" maxLength={60} autoComplete="name" autoFocus /></label>}
        {mode !== "reset" && <label>Work email <input name="email" type="email" autoComplete="email" placeholder="firstname_lastname@tecnics.com" autoFocus={mode !== "signup"} /></label>}
        {mode !== "forgot" && <label><span>{a.pw}</span><input key={mode} name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} /></label>}
        {(mode === "signup" || mode === "reset") && <label>Confirm password <input name="password2" type="password" autoComplete="new-password" /></label>}
        {mode === "signin" && <button type="button" className="link" onClick={() => setAuthMode("forgot")}>Forgot password?</button>}
        {mode === "signup" && (
          <div className="auth-more">
            <label><span>Department <span className="opt">(optional)</span></span><input name="dept" maxLength={60} placeholder="e.g. Cloud Services" /></label>
            <div className="lbl">I work in</div>
            <Chips type="radio" name="role" options={ROLES.map((r) => [r.id, `${r.icon} ${r.label}`])} checked={(v) => v === role} />
            <div className="lbl">I&apos;m interested in <span className="opt">(optional)</span></div>
            <Chips type="checkbox" name="interests" options={cfg.interests.map((i) => [i, i[0].toUpperCase() + i.slice(1)])} checked={() => false} />
            <div className="lbl">Show me <span className="opt">(untick what you don&apos;t need; change it later from your profile)</span></div>
            <Chips type="checkbox" name="sections" options={SECTION_LIST} checked={() => true} />
          </div>
        )}
        {mode === "forgot" && <button type="button" className="link" onClick={() => setAuthMode("signin")}>← Back to sign in</button>}
        {err && <p className="login-err">{err}</p>}
        {ok && <p className="login-ok">{ok}</p>}
        <div className="modal-actions"><button className="btn primary" type="submit" disabled={busy}>{a.btn}</button></div>
      </form>
    </div>
  );
}
