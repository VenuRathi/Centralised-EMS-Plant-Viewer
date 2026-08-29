import { Activity, HelpCircle, ServerCog, Zap } from "lucide-react";
import { APP_META } from "../../app/appMeta";
import type { PageKey } from "../../types/energy";

const navItems: Array<{ key: PageKey; label: string; Icon: typeof Activity }> = [
  { key: "dashboard", label: "Live View", Icon: Activity },
  { key: "help", label: "Help & Guide", Icon: HelpCircle },
];

type SidebarProps = {
  activePage: PageKey;
  open: boolean;
  onNavigate: (page: PageKey) => void;
  onClose: () => void;
};

export function Sidebar({ activePage, open, onNavigate, onClose }: SidebarProps) {
  return (
    <>
      <button
        type="button"
        className={`sidebar-backdrop ${open ? "sidebar-backdrop--visible" : ""}`}
        onClick={onClose}
        aria-label="Close sidebar"
      />
      <aside className={`sidebar ${open ? "sidebar--open" : ""}`}>
        <div className="sidebar__brand">
          <div className="sidebar__badge" aria-hidden="true">
            <Zap size={20} strokeWidth={2.4} />
          </div>
          <div>
            <p className="sidebar__eyebrow">{APP_META.systemName}</p>
            <h1 className="sidebar__title">{APP_META.productName}</h1>
            <p className="sidebar__meta">{APP_META.version}</p>
          </div>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              type="button"
              key={item.label}
              className={`sidebar__link ${activePage === item.key ? "sidebar__link--active" : ""}`}
              onClick={() => onNavigate(item.key)}
            >
              <span className="sidebar__link-icon" aria-hidden="true">
                <item.Icon size={18} strokeWidth={2.2} />
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <section className="sidebar__status">
          <p className="sidebar__status-label">Central Mode</p>
          <div className="sidebar__status-pill status-pill--online">
            <ServerCog size={15} aria-hidden="true" />
            Read-only view
          </div>
          <p className="sidebar__status-note">Meter setup and polling remain on the respective line PCs.</p>
        </section>
      </aside>
    </>
  );
}
