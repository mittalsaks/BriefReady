"use client";
import Script from "next/script";
import { useRef } from "react";
const id = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export default function GoogleButton({ onSignIn }: { onSignIn: (email: string, credential: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  if (!id) return null;
  return <>
    <Script src="https://accounts.google.com/gsi/client" onReady={() => {
      const g = (window as any).google.accounts.id;
      g.initialize({ client_id: id, callback: ({ credential }: { credential: string }) => {
        const payload = JSON.parse(atob(credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        onSignIn(payload.email, credential);
      } });
      g.renderButton(box.current, { theme: "filled_black", text: "signin_with" });
    }} />
    <div ref={box} />
  </>;
}
