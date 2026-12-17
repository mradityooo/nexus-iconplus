"use client";

import { useEffect } from "react";

export default function ThemeInitializer() {
  useEffect(() => {
    try {
      document.documentElement.classList.toggle(
        "dark",
        localStorage.getItem("nexus-theme") === "dark"
      );
    } catch {
      // Abaikan jika localStorage tidak tersedia.
    }
  }, []);

  return null;
}
