import { Clock3 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AttentionQueue } from "../components/dashboard/AttentionQueue";
import { EnergyChart } from "../components/dashboard/EnergyChart";
import { EnergyHistoryPanel } from "../components/dashboard/EnergyHistoryPanel";
import { LatestReadingsTable } from "../components/dashboard/LatestReadingsTable";
import { MeterInventoryTable } from "../components/dashboard/MeterInventoryTable";
import { MeterCard } from "../components/dashboard/MeterCard";
import { MeterSelector } from "../components/dashboard/MeterSelector";
import { MetricStrip } from "../components/dashboard/MetricStrip";
import { ParameterExplorer } from "../components/dashboard/ParameterExplorer";
import { useDashboardData } from "../hooks/useDashboardData";
import { useHourlyEnergyHistory } from "../hooks/useHourlyEnergyHistory";
import { formatTimestamp } from "../lib/formatters";
import { ENERGY_PARAMETER_KEYS, sortParametersByEnergyPriority } from "../lib/energyParameters";
import type { MeterRecord, PlantLanLine } from "../types/energy";

const TREND_RANGES = [
  { label: "Live", hours: undefined },
  { label: "24h", hours: 24 },
  { label: "7d", hours: 168 },
  { label: "30d", hours: 720 },
  { label: "90d", hours: 2160 },
];

type DashboardPageProps = {
  lines: PlantLanLine[];
  selectedLineId: string;
  onSelectLine: (lineId: string) => void;
  selectedMeterId: string;
  onSelectMeter: (meterId: string) => void;
};

