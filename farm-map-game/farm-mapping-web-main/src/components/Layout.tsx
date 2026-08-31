import { Outlet, useLocation } from "react-router-dom";
import NavBar from "./NavBar";

export default function Layout() {
  const { pathname } = useLocation();
  const isMap = pathname.startsWith("/map");
  return (
    <div className="flex h-screen flex-col">
      <NavBar />
      <main className={`min-h-0 flex-1 ${isMap ? "overflow-hidden" : "overflow-y-auto"}`}>
        <Outlet />
      </main>
    </div>
  );
}
