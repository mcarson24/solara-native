# Location-aware dates
Design reference for future implementation. The recommendations below are not an approved implementation scope.
## Location selection
Use city or postal-code search in Settings rather than requiring coordinates:
1. Enter a city or postal code and press Search.
2. Choose a result with region and country to distinguish similarly named places.
3. Save its display name, latitude, longitude, and IANA timezone, such as `America/New_York`.
Resolve the place only when the user changes it, not on every application launch. City-level precision is sufficient for this feature.
Open-Meteo's geocoding API is a candidate because it returns coordinates, region/country details, and timezone together. Check its usage terms against the application's distribution model before adopting it.
Manual coordinates, autocomplete, and automatic current-location detection are optional later additions, not requirements for the first version.
## Timezone handling
The selected location's timezone should control sunrise/sunset display, calendar-day matching, today, clock-time milestones, and daylight saving transitions. Do not assume the Mac's timezone matches the selected location.
Return actual event timestamps with an explicit offset or in UTC. Countdowns compare real instants; display formatting uses the selected location's timezone.
The existing sunrise-sunset API supports coordinates, date ranges, and named timezones, so it can remain the solar data source.
## Milestone definitions and calculated dates
Keep stable IDs, titles, descriptions, icons, images, and simple rule values in `milestones.json`. Resolve those definitions into dated milestones in Go, preserving the existing UI-facing milestone shape where possible. Avoid a generic rule engine.
### Local solar events
Examples: earliest sunset, latest sunrise, sunset after 5 PM, sunrise before 7 AM, and more than 10 hours of daylight.
Fetch the required season's daily solar data and scan it rather than requesting data separately for every milestone.
Threshold milestones should represent a crossing, not merely the first matching day in the requested range. If sunset is already after 5 PM when the range begins, do not manufacture a first-crossing milestone.
Omit milestones that do not occur in the relevant season. Handle unavailable sunrise/sunset values without inventing dates, including polar conditions.
Descriptions should avoid location-specific assumptions such as "for the first time since November" or a hard-coded earliest sunrise time.
Define the search window for earliest sunset and latest sunrise explicitly. December–March data can identify an extreme around the tracked winter, but does not establish the earliest or latest clock time of the entire year.
### Astronomical events
Solstices and equinoxes occur at the same instant worldwide. Use verified event instants for the tracked season; local display dates and times depend on timezone.
Location selection does not itself require introducing an astronomical calculation library or automatic annual rollover.
### Winter fractions
Calculate halfway, quarter, and other fraction milestones between the chosen winter start and end rather than storing separate dates.
An open decision is whether these use calendar-day progress or exact elapsed time between astronomical event instants. Keep the progress bar and fraction milestones consistent.
### Clock changes
Derive daylight saving milestones from the selected timezone's transition rules. Do not assume every location observes DST, or that transitions always move clocks by one hour.
Omit the milestone where the applicable transition does not occur during the tracking period.
## Refreshing application data
Extend the existing settings persistence and `settings:changed` event path. Reload solar data and resolved milestones when the location changes, not when only appearance changes.
Prevent an older in-flight request from replacing results for a newer location.
The main window, menu-bar calendar, countdowns, and winter progress should agree on resolved dates and the tracked season rather than retain independent hard-coded assumptions.
## Suggested incremental scope
First make milestone definitions and date resolution independent of city search. Continue using Philadelphia and the existing 2026–27 Northern Hemisphere winter until location settings are implemented.
Then add saved city selection, timezone-aware display, and location-driven refresh.
Automatic annual rollover, GPS, manual coordinates, and persistent offline caching are separate work.
## Decisions still to confirm
- Northern Hemisphere first, or worldwide seasonal support immediately? Northern Hemisphere first is the smaller change. Southern Hemisphere winter requires different seasonal event labels and a June–September tracking range.
- Calendar-day winter progress, or exact solstice-to-equinox elapsed time? Calendar-day progress matches the current day-based display; fraction milestones should follow the same convention if retained.
- For the milestone-only increment, which milestone categories should become calculated immediately, and which should retain explicit verified timestamps?
## Sources
- Geocoding API: https://open-meteo.com/en/docs/geocoding-api
- Existing solar API: https://sunrise-sunset.org/api