export function DashboardPage({ lines, selectedLineId, onSelectLine, selectedMeterId, onSelectMeter }: DashboardPageProps) {
  const [trendParameterKey, setTrendParameterKey] = useState<string>(ENERGY_PARAMETER_KEYS[0]);
  const [trendHours, setTrendHours] = useState<number | undefined>(undefined);
  const [readingTab, setReadingTab] = useState<"latest" | "history" | "parameters">("latest");
  const { data, isLoading, isError, error, refetch } = useDashboardData(selectedLineId, selectedMeterId, trendParameterKey, trendHours);
  const hourlyEnergyHistory = useHourlyEnergyHistory(
    selectedLineId,
    selectedMeterId === "ALL" ? "" : selectedMeterId,
    72,
    selectedMeterId !== "ALL",
  );
  useEffect(() => {
    setReadingTab("latest");
  }, [selectedLineId, selectedMeterId]);

  useEffect(() => {
    if (!data?.meters.length) return;
    const selectedMeterExists = selectedMeterId === "ALL" || data.meters.some((meter) => meter.meter_id === selectedMeterId);
    if (!selectedMeterId || !selectedMeterExists) {
      onSelectMeter(data.meters[0].meter_id);
    }
  }, [data?.meters, onSelectMeter, selectedMeterId]);

  const meterTone = (meter: MeterRecord | null | undefined) => {
    if (!meter?.enabled) return "offline";
    if (meter.status === "online" && meter.data_quality === "live") return "online";
    if (meter.status === "offline") return "offline";
    return "warning";
  };

  const selectedTrendLabel = useMemo(
    () => data?.trendParameter?.label ?? "Active Power Total",
    [data?.trendParameter?.label],
  );
  const trendParameters = useMemo(
    () => sortParametersByEnergyPriority(data?.parameterCatalog ?? []),
    [data?.parameterCatalog],
  );

  const availableLines = lines.filter((line) => line.enabled && line.configured);

  if (availableLines.length === 0) {
    return (
      <div className="page-state page-state--error">
        <h3>No Plant LAN lines configured</h3>
        <p>Add the local PC URL for Stratapore, OSP, or another line in <code>config/plant_lan_config.json</code>, then enable the line.</p>
      </div>
    );
  }

  if (!selectedLineId || !availableLines.some((line) => line.id === selectedLineId) || isLoading) {
    return <div className="page-state">Loading dashboard data...</div>;
  }

  if (isError || !data) {
    const message = error instanceof Error ? error.message : "Unable to load dashboard data.";
    return (
      <div className="page-state page-state--error">
        <h3>Dashboard unavailable</h3>
        <p>{message}</p>
        <button type="button" className="ghost-button" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  }

  const selectedMeter = data.selectedMeter ?? data.meters[0];
  const isAllMetersView = selectedMeterId === "ALL" || selectedMeter?.meter_id === "ALL";
  const noReadingsYet = !isAllMetersView && (!selectedMeter?.has_readings || (data.latestReadings?.length ?? 0) === 0);
  const selectedStatusTone = meterTone(selectedMeter);
  const plantStatusTone = data.summary.offlineMeters > 0 ? "offline" : data.summary.warningMeters > 0 ? "warning" : "online";
  const statusTone = isAllMetersView ? plantStatusTone : selectedStatusTone;
  const latestUpdateText = formatTimestamp(selectedMeter?.last_update ?? "");
  const totalAlerts = data.activeAlerts.length;
  const selectedMeterAlerts = isAllMetersView
    ? totalAlerts
    : data.activeAlerts.filter((alert) => alert.meterId === selectedMeter?.meter_id).length;

  if (!selectedMeter) {
    return (
      <div className="page-state page-state--error">
        <h3>No meters available</h3>
        <p>The selected line is reachable but has no enabled meters.</p>
      </div>
    );
  }

  const attentionPanel = (
    <section className={`panel dashboard__attention-panel ${isAllMetersView ? "dashboard__attention-panel--plant" : "dashboard__attention-panel--selected"}`}>
      <div className="section-heading"><div><p className="section-label">{isAllMetersView ? "Plant attention" : "Meter attention"}</p><h4>{isAllMetersView ? "What needs action across the plant" : "What needs action on this meter"}</h4></div><strong className="dashboard__alert-count">{isAllMetersView ? totalAlerts : selectedMeterAlerts}</strong></div>
      <AttentionQueue alerts={data.activeAlerts} meters={data.meters} systemMeters={[]} meterId={isAllMetersView ? undefined : selectedMeter.meter_id} />
    </section>
  );

  const meterOverview = (
    <section className="panel dashboard__meter-overview">
      <div className="section-heading"><div><p className="section-label">Meter overview</p><h4>Energy status by meter</h4></div><span className="table-subtle">Select a card to inspect</span></div>
      <div className="dashboard__cards">
        {data.meters.map((meter) => <MeterCard key={meter.meter_id} meter={meter} active={meter.meter_id === selectedMeter?.meter_id} alertCount={data.activeAlerts.filter((alert) => alert.meterId === meter.meter_id).length} onClick={onSelectMeter} />)}
      </div>
      <details className="engineering-inventory"><summary>Meter inventory view</summary><MeterInventoryTable meters={data.meters} alerts={data.activeAlerts} selectedMeterId={selectedMeterId} onSelect={onSelectMeter} /></details>
    </section>
  );

  const selectedMeterFaceplate = (
    <section className="panel dashboard__selected-panel">
      <div className="section-heading">
        <div><p className="section-label">Selected meter</p><h4>{selectedMeter.meter_name}</h4></div>
        <div className="dashboard__meter-aside"><span className={`status-pill status-pill--${statusTone}`}>{statusTone}</span><span className="dashboard__updated-at">{latestUpdateText}</span></div>
      </div>
      <div className="dashboard__meter-meta">
        <span>{selectedMeter.lineName || "Plant LAN line"}</span><span>{selectedMeter.location || "n/a"}</span><span>{selectedMeter.manufacturer || "n/a"} {selectedMeter.model || ""}</span>
      </div>
      <div className={`dashboard__status-note dashboard__status-note--${statusTone}`}>
        {statusTone === "offline" ? "No response" : statusTone === "warning" ? "Stale data" : "Fresh readings available."}
      </div>
      {noReadingsYet ? <div className="dashboard__status-note dashboard__status-note--no_readings">No readings available yet for this meter.</div> : null}
      <div className="selected-meter__energy"><MetricStrip metrics={data.metrics} energyOnly /></div>
      <div className="selected-meter__context"><span>Data quality <strong>{selectedMeter.data_quality?.replaceAll("_", " ") ?? "n/a"}</strong></span><span>Alerts <strong>{selectedMeterAlerts}</strong></span><span>Source <strong>{selectedMeter.enabled ? "Available" : "Disabled"}</strong></span><span>Role <strong>{selectedMeter.seu ? "SEU" : "Standard"}</strong></span></div>
    </section>
  );

  return (
    <section className="dashboard">
      <section className="dashboard__commandbar">
        <div className="dashboard__commandbar-copy">
          <p className="section-label">Live View</p>
          <h3 className="dashboard__headline">{isAllMetersView ? "Plant overview" : selectedMeter.meter_name}</h3>
        </div>
        <div className="dashboard__commandbar-actions">
          <span className={`status-pill status-pill--${statusTone}`}>{statusTone}</span>
          <span className="dashboard__updated-at"><Clock3 size={14} aria-hidden="true" /> {latestUpdateText}</span>
          <label className="meter-selector">
            <span className="meter-selector__label">Selected line</span>
            <select className="meter-selector__control" value={selectedLineId} onChange={(event) => onSelectLine(event.target.value)}>
              {availableLines.map((line) => <option key={line.id} value={line.id}>{line.name}</option>)}
            </select>
          </label>
          <MeterSelector meters={data.meters} value={selectedMeterId} onChange={onSelectMeter} />
        </div>
      </section>

      <section className="dashboard__kpis" aria-label="Live View summary">
        <div className="summary-card"><span className="summary-card__label">Meters</span><strong>{data.summary.totalMeters}</strong></div>
        <div className="summary-card"><span className="summary-card__label">Healthy</span><strong>{data.summary.onlineMeters}</strong></div>
        <div className="summary-card"><span className="summary-card__label">Needs attention</span><strong>{data.summary.warningMeters + data.summary.offlineMeters}</strong></div>
        <div className="summary-card"><span className="summary-card__label">Threshold alarms</span><strong>{totalAlerts}</strong></div>
      </section>

      <section className={`dashboard__primary-grid ${isAllMetersView ? "dashboard__primary-grid--plant" : "dashboard__primary-grid--meter"}`}>
        {isAllMetersView ? <>{meterOverview}{attentionPanel}</> : <>
          <div className="panel dashboard__trend-panel">
            <div className="section-heading">
              <div><p className="section-label">Trend</p><h4>{selectedTrendLabel}</h4></div>
              <div className="trend-controls">
                <label className="trend-parameter-select"><span className="sr-only">Trend parameter</span><select value={trendParameterKey} onChange={(event) => setTrendParameterKey(event.target.value)}>{trendParameters.map((parameter) => <option key={parameter.key} value={parameter.key}>{parameter.label} {parameter.unit ? `(${parameter.unit})` : ""}</option>)}</select></label>
                <div className="trend-range" role="tablist" aria-label="Trend range">{TREND_RANGES.map((range) => <button key={range.label} type="button" className={`trend-range__button ${trendHours === range.hours ? "trend-range__button--active" : ""}`} onClick={() => setTrendHours(range.hours)}>{range.label}</button>)}</div>
              </div>
            </div>
            <EnergyChart data={data.trendSeries ?? []} label={selectedTrendLabel} unit={data.trendParameter?.unit ?? ""} />
          </div>
          {selectedMeterFaceplate}
          {attentionPanel}
        </>}
      </section>

      {!isAllMetersView ? (
        <section className="dashboard__section dashboard__reading-tabs">
          <div className="reading-tabs" role="tablist" aria-label="Selected meter details">
            <button
              type="button"
              role="tab"
              aria-selected={readingTab === "latest"}
              className={`reading-tabs__button ${readingTab === "latest" ? "reading-tabs__button--active" : ""}`}
              onClick={() => setReadingTab("latest")}
            >
              Latest Main Readings
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={readingTab === "history"}
              className={`reading-tabs__button ${readingTab === "history" ? "reading-tabs__button--active" : ""}`}
              onClick={() => setReadingTab("history")}
            >
              72h Energy History
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={readingTab === "parameters"}
              className={`reading-tabs__button ${readingTab === "parameters" ? "reading-tabs__button--active" : ""}`}
              onClick={() => setReadingTab("parameters")}
            >
              All Parameters
            </button>
          </div>

          {readingTab === "latest" ? (
            <div className="reading-tabs__panel">
              <div className="section-heading">
                <div>
                  <p className="section-label">Latest Main Readings</p>
                  <h4>Current operating values</h4>
                </div>
              </div>
              <LatestReadingsTable rows={data.latestReadings ?? []} />
            </div>
          ) : null}

          {readingTab === "history" ? (
            <div className="reading-tabs__panel">
              <div className="section-heading">
                <div>
                  <p className="section-label">72h Energy History</p>
                  <h4>Hourly energy received</h4>
                </div>
                <span className="table-subtle">kWh / kVARh / kVAh</span>
              </div>
              <EnergyHistoryPanel
                data={hourlyEnergyHistory.data ?? []}
                isLoading={hourlyEnergyHistory.isLoading}
                isError={hourlyEnergyHistory.isError}
                errorMessage={hourlyEnergyHistory.error instanceof Error ? hourlyEnergyHistory.error.message : undefined}
                onRetry={() => hourlyEnergyHistory.refetch()}
              />
            </div>
          ) : null}

          {readingTab === "parameters" ? (
            <div className="reading-tabs__panel">
              <div className="section-heading">
                <div>
                  <p className="section-label">All Parameters</p>
                  <h4>Full parameter explorer</h4>
                </div>
              </div>
              <ParameterExplorer
                parameters={data.parameterCatalog ?? []}
                latestReadings={data.latestReadings ?? []}
                selectedKey={trendParameterKey}
                onSelect={(parameterKey) => setTrendParameterKey(parameterKey)}
              />
            </div>
          ) : null}
        </section>
      ) : null}

    </section>
  );
}
