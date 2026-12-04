import { useQuery } from "@tanstack/react-query";
import { Line } from "react-chartjs-2";
import { Brain, Loader, TrendingDown, TrendingUp } from "lucide-react";
import API from "@/lib/axios-client";

type SeriesResult = {
  history: number[];
  forecast: number[];
  loss: number;
  anomalies: { index: number; value: number; z: number }[];
  evaluation: { model: string; mae: number; rmse: number }[];
  selectedModel: string;
};

const EvaluationTable = ({
  title,
  rows,
}: {
  title: string;
  rows: SeriesResult["evaluation"];
}) => {
  const best = Math.min(...rows.map((r) => r.mae));
  return (
    <div className="rounded-md border p-3">
      <p className="text-sm font-medium mb-2">{title}</p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="font-normal">Model</th>
            <th className="font-normal">MAE</th>
            <th className="font-normal">RMSE</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.model}
              className={r.mae === best ? "font-semibold text-green-600" : ""}>
              <td>{r.model}</td>
              <td>{r.mae}</td>
              <td>{r.rmse}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

type AIForecastResponse = {
  historyLabels: string[];
  forecastLabels: string[];
  created: SeriesResult;
  completed: SeriesResult;
  backlogGrowth: number;
  model: string;
};

const fetchAIForecast = async (): Promise<AIForecastResponse> => {
  const { data } = await API.get("/ownerapp/ai/forecast");
  return data;
};

// Pads the history with nulls so the forecast line starts where history ends.
const buildForecastLine = (s: SeriesResult) => [
  ...Array(s.history.length - 1).fill(null),
  s.history[s.history.length - 1],
  ...s.forecast,
];

export default function AIForecastChart() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["ownerapp-ai-forecast"],
    queryFn: fetchAIForecast,
  });

  const card =
    "bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border dark:border-slate-700";

  if (isLoading) {
    return (
      <div className={`${card} flex items-center gap-2`}>
        <Loader className="w-4 h-4 animate-spin" /> Comparing forecast models...
      </div>
    );
  }
  if (isError || !data) {
    return <div className={card}>Could not load AI forecast.</div>;
  }

  const labels = [...data.historyLabels, ...data.forecastLabels];
  const anomalyPoints = (s: SeriesResult) =>
    s.history.map((v, i) =>
      s.anomalies.some((a) => a.index === i) ? v : null
    );

  const chartData = {
    labels,
    datasets: [
      {
        label: "Tasks created",
        data: data.created.history,
        borderColor: "#3b82f6",
        backgroundColor: "#3b82f6",
        tension: 0.3,
      },
      {
        label: "Created (forecast)",
        data: buildForecastLine(data.created),
        borderColor: "#3b82f6",
        borderDash: [6, 6],
        pointStyle: "rectRot" as const,
        tension: 0.3,
      },
      {
        label: "Tasks completed",
        data: data.completed.history,
        borderColor: "#22c55e",
        backgroundColor: "#22c55e",
        tension: 0.3,
      },
      {
        label: "Completed (forecast)",
        data: buildForecastLine(data.completed),
        borderColor: "#22c55e",
        borderDash: [6, 6],
        pointStyle: "rectRot" as const,
        tension: 0.3,
      },
      {
        label: "Anomaly",
        data: anomalyPoints(data.created).map(
          (v, i) => v ?? anomalyPoints(data.completed)[i]
        ),
        borderColor: "transparent",
        backgroundColor: "#ef4444",
        pointRadius: 8,
        showLine: false,
      },
    ],
  };

  const sum = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0));
  // Backtest error of the chosen method, next to the weekly average for scale
  const errorOf = (s: SeriesResult) =>
    s.evaluation.find((e) => e.model === s.selectedModel)?.mae;
  const averageOf = (s: SeriesResult) =>
    (s.history.reduce((x, y) => x + y, 0) / s.history.length).toFixed(1);
  const growing = data.backlogGrowth > 0;
  const anomalyCount =
    data.created.anomalies.length + data.completed.anomalies.length;

  return (
    <div className={card}>
      <div className="flex items-center gap-2 mb-1">
        <Brain className="w-5 h-5 text-purple-500" />
        <h3 className="text-lg font-medium">Workload Forecast (experimental)</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Forecasting methods are compared on the last {data.historyLabels.length}{" "}
        weeks; the best one predicts the next {data.forecastLabels.length}. Model:{" "}
        {data.model}.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Predicted new tasks</p>
          <p className="text-2xl font-semibold">{sum(data.created.forecast)}</p>
        </div>
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Predicted completions</p>
          <p className="text-2xl font-semibold">
            {sum(data.completed.forecast)}
          </p>
        </div>
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Backlog trend</p>
          <p
            className={`text-2xl font-semibold flex items-center gap-1 ${
              growing ? "text-red-500" : "text-green-500"
            }`}>
            {growing ? <TrendingUp /> : <TrendingDown />}
            {growing ? "+" : ""}
            {data.backlogGrowth}
          </p>
        </div>
        <div className="rounded-md border p-3">
          <p className="text-xs text-muted-foreground">
            Typical error, tasks per week
          </p>
          <p className="text-sm font-semibold">
            Created: ±{errorOf(data.created)} (average {averageOf(data.created)})
          </p>
          <p className="text-sm font-semibold">
            Completed: ±{errorOf(data.completed)} (average {averageOf(data.completed)})
          </p>
          <p className="text-xs text-muted-foreground">
            Unusual weeks: {anomalyCount}
          </p>
        </div>
      </div>

      <div className="h-[400px]">
        <Line
          data={chartData}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            spanGaps: false,
            plugins: { legend: { position: "top" } },
            scales: { y: { beginAtZero: true } },
          }}
        />
      </div>
      <div className="mt-6">
        <h4 className="font-medium">Model comparison (rolling backtest)</h4>
        <p className="text-xs text-muted-foreground mb-3">
          Each model repeatedly learns from past weeks only and predicts the
          next {data.forecastLabels.length}. The lowest average error (green) is
          used for the forecast. With 16 weeks of history, treat it as a rough
          guide.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <EvaluationTable
            title="Tasks created"
            rows={data.created.evaluation}
          />
          <EvaluationTable
            title="Tasks completed"
            rows={data.completed.evaluation}
          />
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-3">
        {growing
          ? "The forecast has more tasks created than completed. "
          : "The forecast has completions keeping up with new tasks. "}
        This is a rough estimate from 16 weeks of data, not a basis for decisions
        on its own. The reported errors are likely optimistic, because the same
        backtest chose the method.
      </p>
    </div>
  );
}
