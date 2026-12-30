const dayNames = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

const maxBarHeight = 150;
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function getChartData(data) {
  if (
    !Array.isArray(data) ||
    data.length !== Object.keys(dayNames).length ||
    data.some(
      (entry) =>
        !entry ||
        !Object.hasOwn(dayNames, entry.day) ||
        typeof entry.amount !== "number" ||
        !Number.isFinite(entry.amount) ||
        entry.amount < 0,
    ) ||
    new Set(data.map(({ day }) => day)).size !== data.length
  ) {
    throw new Error("Invalid weekly spending data.");
  }

  const maxAmount = Math.max(...data.map(({ amount }) => amount));

  return data.map(({ day, amount }) => ({
    day,
    dayName: dayNames[day],
    formattedAmount: currency.format(amount),
    height: maxAmount === 0 ? 0 : (amount / maxAmount) * maxBarHeight,
    isMax: amount === maxAmount,
  }));
}

export async function loadChartData(url = new URL("../data.json", import.meta.url)) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Unable to load spending data (HTTP ${response.status}).`);
  }

  return getChartData(await response.json());
}
