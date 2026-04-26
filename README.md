# HRT Tracker

A simple private, local-first for tracking and simulating hormone levels for people on Hormone Replacement Therapy.

## Core logic

This project rebuilt the pharmacokinetics (PK) model from [HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test) in to a local web app. It should:

- Tracks your hormone levels based on how your body processes the hormones
- Allows you to easily switch between different hormone types and delivery methods

If you're curious how it processes the dose usages into graph: [Read Here](./PK.md)

## Features

- **Accurate PK Modeling:** Simulate complex absorption and clearance rates for Estradiol and Testosterone.
- **Multi-Route Support:** Injections (Depot), Oral/Gel (Bateman), Patches (Zero-Order), and Sublingual (Dual-Pathway).
- **Cumulative Tracking:** Stack and track overlapping doses over days, weeks, and months.
- **Custom Collections:** Build your own data tables to track side effects, mood, measurements, or anything else alongside your HRT journey. (To be implemented soon)

---

## Installation & Setup

Run locally. Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### 1. Clone the repository

```bash
git clone https://github.com/tridang04022004/HRT-tracker.git
cd HRT-tracker
```

### 2. Install Dependencies

Install all the required packages for the frontend, backend, and engine at once:

```bash
npm install
```

### 3. Start the Application

Run the development script. This will concurrently boot up both the backend API and the frontend React application:

```bash
npm run dev
```

Then view the app in browser.

## To be implemented in the future:

- [ ] Mood journal
- [ ] Voice pitch tracking
- [ ] Resource management

## Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the issues page.

## License

This project is open-source and available under the [MIT License](LICENSE).
