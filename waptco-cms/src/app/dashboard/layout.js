"use client";

import Navbar from "@/components/layout/Navbar";
import SideMenu from "@/components/layout/SideMenu";
import RequireAuth from "@/components/auth/RequireAuth";

export default function DashboardLayout({ children }) {
  return (
    <div className="app">
      <SideMenu />
      <div className="main">
        <Navbar />
        <main className="content">
          <RequireAuth>{children}</RequireAuth>
        </main>
      </div>
    </div>
  );
}
