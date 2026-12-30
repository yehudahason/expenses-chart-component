function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createBar({ day, dayName, formattedAmount, height, isMax }) {
  const column = createElement("li", "bar-col");
  const button = createElement("button", "bar-control");
  const bar = createElement("span", isMax ? "bar active" : "bar");
  const label = createElement("span", "day", day);
  const tooltip = createElement("span", "bar-tooltip", formattedAmount);

  button.type = "button";
  button.setAttribute(
    "aria-label",
    `${dayName}: ${formattedAmount}${isMax ? ", highest spending" : ""}`,
  );

  bar.style.setProperty("--h", `${height}px`);
  bar.setAttribute("aria-hidden", "true");
  label.setAttribute("aria-hidden", "true");
  // The accessible name already includes the value. Avoid announcing it twice.
  tooltip.setAttribute("aria-hidden", "true");

  button.append(bar, label);
  column.append(button, tooltip);
  return column;
}

export function renderChart(container, data) {
  let activeColumn = null;

  function showTooltip(column) {
    if (activeColumn === column) return;
    hideTooltip();
    activeColumn = column;
    column.classList.add("is-visible");
  }

  function hideTooltip() {
    activeColumn?.classList.remove("is-visible");
    activeColumn = null;
  }

  const columns = data.map(createBar);
  for (const column of columns) {
    const button = column.querySelector("button");
    let isHovered = false;

    column.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      isHovered = true;
      showTooltip(column);
    });
    column.addEventListener("pointerleave", () => {
      isHovered = false;
      if (activeColumn === column && document.activeElement !== button) {
        hideTooltip();
      }
    });
    button.addEventListener("focus", () => showTooltip(column));
    button.addEventListener("blur", () => {
      if (activeColumn === column && !isHovered) hideTooltip();
    });
    button.addEventListener("click", () => showTooltip(column));
  }

  container.replaceChildren(...columns);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activeColumn) {
      hideTooltip();
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (activeColumn && !activeColumn.contains(event.target)) hideTooltip();
  });
}
