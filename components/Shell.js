"use client";
import { useEffect } from "react";
import HubProvider, { useHub } from "./HubProvider";
import Header, { Footer } from "./Header";
import AuthModal from "./AuthModal";
import Drawer from "./Drawer";

function Overlays() {
  const { message, setAuthMode, setDrawerId } = useHub();
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") { setAuthMode(null); setDrawerId(null); } };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [setAuthMode, setDrawerId]);
  return <>
    <AuthModal />
    <Drawer />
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
