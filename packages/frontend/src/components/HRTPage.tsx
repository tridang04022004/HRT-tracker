import React, { useEffect, useState, useCallback } from "react";
import type {
  DoseEvent,
  SimulatedHormone,
  ConcentrationUnit,
} from "@hrt/pk-engine";
import {
  fetchDoses,
  fetchSettings,
  createDose,
  updateDose,
  deleteDose,
  saveSettings,
  apiDoseToDoseEvent,
  type ApiDose,
  type Settings,
} from "../api.ts";
import { useSimulation } from "../hooks/useSimulation.ts";
import ConcentrationChart from "./ConcentrationChart.tsx";
import DoseForm from "./DoseForm.tsx";
import DoseList from "./DoseList.tsx";
import UnitSelector from "./UnitSelector.tsx";
import { Info, AlertTriangle } from "lucide-react";

const HORMONE_OPTIONS: { value: SimulatedHormone; label: string }[] = [
  { value: "estradiol", label: "Estradiol" },
  { value: "testosterone", label: "Testosterone" },
];

export default function HRTPage() {
  const [doses, setDoses] = useState<ApiDose[]>([]);
  const [settings, setSettings] = useState<Settings>({
    bodyWeightKG: 70,
    preferredUnit: "pgPerML",
  });
  const [hormone, setHormone] = useState<SimulatedHormone>("estradiol");
  const [unit, setUnit] = useState<ConcentrationUnit>("pgPerML");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [weightInput, setWeightInput] = useState("70");
  const [showHelper, setShowHelper] = useState(false);

  useEffect(() => {
    Promise.all([fetchDoses(), fetchSettings()]).then(([d, s]) => {
      setDoses(d);
      setSettings(s);
      setUnit(s.preferredUnit);
      setWeightInput(String(s.bodyWeightKG));
      setLoading(false);
    });
  }, []);

  const doseEvents: DoseEvent[] = doses.map(apiDoseToDoseEvent);
  const result = useSimulation(
    doseEvents,
    hormone,
    settings.bodyWeightKG,
    unit,
  );

  const visibleDoses = doses.filter((d) => {
    const isE2Compound = ["E2", "EB", "EV", "EC", "EN"].includes(d.compound);
    return hormone === "estradiol" ? isE2Compound : !isE2Compound;
  });

  const handleCreate = useCallback(
    async (dose: Omit<ApiDose, "id" | "createdAt">) => {
      await createDose(dose);
      setDoses(await fetchDoses());
      setShowForm(false);
    },
    [],
  );

  const handleUpdate = useCallback(
    async (id: string, dose: Omit<ApiDose, "id" | "createdAt">) => {
      await updateDose(id, dose);
      setDoses(await fetchDoses());
    },
    [],
  );

  const handleDelete = useCallback(async (id: string) => {
    await deleteDose(id);
    setDoses((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const handleSaveWeight = async () => {
    const w = parseFloat(weightInput);
    if (isNaN(w) || w <= 0) return;
    await saveSettings({ bodyWeightKG: w });
    setSettings((s) => ({ ...s, bodyWeightKG: w }));
  };

  const handleUnitChange = async (u: ConcentrationUnit) => {
    setUnit(u);
    await saveSettings({ preferredUnit: u });
    setSettings((s) => ({ ...s, preferredUnit: u }));
  };

  if (loading) {
    return <div className="page-loading">Loading…</div>;
  }

  const unitLabel =
    unit === "pgPerML"
      ? "pg/mL"
      : unit === "pmolPerL"
        ? "pmol/L"
        : unit === "ngPerDL"
          ? "ng/dL"
          : unit === "ngPerML"
            ? "ng/mL"
            : "nmol/L";

  return (
    <div className="page">
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title">HRT Tracker</h1>
          <p className="page-subtitle">
            Pharmacokinetic plasma concentration estimator
          </p>
        </div>
        <button
          className="btn-ghost"
          onClick={() => setShowHelper(!showHelper)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            padding: "6px 12px",
          }}
        >
          <Info size={14} />
          How it works
        </button>
      </div>

      {showHelper && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.4)", // dark overlay with some opacity
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
          onClick={() => setShowHelper(false)} // close when clicking background
        >
          <div
            style={{
              background: "var(--color-surface)",
              padding: "36px 40px",
              borderRadius: "var(--radius-lg)",
              boxShadow: "0 20px 40px rgba(0,0,0,0.1)",
              maxWidth: 600,
              width: "100%",
              position: "relative",
              animation: "fadeIn 0.2s ease-out",
            }}
            onClick={(e) => e.stopPropagation()} // prevent closing when clicking inside modal
          >
            <button
              onClick={() => setShowHelper(false)}
              style={{
                position: "absolute",
                top: 20,
                right: 20,
                background: "transparent",
                border: "none",
                fontSize: 26,
                lineHeight: 1,
                cursor: "pointer",
                color: "var(--color-muted)",
                padding: 4,
              }}
            >
              &times;
            </button>
            <h3
              style={{
                marginTop: 0,
                marginBottom: 24,
                color: "var(--color-text)",
                display: "flex",
                alignItems: "center",
                gap: 12,
                fontSize: 22,
              }}
            >
              <Info size={24} color="var(--color-blue)" />
              How it works
            </h3>
            <div
              style={{
                fontSize: 15.5,
                lineHeight: "1.7",
                color: "var(--color-text-secondary)",
              }}
            >
              <p style={{ marginBottom: 16 }}>
                This tracker uses{" "}
                <strong style={{ color: "var(--color-text)" }}>
                  pharmacokinetic (PK) modeling
                </strong>{" "}
                to estimate how hormone levels in your body rise and fall over
                time.
              </p>
              <ul
                style={{
                  paddingLeft: 24,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  marginBottom: 32,
                }}
              >
                <li>
                  <strong style={{ color: "var(--color-text)" }}>
                    How you take your medication:
                  </strong>{" "}
                  Injections, patches, pills, gels, etc. all release hormones at
                  different speeds.
                </li>
                <li>
                  <strong style={{ color: "var(--color-text)" }}>
                    When you take each dose:
                  </strong>{" "}
                  Doses build on top of each other, so the chart shows the
                  overall pattern of your hormone levels.
                </li>
                <li>
                  <strong style={{ color: "var(--color-text)" }}>
                    Body weight matters:
                  </strong>{" "}
                  Keep your weight updated in settings for more accurate
                  estimates.
                </li>
              </ul>
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                  fontSize: 14,
                  color: "var(--color-danger)",
                  background: "var(--color-danger-soft)",
                  padding: "16px 20px",
                  borderRadius: "var(--radius)",
                  borderLeft: "4px solid var(--color-danger)",
                }}
              >
                <AlertTriangle
                  size={20}
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <strong style={{ display: "block", marginBottom: 4 }}>
                    Keep in mind
                  </strong>
                  This is an estimate based on general data, not your exact
                  hormone levels. It is for the sole purpose of spotting trends
                  in hormone levels, and not a substitute for medical advice or
                  blood tests.
                </div>
              </div>
            </div>
            <button
              className="btn-primary"
              onClick={() => setShowHelper(false)}
              style={{
                width: "100%",
                marginTop: 24,
                padding: "10px 0",
                fontSize: 15,
              }}
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Hormone selector */}
      <div
        style={{
          display: "inline-flex",
          gap: 0,
          marginBottom: 24,
          background: "var(--color-bg)",
          border: "1px solid var(--color-border)",
          borderRadius: 24,
          padding: 3,
        }}
      >
        {HORMONE_OPTIONS.map((h) => {
          const isActive = hormone === h.value;
          const accentColor =
            h.value === "estradiol" ? "var(--color-pink)" : "var(--color-blue)";
          const accentSoft =
            h.value === "estradiol"
              ? "var(--color-pink-soft)"
              : "var(--color-blue-soft)";
          return (
            <button
              key={h.value}
              onClick={() => {
                setHormone(h.value);
                setUnit(h.value === "estradiol" ? "pgPerML" : "ngPerDL");
              }}
              style={{
                borderRadius: 20,
                padding: "6px 20px",
                border: "none",
                background: isActive ? "var(--color-surface)" : "transparent",
                color: isActive ? accentColor : "var(--color-muted)",
                fontWeight: isActive ? 600 : 400,
                fontSize: 14,
                boxShadow: isActive ? "var(--shadow)" : "none",
                transition: "all var(--transition)",
              }}
            >
              {h.label}
            </button>
          );
        })}
      </div>

      {/* Unit selector — inline with hormone toggle */}
      <div
        style={{
          marginBottom: 24,
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <UnitSelector
          hormone={hormone}
          unit={unit}
          onChange={handleUnitChange}
        />
      </div>
      <div style={{ marginBottom: 24 }}>
        <ConcentrationChart
          result={result}
          doses={visibleDoses}
          unit={unitLabel}
          hormone={hormone}
        />
      </div>

      {/* Dose list header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
        }}
      >
        <h2 className="section-title">Dose Log</h2>
        <button
          className={showForm ? "btn-ghost" : "btn-primary"}
          onClick={() => setShowForm((v) => !v)}
          style={{ fontSize: 13, padding: "6px 14px" }}
        >
          {showForm ? "Cancel" : "+ Log dose"}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <DoseForm onSave={handleCreate} onCancel={() => setShowForm(false)} />
        </div>
      )}

      <DoseList
        doses={visibleDoses}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </div>
  );
}
