"use client";
import { ROLES } from "@/lib/content";
import { useHub } from "@/components/HubProvider";
import { Chips } from "@/components/cards";
import { hue, initials, ROLE_LABEL, SECTION_LIST } from "@/components/util";

export default function Profile() {
  const { me, setMe, cfg, role, saveRole, api, sb, toast, signOut, setAuthMode, authReady } = useHub();

  async function save(e) {
    e.preventDefault();
    const fd = new FormData(e.target), shown = fd.getAll("sections");
    try {
      const person = await api("/api/me", { method: "PUT", body: { name: fd.get("name"), dept: fd.get("dept"), role: fd.get("role") || "all", interests: fd.getAll("interests"), hiddenSections: SECTION_LIST.map(([id]) => id).filter((id) => !shown.includes(id)) } });
      setMe(person);
      saveRole(person.role);
      toast("Saved. Your hub is now personalized ✨");
    } catch (err) { toast(err.message, 6000); }
  }
  async function password(e) {
    e.preventDefault();
    const f = e.target;
    if (f.password.value.length < 8) return toast("Your password needs at least 8 characters.", 4000);
    if (f.password.value !== f.password2.value) return toast("The two passwords don't match.", 4000);
    const { error } = await sb.current.auth.updateUser({ password: f.password.value });
    if (error) return toast(/different/i.test(error.message) ? "Please choose a password you haven't used before." : error.message, 6000);
    f.reset();
    toast("Password updated ✓");
  }

  return (
    <div className="wrap narrow">
      <div className="page-h"><h1>👤 My profile & settings</h1><p>Your role, interests and the sections you see. Changes apply right away.</p></div>
      {authReady && !me && <div className="callout" id="pfOut"><p><b>Sign in</b> to see your profile and settings.</p><button className="btn primary" onClick={() => setAuthMode("signin")}>Sign in</button></div>}
      {me?.loading && <div className="loading"><div className="spinner" />Loading your profile…</div>}
      {me && !me.onboarded && <div className="callout" id="pfWelcome"><p><b>Welcome!</b> Pick your role and the sections you want, then click <b>Save changes</b>. The hub is then set up for you.</p></div>}
      {me && !me.loading && <div className="pf-layout">
        <form className="box pf-form" key={me.id} onSubmit={save} autoComplete="off">
          <h3>About you</h3>
          <div className="two">
            <label>Your name <input name="name" maxLength={60} required defaultValue={me.name} /></label>
            <label><span>Department <span className="opt">(optional)</span></span><input name="dept" maxLength={60} placeholder="e.g. Cloud Services" defaultValue={me.dept || ""} /></label>
          </div>
          <div className="lbl">I work in</div>
          <Chips type="radio" name="role" options={ROLES.map((r) => [r.id, `${r.icon} ${r.label}`])} checked={(v) => v === (me.onboarded ? me.role : role)} />
          <div className="lbl">I&apos;m interested in</div>
          <Chips type="checkbox" name="interests" options={cfg.interests.map((i) => [i, i[0].toUpperCase() + i.slice(1)])} checked={(v) => me.interests.includes(v)} />
          <div className="lbl">Show me <span className="opt">(untick what you don&apos;t need; it disappears from the menu and Home)</span></div>
          <Chips type="checkbox" name="sections" options={SECTION_LIST} checked={(v) => !(me.hiddenSections || []).includes(v)} />
          <div className="row-btns"><button className="btn primary" type="submit">Save changes</button></div>
        </form>
        <div className="pf-side">
          <div className="box pf-form">
            <h3>Account</h3>
            <div className="pf-who"><span className="avatar-btn" style={{ "--h": hue(me.email) }}>{initials(me.name)}</span><div><b>{me.name}</b><span>{me.email}</span></div></div>
            <p className="fine">{ROLE_LABEL[me.role] || "Everyone"}{me.dept ? " · " + me.dept : ""}{me.since ? " · member since " + new Date(me.since).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : ""}</p>
            <button className="btn ghost" onClick={signOut}>↪ Sign out</button>
          </div>
          <form className="box pf-form" onSubmit={password} autoComplete="off">
            <h3>Change password</h3>
            <label>New password <input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
            <label>Confirm new password <input name="password2" type="password" minLength={8} autoComplete="new-password" required /></label>
            <div className="row-btns"><button className="btn primary" type="submit">Update password</button></div>
          </form>
        </div>
      </div>}
    </div>
  );
}
