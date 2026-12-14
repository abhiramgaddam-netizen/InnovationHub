"use client";
import { useEffect } from "react";
import HubProvider, { useHub } from "./HubProvider";
import Header, { Footer } from "./Header";
import AuthModal from "./AuthModal";
import Drawer from "./Drawer";
import Inbox from "./Inbox";
import ShareCourse from "./ShareCourse";

function Overlays() {
  const { message, setAuthMode, setDrawerId, setInboxTab, setSharing } = useHub();
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") { setAuthMode(null); setDrawerId(null); setInboxTab(null); setSharing(null); } };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [setAuthMode, setDrawerId, setInboxTab, setSharing]);
  return <>
    <AuthModal />
    <Drawer />
    <Inbox />
    <ShareCourse />
    {message && <div className="toast">{message}</div>}
  </>;
}

export default function Shell({ children }) {
  return (
    <HubProvider>
      <Header />
      <main><section className="page active">{children}</section></main>
      <Footer />
      <Overlays />
    </HubProvider>
  );
}
