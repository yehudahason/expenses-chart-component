# Frontend Mentor - Expenses chart component

This is my solution to the [Expenses chart component challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/expenses-chart-component-e7yJBUdjwt).

## Overview

An accessible and responsive expenses dashboard that displays a weekly spending chart, current balance, monthly total, and comparison with the previous month.

### The challenge

Users should be able to:

- View a bar chart showing spending over the last seven days.
- See each day's spending amount by hovering over, focusing, or tapping its bar.
- Identify the day with the highest spending.
- View the optimal layout for their device's screen size.
- Navigate the chart using a keyboard or screen reader.

### Screenshot

![Expenses chart component screenshot](./screenshot.png)

### Links

- [Live site](https://yehudahason.github.io/expenses-chart-component/)
- [Source code](https://github.com/yehudahason/expenses-chart-component)

## My process

### Built with

- Semantic HTML5
- CSS custom properties, Grid, Flexbox, and media queries
- Vanilla JavaScript with ES modules
- Fetch API and local JSON data
- Intl.NumberFormat for currency formatting
- Locally hosted DM Sans variable font
- Node.js test runner, Playwright, and axe-core

The application runs directly in the browser without a JavaScript framework, runtime dependencies, or a build step.

### Accessibility

- Semantic landmarks and heading structure.
- Native button controls with descriptive accessible names for each day's spending.
- Visible keyboard focus indicators and support for Tab, Shift+Tab, Enter, Space, and Escape.
- Tooltips accessible through mouse, keyboard, and touch interactions.
- Improved text and chart contrast while retaining the original visual style.
- Support for reduced motion and forced-colors modes.
- Accessible loading and error feedback, and a fallback when JavaScript is disabled.

### What I learned

- How to transform JSON data into proportionally scaled chart bars.
- How to separate data fetching, validation, rendering, and event handling into reusable modules.
- How to make hover-based information available to keyboard, touch, and screen-reader users.
- How to handle tooltip focus, dismissal, and persistence without relying solely on mouse events.
- How to use CSS custom properties and responsive layouts to maintain a consistent design.
- How to combine unit tests and real-browser tests with automated accessibility checks.

## Project structure

```text
.
├── css/
│   └── style.css
├── fonts/
│   ├── dm-sans.ttf
│   └── OFL.txt
├── images/
├── js/
│   ├── chart-data.js
│   ├── chart.js
│   └── script.js
├── tests/
│   ├── browser/
│   │   └── chart.browser.js
│   └── chart-data.test.js
├── data.json
├── index.html
├── package.json
└── screenshot.png
```

## Getting started

Clone the repository:

```bash
git clone https://github.com/yehudahason/expenses-chart-component.git
cd expenses-chart-component
```

Serve the project using a local HTTP server, for example:

```bash
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in your browser. An HTTP server is required because the application uses ES modules and fetches a local JSON file.

## Testing

Use Node.js 24 or later to install the development dependencies and Chromium:

```bash
npm ci
npx playwright install chromium
```

Run the unit tests and browser tests:

```bash
npm test
npm run test:browser
```

The test suite covers:

- **4 unit tests:** data validation, proportional bar heights, currency formatting, tied and zero amounts, and loading errors.
- **8 browser tests:** keyboard navigation, mouse and touch tooltips, responsive layouts, error handling, the JavaScript-disabled fallback, reduced motion, forced colors, and automated WCAG A/AA accessibility checks.

All 12 tests passed during local verification. Automated accessibility checks complement, but do not replace, manual accessibility testing.

## Author

- GitHub - [Yehuda Hason](https://github.com/yehudahason)
- Frontend Mentor - [@yehudahason](https://www.frontendmentor.io/profile/yehudahason)

Coded by Yehuda Hason.
