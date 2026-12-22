"use client";
import React from "react";
import { usePathname } from "next/navigation";
import SideBar from "./SideBar/SideBar.jsx";
import "../app.css";

export default function AppShell({ children }) {
  const pathname = usePathname();
  const activePage = pathname === "/rated" ? "rated" : "movies";

  return (
    <main style={{ minHeight: "2782px", maxWidth: "1440px" }}>
      <div className={`App ${activePage}`}>
        <SideBar />
        {children}
      </div>
    </main>
  );
}
