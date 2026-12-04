import TaskModel from "../models/task.model";
import { TaskStatusEnum } from "../enums/task.enum";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const HISTORY_WEEKS = 16;
const WINDOW = 4;
const HORIZON = 4;

// Deterministic PRNG so the same data always trains to the same model.
const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Feed-forward neural network: WINDOW inputs -> two tanh hidden layers -> 1 linear output.
class NeuralNetwork {
  private layers: { w: number[][]; b: number[] }[] = [];

  constructor(sizes: number[], rand: () => number) {
    for (let i = 1; i < sizes.length; i++) {
      const scale = Math.sqrt(1 / sizes[i - 1]);
      this.layers.push({
        w: Array.from({ length: sizes[i] }, () =>
          Array.from({ length: sizes[i - 1] }, () => (rand() * 2 - 1) * scale)
        ),
        b: Array(sizes[i]).fill(0),
      });
    }
  }

  private forward(x: number[]) {
    const activations = [x];
    this.layers.forEach((layer, li) => {
      const input = activations[activations.length - 1];
      const isOutput = li === this.layers.length - 1;
      activations.push(
        layer.w.map((row, j) => {
          const z = row.reduce((s, w, k) => s + w * input[k], layer.b[j]);
          return isOutput ? z : Math.tanh(z);
        })
      );
    });
    return activations;
  }

  predict(x: number[]) {
    const out = this.forward(x);
    return out[out.length - 1][0];
  }

  train(X: number[][], Y: number[], epochs: number, lr: number) {
    let loss = 0;
    for (let epoch = 0; epoch < epochs; epoch++) {
      loss = 0;
      for (let n = 0; n < X.length; n++) {
        const acts = this.forward(X[n]);
        const err = acts[acts.length - 1][0] - Y[n];
        loss += err * err;

        // Backpropagation
        let delta = [err];
        for (let li = this.layers.length - 1; li >= 0; li--) {
          const layer = this.layers[li];
          const input = acts[li];
          const prevDelta = input.map((_, k) =>
            layer.w.reduce((s, row, j) => s + row[k] * delta[j], 0)
          );
          layer.w.forEach((row, j) => {
            row.forEach((_, k) => (row[k] -= lr * delta[j] * input[k]));
            layer.b[j] -= lr * delta[j];
          });
          if (li > 0) delta = prevDelta.map((d, k) => d * (1 - input[k] ** 2));
        }
      }
    }
    return loss / Math.max(X.length, 1);
  }
}

const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

// Trains an MLP on `series` and recursively forecasts `steps` values ahead.
const mlpForecast = (series: number[], seed: number, steps: number) => {
  const max = Math.max(...series, 1);
  const norm = series.map((v) => v / max);

  const X: number[][] = [];
  const Y: number[] = [];
  for (let i = 0; i + WINDOW < norm.length; i++) {
    X.push(norm.slice(i, i + WINDOW));
    Y.push(norm[i + WINDOW]);
  }

  const net = new NeuralNetwork([WINDOW, 8, 8, 1], mulberry32(seed));
  const loss = net.train(X, Y, 600, 0.05);

  const window = norm.slice(-WINDOW);
  const forecast: number[] = [];
  for (let i = 0; i < steps; i++) {
    const next = Math.max(0, net.predict(window));
    forecast.push(next * max);
    window.shift();
    window.push(next);
  }
  return { forecast, loss };
};

// Baseline 1: repeat the mean of the last WINDOW weeks.
const movingAverageForecast = (series: number[], steps: number) => {
  const avg = series.slice(-WINDOW).reduce((a, b) => a + b, 0) / WINDOW;
  return Array(steps).fill(avg);
};

// Baseline 2: least-squares straight line extrapolated forward.
const linearRegressionForecast = (series: number[], steps: number) => {
  const n = series.length;
  const xMean = (n - 1) / 2;
  const yMean = series.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  series.forEach((y, x) => {
    num += (x - xMean) * (y - yMean);
    den += (x - xMean) ** 2;
  });
  const slope = den ? num / den : 0;
  const intercept = yMean - slope * xMean;
  return Array.from({ length: steps }, (_, i) =>
    Math.max(0, intercept + slope * (n + i))
  );
};

const errorMetrics = (actual: number[], predicted: number[]) => {
  const errors = actual.map((a, i) => a - predicted[i]);
  return {
    mae: round(errors.reduce((s, e) => s + Math.abs(e), 0) / errors.length),
    rmse: round(
      Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)
    ),
  };
};

