"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase";
export default function LogoutButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <>
      <button
        className="text-button"
        onClick={async () => {
          const { error } = await browserClient().auth.signOut();
          if (error) {
            setError("Could not sign out. Please retry.");
            return;
          }
          router.push("/");
          router.refresh();
        }}
      >
        Sign out
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
