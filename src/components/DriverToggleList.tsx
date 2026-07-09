"use client";

import { HelmetSwatch } from "@/components/HelmetSwatch";
import type { DriverLapAnalysis } from "@/lib/types";

interface Props {
  drivers: DriverLapAnalysis[];
  selected: Set<number>;
  seasonYear?: number;
  onToggle: (driverNumber: number) => void;
  onSelectAll: () => void;
  onClear: () => void;
}

export function DriverToggleList({
  drivers,
  selected,
  seasonYear = 2024,
  onToggle,
  onSelectAll,
  onClear,
}: Props) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Drivers</h2>
        <div className="panel-actions">
          <button type="button" className="text-btn" onClick={onSelectAll}>
            Select all
          </button>
          <button type="button" className="text-btn" onClick={onClear}>
            Clear
          </button>
        </div>
      </div>
      <ul className="driver-list">
        {drivers.map((driver) => {
          const checked = selected.has(driver.driver_number);
          return (
            <li key={driver.driver_number}>
              <label
                className={`driver-row ${!driver.available ? "driver-disabled" : ""} ${checked ? "driver-checked" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!driver.available}
                  onChange={() => onToggle(driver.driver_number)}
                />
                <HelmetSwatch
                  acronym={driver.acronym}
                  teamColour={driver.team_colour}
                  seasonYear={seasonYear}
                  lastName={driver.last_name}
                  fullName={driver.full_name}
                  helmetUrl={driver.helmet_url}
                />
                <span className="driver-acronym">{driver.acronym}</span>
                <span className="driver-team">{driver.team_name}</span>
                {!driver.available && (
                  <span className="driver-reason">{driver.reason}</span>
                )}
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
