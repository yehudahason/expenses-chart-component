import { loadChartData } from "./chart-data.js";
import { renderChart } from "./chart.js";

async function initChart() {
  const bars = document.getElementById("bars");
  const status = document.getElementById("chart-status");

  status.textContent = "Loading spending data…";

  try {
    const data = await loadChartData();
    renderChart(bars, data);
    bars.hidden = false;
    status.textContent = "";
  } catch (error) {
    status.textContent = "Spending data could not be loaded. Please reload the page to try again.";
    console.error("Error loading spending data:", error);
  } finally {
    bars.setAttribute("aria-busy", "false");
  }
}

initChart();
