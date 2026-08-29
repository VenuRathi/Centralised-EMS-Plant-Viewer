import { useEffect, useMemo, useState } from "react";
import { APP_META } from "../appMeta";
import { Header } from "../../components/layout/Header";
import { Sidebar } from "../../components/layout/Sidebar";
import { DashboardPage } from "../../pages/DashboardPage";
import { HelpPage } from "../../pages/HelpPage";
import { usePlantLanLines } from "../../hooks/useMetersData";
import type { PageKey } from "../../types/energy";

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [page, setPage] = useState<PageKey>("dashboard");
  const [selectedLineId, setSelectedLineId] = useState("");
  const [selectedMeterId, setSelectedMeterId] = useState("");
  const { data: lines = [] } = usePlantLanLines();
  const activeLines = useMemo(() => lines.filter((line) => line.enabled && line.configured), [lines]);

  useEffect(() => {
    if (activeLines.length === 0) {
      return;
    }
    if (!selectedLineId || !activeLines.some((line) => line.id === selectedLineId)) {
      setSelectedLineId(activeLines[0].id);
      setSelectedMeterId("");
    }
  }, [activeLines, selectedLineId]);

  const pageTitle = useMemo(() => {
    if (page === "dashboard") return "Live View";
    return "Help & Guide";
  }, [page]);

  return (
    <div className="app-shell">
      <Sidebar
        activePage={page}
        open={sidebarOpen}
        onNavigate={(nextPage) => {
          setPage(nextPage);
          setSidebarOpen(false);
        }}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="app-shell__main">
        <Header
          pageTitle={pageTitle}
          systemName={APP_META.systemName}
          version={APP_META.version}
          deploymentMode={APP_META.deploymentMode}
          onMenuClick={() => setSidebarOpen((value) => !value)}
        />
        <main className="app-shell__content">
          {page === "dashboard" ? (
            <DashboardPage
              lines={lines}
              selectedLineId={selectedLineId}
              onSelectLine={(lineId) => {
                setSelectedLineId(lineId);
                setSelectedMeterId("");
              }}
              selectedMeterId={selectedMeterId}
              onSelectMeter={setSelectedMeterId}
            />
          ) : null}
          {page === "help" ? <HelpPage /> : null}
        </main>
      </div>
    </div>
  );
}