// Baseline 3: repeat the last observed week.
const lastValueForecast = (series: number[], steps: number) =>
  Array(steps).fill(series[series.length - 1]);

// Simple exponential smoothing: recent weeks weigh more.
const smoothingForecast = (series: number[], steps: number) => {
  const level = series.reduce((l, v) => 0.4 * v + 0.6 * l, series[0]);
  return Array(steps).fill(level);
};

type Forecaster = (series: number[], seed: number, steps: number) => number[];

// Ordered from simplest to most complex: on a tie, the simpler model wins.
const FORECASTERS: [string, Forecaster][] = [
  ["Last week", (s, _seed, n) => lastValueForecast(s, n)],
  ["Moving average", (s, _seed, n) => movingAverageForecast(s, n)],
  ["Exponential smoothing", (s, _seed, n) => smoothingForecast(s, n)],
  ["Linear regression", (s, _seed, n) => linearRegressionForecast(s, n)],
  ["Neural network (MLP)", (s, seed, n) => mlpForecast(s, seed, n).forecast],
];

const MIN_TRAIN = 8;

// Rolling-origin backtest: repeatedly train on the past only and score the next
// HORIZON weeks, moving the cut-off forward one week at a time.
const evaluateModels = (series: number[], seed: number) =>
  FORECASTERS.map(([model, forecaster]) => {
    const actual: number[] = [];
    const predicted: number[] = [];
    for (let cut = MIN_TRAIN; cut + HORIZON <= series.length; cut++) {
      actual.push(...series.slice(cut, cut + HORIZON));
      predicted.push(...forecaster(series.slice(0, cut), seed, HORIZON));
    }
    return { model, ...errorMetrics(actual, predicted) };
  });

export const forecastSeries = (series: number[], seed: number) => {
  const evaluation = evaluateModels(series, seed);
  const best = evaluation.reduce((a, b) => (b.mae < a.mae ? b : a));
  const forecaster = FORECASTERS.find(([name]) => name === best.model)![1];
  const forecast = forecaster(series, seed, HORIZON).map((v) => round(v, 1));
  const { loss } = mlpForecast(series, seed, HORIZON);

  // Anomaly detection: weeks more than 2 standard deviations from the mean
  const mean = series.reduce((a, b) => a + b, 0) / series.length;
  const std = Math.sqrt(
    series.reduce((s, v) => s + (v - mean) ** 2, 0) / series.length
  );
  const anomalies = series
    .map((v, i) => ({ index: i, value: v, z: std ? (v - mean) / std : 0 }))
    .filter((a) => Math.abs(a.z) > 2);

  return {
    forecast,
    loss: round(loss, 4),
    anomalies,
    evaluation,
    selectedModel: best.model,
  };
};

export const getAIForecastService = async () => {
  const now = Date.now();
  const start = now - HISTORY_WEEKS * WEEK_MS;
  const weekIndex = (d: Date) =>
    Math.floor((new Date(d).getTime() - start) / WEEK_MS);

  const tasks = await TaskModel.find({
    $or: [{ createdAt: { $gte: start } }, { updatedAt: { $gte: start } }],
  })
    .select("createdAt updatedAt completedAt status")
    .lean();

  const created = Array(HISTORY_WEEKS).fill(0);
  const completed = Array(HISTORY_WEEKS).fill(0);
  for (const t of tasks as any[]) {
    const c = weekIndex(t.createdAt);
    if (c >= 0 && c < HISTORY_WEEKS) created[c]++;
    if (t.status === TaskStatusEnum.DONE) {
      // Older tasks have no completion date; updatedAt is the best estimate.
      const u = weekIndex(t.completedAt ?? t.updatedAt);
      if (u >= 0 && u < HISTORY_WEEKS) completed[u]++;
    }
  }

  const label = (i: number) =>
    new Date(start + i * WEEK_MS).toISOString().slice(0, 10);
  const historyLabels = created.map((_, i) => label(i));
  const forecastLabels = Array.from({ length: HORIZON }, (_, i) =>
    label(HISTORY_WEEKS + i)
  );

  const createdModel = forecastSeries(created, 42);
  const completedModel = forecastSeries(completed, 7);

  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const backlogGrowth =
    Math.round((sum(createdModel.forecast) - sum(completedModel.forecast)) * 10) / 10;

  return {
    historyLabels,
    forecastLabels,
    created: { history: created, ...createdModel },
    completed: { history: completed, ...completedModel },
    backlogGrowth,
    model: `created: ${createdModel.selectedModel}, completed: ${completedModel.selectedModel}`,
  };
};
