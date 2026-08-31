import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/map", label: "Explore map" },
  { to: "/releases", label: "Releases" },
  { to: "/about", label: "About" },
];

export default function NavBar() {
  return (
    <header className="z-20 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-2 shadow-sm">
      <NavLink to="/" className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-brand-500 text-white">
          {/* simple barn/leaf glyph */}
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
            <path d="M12 2 3 7v13h6v-6h6v6h6V7z" />
          </svg>
        </span>
        <span className="text-lg font-semibold tracking-tight text-ink">
          Global Farm Map
        </span>
      </NavLink>
      <nav className="flex items-center gap-1 text-sm">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              `rounded-md px-3 py-1.5 font-medium transition-colors ${
                isActive ? "bg-brand-50 text-brand-700" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
