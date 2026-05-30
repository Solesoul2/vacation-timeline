# Vacation Timeline

A GitHub Pages-ready, dependency-free vacation planning application. It ships with the ICU doctors' 2026 vacation schedule and remains reusable for departments, schools, public holidays, Ramadan, Hajj, conferences, and maintenance windows.

## Features

- Accurate Gantt timeline using real Gregorian day counts and UTC arithmetic
- Doctor vacations, dashed old plans, and visually distinct reference timelines
- Offline 2026 Saudi Umm al-Qura Hijri mappings
- Editable JSON configuration with validation, local saving, reset, import, and export
- Optional weekly grid, compact mode, print-friendly A4 landscape output
- No backend, package manager, framework, build step, or internet dependency

## Screenshot

Add a screenshot here after deployment:

```md
![Vacation timeline screenshot](docs/screenshot.png)
```

## Run Locally

Open `index.html` directly in a browser. All paths are relative, so no web server is required.

## Publish With GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings > Pages**.
3. Under **Build and deployment**, select **GitHub Actions**.
4. The included `.github/workflows/deploy-pages.yml` workflow publishes the static files after each push to `main`.

For branch deployment instead, choose **Deploy from a branch** and select the repository root.

## Configuration

Open **JSON configuration editor** below the chart. Edit the JSON and select **Apply configuration**. Use ISO Gregorian dates in `YYYY-MM-DD` format.

Each person has a `name` and `ranges`. Add, edit, or remove ranges under a person. Add another department by changing the title and subtitle, then replacing `people` with the relevant team. Supported item types are:

- `doctorVacation`
- `oldPlan`
- `referenceSaudi`
- `referenceEgypt`
- `customReference`

Add Saudi, Egyptian, or custom planning bands in the `references` array. Colors, legend labels, and visual styles are controlled by `styles`. Supported style values are `solid`, `outline`, and `striped`.

## Date Alignment

Every bar uses the same UTC date engine. Ranges are inclusive:

```text
totalDays = inclusive days between timelineStart and timelineEnd
startOffset = days between timelineStart and visible item start
itemDays = inclusive days between visible item start and visible item end
leftPercent = startOffset / totalDays * 100
widthPercent = itemDays / totalDays * 100
```

Month headers and grid boundaries are generated from actual month lengths. Items outside the visible timeline generate warnings and are clipped visually without changing saved dates.

## Hijri Support

`data.js` embeds offline Saudi Umm al-Qura periods for Gregorian 2026 and expands them into the `hijri2026` lookup object at load time. Enable **Hijri dates** to include available Hijri dates in bar labels and tooltips. Dates outside the embedded mapping fall back to Gregorian display only.

## Import, Export, and Storage

Applied edits are saved to browser `localStorage`. **Export JSON** downloads the current configuration. **Import JSON** loads, validates, applies, and saves a configuration file. **Reset** restores the included ICU schedule.

## Print or Export PDF

Select **Print / PDF**, choose landscape orientation if the browser does not apply it automatically, then print or save as PDF. Controls and the editor are hidden from print output.

## Contributing

Issues and pull requests are welcome. Keep the app dependency-free, preserve UTC-inclusive date calculations, and verify that references and doctor bars use the shared positioning function.

## License

Released under the [MIT License](LICENSE).
