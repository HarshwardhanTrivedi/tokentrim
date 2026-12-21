import type { Report } from "@/lib/engine/optimize";
import type { WorkloadLine } from "@/lib/types";
import { GrowthForecast } from "./GrowthForecast";
import { ReportView } from "./ReportView";
import { SaveReport } from "./SaveReport";

export interface OwnerReportProps {
  report: Report;
  lines: WorkloadLine[];
  /** Identifies the inputs this was calculated from, so saving starts fresh for new ones. */
  inputsKey: string;
  stale: boolean;
}

/** The report as its owner sees it. Loaded on demand: nobody needs this code until they calculate. */
export function OwnerReport({ report, lines, inputsKey, stale }: OwnerReportProps) {
  return (
    <ReportView report={report} lines={lines} stale={stale}>
      <GrowthForecast lines={lines} />
      <SaveReport key={inputsKey} report={report} lines={lines} />
    </ReportView>
  );
}
