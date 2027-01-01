# AoE4 Build Order Simulator: page behavior

How the build order page behaves: its layout, the editor and step table, the charts, the help dialog, comparing
runs, and saving and opening builds, including the script and smoke-test routes to the same save. The
simulation rules are in the [model doc](aoe4-build-order.md), the build order input, the routes and the
result the page draws are in the [format doc](aoe4-build-order-format.md), and reviews judge simulation
behavior against the model doc. This doc is the reference for what the page does with a result.

## Page

The page is `/apps/aoe4-build-order`, made for a desktop viewport and supported from 1200 px wide. A run bar stays at the top of the viewport while the page scrolls, and it never takes more than 40% of the viewport height: when its content is taller, the bar scrolls inside itself. The page section turns off the browser's scroll anchoring, so a bar that shrinks does not move the page. The page only scrolls above the columns, so the bar stays stuck only as far as the page still scrolls. It
holds the build select (labelled Build, see below), the member picker right after it while a build set is open (see Build sets), the Civ select (`civ-select`, see The civ select) after them, the `durationSeconds` number input (default 1200), the editor view toggle (Text, Table, Search),
a save panel (`save-panel`) on its own row, with the save buttons, Save a new version, Rename and Save as copy, and the save status (see below), the set buttons New set, Edit set, Forget and Browse sets (`new-set`, `edit-set`, `forget-set`, `browse-sets`; see Build sets), which sit after the save panel, and the run status (`auto-run-status`), which comes last. There is no run button: the page re-runs the simulation on edit. Below the bar, a failed load or choice shows its message (`saved-build-error`) and then, when it applies, the older-patch notice (see Saving a build and opening it by link), each full width and above the columns, so neither scrolls with the Results column. Under them, Build and Results sit side by side in two equal columns, always both shown, with no tabs. The two columns fill the viewport below the run bar and each scrolls on its own, so the page does not scroll to reach either column's content. The Tab order follows the DOM order: the `How this page works` button (see Help dialog), the run bar's controls (the Build select, the member picker when a set is open, the Civ select, then the duration field and the rest), then the Build column, then the Results column, with no positive `tabindex` anywhere and no arrow-key handling in the workbench; within the save row the order is the buttons (Save a new version, Rename, Save as copy), the status, the link, then Copy link; the set buttons (New set, Edit set, Forget, as shown, then Browse sets) come after the save row and before the run status. The Build column and the Results column carry the headings `Build order` and `Results` at the same size; the text editor's textarea takes its accessible name from the `Build order` heading. The Text, Table and Search buttons are never disabled by the Results column. The step table wraps to fit the Build panel's column, a table that still cannot fit scrolls inside its own box (`step-table-scroll`), and the Build panel itself never scrolls sideways. Resizing the viewport across 1200 px changes nothing but the sideways scroll described below: no panel is remounted and no run starts, so editor focus and text, an uncommitted table cell and the chart state carry across it. The server render is the same two-column layout, so the first paint is the layout the page keeps.

Below 1200 px, including a phone or a browser zoom that makes the CSS viewport less than 1200 px wide, the page section is as wide as it is at 1200 px and holds the same two columns, and the document scrolls sideways; vertical behavior is unchanged and no notice is shown. The `Layout` container stays centered at its own max-width, so the section starts inside the viewport and overflows to the right of the container rather than starting at the page edge, and the `Layout` header stays as wide as the viewport.

The Build panel shows one editor view
at a time: the text view is a textarea with a line number beside each line that grows to its text (at least 8
rows) and does not scroll vertically itself (the Build column scrolls vertically; a line longer than the box scrolls sideways; filling the text from the select, a load or the table starts it scrolled to the left, while typing keeps the caret's scroll), the table view is the
step table, and the Search view is the search panel (see Searching from the page). The text view shows a second gutter between the line numbers and the textarea after a result, and also while search marks show (see Searching from the page); it holds an annotation for each step line: the step's kind colour as a left border and its started and finished times without labels (the finished time is hidden in the gutter, and the step table and its run cells still show it), dimmed in the same stale state as the step table; hovering the annotation, or putting the caret on its step line, shows a popover at once (not a delayed browser title), except for a completed step that waited for nothing (for a repeated step, one whose copies all completed with no wait in total), which has none, with the time it waited and what blocked it (a `skipped` step reads `Waited <m:ss>. Blocked by: ..., skipped at <m:ss> (<cause>)`), and for a `waiting` or `not-reached` step it reads `Still waiting. Blocked by: ...` instead of a time; for a repeated step the gutter shows the combined started and finished times (see the run cell below) and the popover adds one line per copy (`Copy <n>: started ..., finished ..., waited ...` or `... still waiting`), each line its own block; the popover is drawn outside the narrow annotation column, opens beside the text (level with its line, to the right of the textarea, so it never covers the build text; when there is no room there it falls back to just below the line, or above it near the viewport bottom, and may overlap the text), stays inside the viewport and ignores the pointer, and the gutter lines stay unfocusable. A line a search mark describes also carries a warning-coloured bar along the bottom edge of its gutter cell, below the step annotation's times when the line has one, and the same popover (on hover of the cell or the caret on the line, at once, the last of the two inputs winning as described below) lists the mark, one `NAME=value (values)` line per hole, after the step annotation text when both exist. Blank, comment, `start` and unparseable lines have an empty annotation. The text view is compact at every width: the gutter, annotations and textarea use a 0.875rem font, the annotation column is narrower and the gutter, annotation and textarea padding is tightened, so more of each line shows. Hovering a gutter annotation, or putting the caret on a step line, shades that step's span on the charts as a table row does; the last of the two inputs wins, so leaving a hovered annotation clears the shading and the popover until the next caret move, and blurring the textarea clears both. The step kinds are explained in the help dialog (see below); the page shows no kind legend in any editor view. The chosen view survives runs but not a reload; the Search view's own form, template and run survive switching views, and its form and template (not the run or its results) also survive a reload (see Searching from the page).
The select groups its entries as My builds (the builds this browser saved, newest first), Build sets (the sets in
this browser's My sets list, read by their name, then the sets this browser opened from a link or the select and
remembers, read `<name> (shared)`, in the order the page read them on load (newest first), with a set first listed later in the visit added after them, and opening a listed set does not move it; see Build sets), Opened
links (builds opened by a `?n=` or `?b=` link and the members of an opened set that are not in My builds, in the
order they were opened; a shared build reads `<name> (shared)` and a `?b=` build `<name> (<id>)`) and Templates (the
shipped builds); an empty group is not shown. Choosing a template replaces the
text with its paste text and keeps the duration; choosing an opened `?b=` build restores its text and duration;
choosing one of My builds or a shared build fetches its latest version, and the select, duration, text editor, step
table and the save buttons are disabled while it loads, with no run until it ends. A failed fetch keeps the text,
duration and selection and shows `That build was not found. The current build is unchanged.` or `That build could
not be loaded. The current build is unchanged.`; the next choice clears it. Choosing a set opens it (see Build sets):
the same controls are disabled while the set and its members load, and a failure keeps the current build and shows
`That build set was not found. The current build is unchanged.` or `That build set could not be loaded. The current
build is unchanged.`.
While the live text, or an opened build's duration, differs from the selected entry's loaded version (a template's
duration never counts), the selected option reads `<label> (edited)` and the select has `data-edited="true"`
(otherwise `"false"`); the marker follows typing, not the 500 ms pause. Choosing another entry while edited asks
`Discard your edits to "<label>"?`, and cancelling keeps the text, the duration and the selection. Reloading or
closing an edited page asks the browser to confirm; an unedited page leaves without asking.

The input settles 500 ms (`AUTO_RUN_DEBOUNCE_MS`) after the last edit to the text, the step table or the duration,
and the page then re-runs it; Enter in the duration field and choosing a build in the select settle the input at once.
On load the default build settles and runs once; with a `?n=` or `?b=` link the opened build runs instead, and with a `?s=` link the set's first loaded member, once the load ends (the default build runs if the load fails). A settled input is converted with `textToBuildOrder` and the
catalog of the civ its text names (English when the text has no accepted `civ:` line), and the checked `buildOrder` and `inputs.durationSeconds` are posted to the route only when the
input is valid and differs from both the shown result's input and the one in flight; a newer request aborts the
one in flight, and only the newest response is shown. The duration is checked in the browser: an empty field reads
`Duration is required.` and anything but a whole number from 60 to 3600 reads
`Duration must be a whole number of seconds from 60 to 3600.` (`duration-error`, with `aria-invalid` and
`aria-describedby` on the field). The status reads `Loading the build.` before the first run,
`Computing the simulation.` while a run with no result yet is in flight, `Updating the results.` while a newer
run is in flight, nothing while the shown result matches the input, `The simulation failed.` after a failure, and
for an invalid or rejected input `The charts show the last valid build.` when there is a result and
`No valid build to simulate yet.` when there is none. An invalid, rejected (400) or failed input keeps the last
good result on Results, dimmed (see the dimming rule below), with the issues or the error beside the editor; a failure adds a `Try again`
button (`simulation-retry`) that sends the same request again. The name of the shown run is that of the shown result's input (see Key results below).

The issues list under the open editor view tracks the settled input at all times: parse issues (and the length
cap) and check issues show for every settled text. While any line fails to parse, the field and per-step issues of the lines that did
parse are listed with the syntax issues at once, in line order with line-less issues first. Otherwise the list is
in check order. It adds `Did you mean <id>?` after the message where an issue
has a near match, and marks each issue's line in the gutter. An edit never clears a shown result. The list starts
with `Fix N issues to run the simulation.` (`Fix 1 issue to run the simulation.` for one), counting the settled
issues. Server 400 issues take its place under the editor view, without lines, until a settled input changes the request.
Gold run-outs and other info notes are in the collapsed info list in Results.

The charts are the only column at every width and take the full Results width.

The page keeps one `text` state, and the step table is a view of it. The table renders
`parseBuildOrderText(text)`: one row per step with a trigger kind select and its fields, an action select and
the fields of that action under readable labels (Building, Rally to, Walk time (s), ...), a reaction checkbox
while the trigger is `depleted`, and icon buttons to move the row up or down or delete it, plus an add
button that appends `produce villager from <first villager producer>`. A field the step may omit (`instance`,
`count`, `rally`, `walkSeconds`, `builders`, `then`, `at`, and `repeat` on build and move, depending on the
action) sits behind a per-row More control. Changing a row's action to build or move keeps its Repeat
value; changing it to another action drops it. The page keeps one open flag per step row, so the flags outlive the table:

- A row with no flag yet starts open where the step sets one of those fields.
- Moving a row swaps the two rows' flags.
- Deleting a row removes its flag.
- An added row starts closed.
- An edit that changes a row's action closes that row.
- Any other table edit leaves every flag alone, so a row the user opened stays open while its value is cleared.
- After an edit made in the textarea or by picking a prebuilt build, the page keeps one flag per parsed step: a
  row stays open if it was open or its step now sets one of those fields, and flags past the last step are
  dropped.
- Text that does not parse leaves the flags unchanged.
- The table is mounted only in Table view and only while the text parses, but the flags survive switching
  between editor views, and the text going unparseable and back.

The first row edits `start`: the rally node, one villager
count and node per pair (a node used by another pair is not offered), add and delete for pairs, and a
Customize button that inserts the civ's default `start` while the order has none; the table does not check
that the counts sum to the civ's total, and the issues list reports that. Every row, the start row included, is a table row with its labels inline and wrapping. An edit builds the new order
and sets `text` to `formatBuildOrderText(order)`, so a table edit drops comments and blank lines and keeps
`start`; typing in the textarea never rewrites the text. While the text does not parse, the table view shows
a notice (`step-table-unavailable`) holding the first parse issue's message instead of the table, and the
toggle stays usable. Id selects list the choices of the data of the text's civ (a unit select lists what the row's producer can make, a
research `at` select lists the buildings that research the tech); a pasted id the choices do not list shows as
an extra selected `<id> (unknown)` choice that the table leaves alone, and the issues list reports it under
the editor view. Number fields take unsigned integers (`move` count also takes `all`, and the trigger time is
whole seconds); clearing an optional number field omits it, while an empty or invalid entry in a required
field leaves the step as it was. Bounds are checked when the input settles, not in the table. An edit while a run
is in flight keeps the shown result until a newer run lands.

Once a result is shown, the table view adds a run cell as the first cell of every step row; the help dialog explains the step kinds, and the
page shows no legend of them in any editor view. The cell has a left border in the step's kind colour (age up, research, military,
villager, building, economy; any other step has a border with no colour and no badge), a kind badge, and, when the step
lines up with a step of the shown run, its started and finished times (`m:ss`, `ongoing` for a step still under way, an
en dash for one that never started), the time it waited and what blocked it. The cell labels the three times Started, Finished and Waited; a `waiting` or `not-reached` step has no Waited label and reads `still waiting` in place of a time. A step that waited lists each thing it waited for, named
by what it was (such as `50 gold` or `a free Archery Range`), with a non-zero time as `<what> <m:ss>`, in the order the result records them and joined with `, `; an entry
with no time is left out. A `waiting` step ends with `still waiting for <what>`, or with `still waiting on <cause>` when the result names no `waitingFor` for it, and
a `not-reached` step reads `not reached (<cause>)`. A `skipped` step (one whose `skip after Ns` ran out before it started) has an en dash for Finished, its wait as Waited, and ends with `skipped at <m:ss> (<cause>)`, the skip time and what it last waited on. The popover's `Blocked by:` part, for a step that has a popover, shows the same text. A cell whose step is `waiting` or `not-reached`,
or waited 60 s or longer, has a warning background, except a `skipped` step, which never has one, however long it waited. A repeated step (one the result expanded into two or more copies) shows one combined run in the same cells: Started is the earliest copy start, Finished the latest completed copy's finish once every copy has completed or been skipped and at least one completed (`ongoing` while a copy is in progress and no copy is waiting or not reached, an en dash while any copy is waiting or not reached, or when every copy was skipped), Waited the sum of the copies' waits, the status the least advanced copy's (a skipped copy counts as advanced as a completed one, and among copies equally advanced the earlier copy's status is taken), and the warning background also applies when the summed wait is 60 s or longer. `Blocked by` on a combined row lists the waits of all copies merged by what they waited for with their times added, in first-seen order, and for a `waiting`, `not-reached` or `skipped` combined row ends with the first copy of that status's `still waiting ...`, `not reached (<cause>)` or `skipped at ...` text. Below the combined run the cell reads `<done> of <n> done` (copies completed or skipped) and a closed `Each copy` list that opens with Enter or Space from its summary and gives each copy's started, finished, waited and blocked-by. The start row has an empty first cell. Steps line up by their
canonical text (`formatBuildStep`) and by submitted step, not by result entry (a repeated step is one step with several copies): the longest common run of identical steps at the top of the build and then at the
bottom match the shown run's steps, and every step between them has no times. Editing one step leaves the other steps their
times; choosing another build in the select, or opening one, leaves no step any times. A step with no times still shows its kind. The kind comes from the step alone: a `build` of a landmark is Age up (so a landmark of a later age than the current one still reads Age up), any other `build` is Building, a `research` of an age-up technology (an Abbasid wing, listed in the catalog's `ageUpTechs`) is Age up too, any other `research` is Research, a `produce` of a villager is Villager and of any other unit is Military, and a `move`, `rally` or `pause` is Economy; the colours are blue for age up, cyan for research, red for military, green for villager, grey for building and light grey for economy. The kind colour is independent of the warning background.

A 200 draws five line charts, each with a series legend titled "Series" (one toggle button per series):

| chart | series keys | series names |
|---|---|---|
| Units produced (Units view) | each `unitsProduced` `baseId`, in order of first appearance (one line per unit line, every tier summed) | the entry's `lineName` |
| Gather rates (Rate view) | `food`, `wood`, `gold`, `stone` | `Food`, `Wood`, `Gold`, `Stone` |
| Gathered resources | `food`, `wood`, `gold`, `stone` | `Food`, `Wood`, `Gold`, `Stone` |
| Floating resources | `food`, `wood`, `gold`, `stone` | `Food`, `Wood`, `Gold`, `Stone` |
| Population | `population` (the run's `spawnedPopulation`) | `Population` |

The table lists each chart's default view. Gather rates and Units produced each have a two-option view toggle
(`chart-view-toggle`, buttons `chart-view-option` with `aria-pressed`); the other three charts, Population included, have none. Gather rates offers
Rate (the default, `gatherRates`, y axis label `Per minute`) and Villagers (`gatherers`, keys and names as the resource rows, y axis
label `Villagers`). Units produced offers Units (the default, y axis label `Count`) and Buildings (each `productionBuildings`
entry, key `baseId`, name `name`, in result order, y axis label `Buildings`). The choice is not stored and resets on reload. A
chart draws one to three runs, each at a position 1, 2 or 3, and every run follows the view, drawn from its own `gatherers`, unit lines or `productionBuildings`; the page draws the shown result as the one run, at position 1.
In the Buildings view each line is drawn at or a small amount above its true count (a different amount per visible building, none for the first, the same at every time, always below half a building), so buildings with equal counts do not draw on top of each other; the y axis shows whole numbers only and the tooltip shows each building's true count. A building has the same offset in every run that has it, whatever its position, and a building hidden in the legend takes no offset.

Population chart: the Population chart (`chart-population`, y axis label `Population`) draws one line, `spawnedPopulation`. It also draws one population cap mark (`chart-time-mark`, with `data-at` and `data-label`) when the current run's `populationCapReachedAt` is not `null` (an `at` of 0 counts as reached): a solid 2 px `#a52a2a` vertical line at that time, labelled at the bottom of the plot `Population cap <m:ss>` (for example `Population cap 18:15`), the label to the right of the line unless its estimated width (8 px per character, wider than the drawn text) would pass the plot's right edge, and then to its left. The Units produced chart (`chart-units-produced`) draws the same mark, at the same time and in the same style, in both its Units and Buildings views, because the view toggle changes only its series and y axis label; no other chart draws a mark, and a run whose cap is not reached draws none on any chart. On both charts each run that reached the cap has one mark, each with `data-run` set to the run's position and drawn in the run's dash; only the run being edited carries the label, the others have `Population cap <m:ss> (<position>. <name>)` as a hover title. The page draws one run, so one mark. The mark is not a marker kind and not an entry of the marker control, so it is not in the Markers legend, and it is not focusable.

Upgrade dots: in the Units view only, each unit line that the run produced carries one filled dot (`chart-upgrade-dot`) for each upgrade of that line the run researched, which is each `markers` entry whose `unit` names the line (`veteran-spearmen` for the Spearman line). The dot sits on the line at its value at the marker's time, with the marker's label and time as its hover title, in the line's colour with a white outline and above the lines, so two upgrades at one instant draw two dots at one point. An upgrade of a line the run never produced has no dot, judged per run. Each other drawn run's upgrades of a line it produced are rings (`chart-run-upgrade-dot` with `data-run`, white fill, an outline in the line's colour in that run's dash, titled `<label> (<position>. <name>) <m:ss>`) on that run's line; where rings and a dot share a point all show, the rings drawn first (position 3, then 2, then 1) and the filled dot of the run being edited on top. Each dot and each ring also shows its tier name as visible text beside it (`chart-upgrade-tier` for a dot, `chart-run-upgrade-tier` with `data-run` for a ring, the ring's text fainter, both in the line's colour): the upgrade id's first word with its first letter upper-cased when the id has more hyphen-separated words than the unit's id (`Veteran` for `veteran-longbowmen`, `Early` for `early-men-at-arms`), and `Upgrade` otherwise (`men-at-arms`). The text sits to the right of its dot, or to its left when it would cross the plot's right edge; tier texts on one chart (of dots and rings alike) whose boxes would overlap where each sits alone, whether their dots share a point or only lie a few pixels apart, are moved apart into a stack of one row each around their dots' mean height, the higher dot's text on top, and a text or stack stays inside the plot's top and bottom edges. A text is drawn exactly when its dot or ring is. Hiding a line in the series legend hides its dots and rings, and showing it brings them back. The marker control's `Unit tier` item hides only that kind's vertical lines, not the dots, and another run's upgrades draw no vertical line. A dot or ring outside a zoom window is not drawn, and the Buildings view draws none.

A run's line for a series has the data key `runKey(position, key)`: the bare key at position 1, and `m<position>:<key>` at 2 and 3; its `data-series` is that data key. Position 1 draws solid, position 2 dashed `6 4` and position 3 dotted `2 3`, in the series' colour, whatever the number of runs. A series' colour is the palette colour at its place in the union of the runs' keys (the first run's keys in order, then each later run's new keys), so the same key has one colour in every run. A run's keys, dash and `data-run` come from its own position, so a run at position 2 on its own still draws `m2:` keys dashed. Clicking a legend item hides that series (the item is dimmed) and clicking
it again restores it; the item's `aria-pressed` is `"true"` while its series is shown and `"false"` while it is hidden, the same meaning as the marker control's; the legend has one item per series key in the union, named without a suffix, and hides and restores that key in every run; its swatch takes the line style of the lowest position that has the key. A line's name is the series name alone when fewer than two runs are drawn and `<series name> (<position>. <run name>)` when two or more are. The tooltip lists every drawn run's series. Each chart also draws the run being edited's `markers` as solid vertical lines in their kind colour. By default only `age-up` markers carry a
text label `<label> <m:ss>` (for example `Castle 13:24`) above the plot, stacked in rows by their measured width so each stays
readable. A marker without a text label stays a line and shows `<label> <m:ss>` as a hover title. Tooltip values are shown rounded to
at most 1 decimal place. Charts have no marker legend of their own; the marker control below is the only one. The population cap mark, on the Units produced and Population charts alike, is not a marker: hiding every kind in the control, hovering or focusing an entry, and a run with no markers all leave it drawn where it was.

Run legend: when two or more runs are drawn a chart has one run legend (`chart-run-legend`) after the series legend, one entry (`chart-run-legend-item`, with `data-run` and `data-line-style`) per drawn run reading `<position>. <name>` with a swatch in that run's line style. A run is drawn while one of its lines is shown or one of its age-up markers is drawn inside the window, so hiding every line through the series legend removes the entry of a run with no age-up marker drawn, and showing a series restores it. A chart with one drawn run has no run legend.

Marker control: one control titled "Markers" sits above the chart table, shared by all the charts, inside `results-last-good` so it dims with them. It stays at the top of the Results column's view while that column scrolls, drawn over the charts beneath it, so it works against every chart and not only the first; only this control sticks, and each chart's own legends and zoom bar scroll with their chart. Tabbing to or scrolling to a chart control keeps it clear of the stuck control, and a run with no markers draws no control and leaves no space for one. It lists one
entry per marker kind present in the shown run's markers, in the order `Age-up` (`#b8860b`), `Economy` (`#008080`), `Unit tier` (`#c43bb0`), `Blacksmith` (`#5f7d8c`)
and `Other` (`#6b6bd6`), each a button named `<kind> markers`; a run with no markers draws neither lines nor the control. Clicking an entry, or
pressing Enter or Space on it, hides that kind's vertical lines and their labels on every chart at once and clicking again restores them; focus stays on the entry.
`aria-pressed` means shown: `"true"` while the kind is drawn and `"false"` while it is hidden, and a hidden entry is dimmed. Hovering or focusing an entry
labels that kind's markers on every chart in place of the age-up labels (the age-up labels return when no entry is hovered or focused, and a hovered entry wins over a focused one).
A hovered or focused hidden kind has nothing to label, so the age-up labels show instead; with the `Age-up` kind hidden and no entry hovered or focused, no chart shows a
label. Each other drawn run's `age-up` markers (no other kind) are drawn as vertical lines (`chart-run-marker`) in the age-up colour in that run's dash without text labels (hover title `<age> (<position>. <name>) <m:ss>`) and follow the `Age-up` toggle: hiding that kind hides them too, unless
the run being edited has no age-up marker, when they always show. The control lists only the run being edited's kinds, and changes nothing else: not the series, the step
band, the upgrade dots or any zoom; clicking a series legend item does not hide markers. The hidden kinds are not stored: they survive a new run, a view toggle, collapsing,
reordering and zooming, and a kind that leaves a later run and returns is still hidden. They reset on reload. The entries come after the info messages toggle and
before the first chart's drag handle in the Tab order, and the control has no arrow-key handling.

Messages come from `warnings` and `notes`, `warnings` entries first.
Those of severity `warning` appear in a warnings list. Those of severity `info` sit behind a toggle reading
"Show N info messages" ("Show 1 info message" for one); clicking it lists them and the toggle reads
"Hide info messages". The toggle starts collapsed on page load and keeps its state across later runs. Each
message shows its `message` text only. Messages of severity `debug` are not shown, and the page has no control to show them. With no message of a severity there is no list for it.

Chart table: Results draws the charts as one table (`chart-table`, labelled `Results charts`) under the marker control, and the table has
no header row of its own. Each chart is a row group (its chart id as `data-testid`) of a header row (`chart-header-row`) and a body row (`chart-body-row`), the
title is the row group's header cell, and the four columns are fixed: the drag handle, the title, the collapse caret and the view toggle. Every chart's handle,
title, caret and toggle therefore line up in their columns, whatever mix of charts is collapsed or expanded, at 1200 px and wider. The table never makes the Results
column scroll sideways, and each plot fills the width of its body row. The key results panel is outside the table. A chart's header row (not its body row) takes a light grey background while the pointer is over it, on devices that hover, and while an element in it shows the keyboard focus ring; a mouse click on a button in it leaves no tint, and the dragged chart's header row has none during a drag.

Chart controls: each chart's header row holds, in order, a drag handle (`chart-drag-handle`, a grip button labelled
"Reorder <title> chart"), the title, a collapse caret (`chart-collapse`) and, on Gather rates and Units produced, the view toggle.
Collapsing a chart hides its body row (the zoom bar, the plot, the series legend and the run legend), so a collapsed chart is exactly its header row; the handle, the
title, the caret and the view toggle stay visible and usable. The hidden series, the chosen view and the zoom window
survive a collapse and a move, and a collapsed chart draws no step band or markers while the others keep
theirs. The caret flips between "Collapse <title> chart" and "Expand <title> chart", is toggled by click, Enter or Space, and
keeps focus. A chart is reordered by dragging its handle with the primary mouse button, or with ArrowUp and ArrowDown while the
handle is focused; other keys do nothing, and the arrow keys do nothing while a pointer drag is in progress (from pointer down until it ends). A drag starts after the pointer has moved 4px; from then the moved chart's rows are dimmed and follow the pointer vertically, a horizontal
line (`chart-drop-indicator`) marks the slot the chart will land in (also its own slot, when nothing would change), and the order stays unchanged until the
drop, which places the chart where the pointer's height puts it among the other charts. Escape or a cancelled pointer ends the
drag with no change, and a touch drag that starts on the handle does not scroll the page. A collapsed chart reorders like an expanded one. After a
move that changes the order, the moved chart's handle has focus and a visually hidden status (`chart-order-status`) names the chart
and its new position out of five; ArrowUp on the first chart and ArrowDown on the last change nothing and announce nothing. A
visually hidden help text (`chart-reorder-help`) describes the handle's drag and arrow-key use. The default order is Units produced, Gather rates,
Gathered resources, Floating resources, Population, all expanded. The layout is kept in `localStorage` under `aoe4-build-order.chart-layout`
as `{ version, order, collapsed }` and applied after the page loads, so the first paint is the default layout. `collapsed`
holds chart ids and, when the key results panel is collapsed, `key-results`; `order` holds chart ids only. A stored value
that is not valid JSON or has another version gives the default layout; unknown and duplicate ids are dropped and a missing id
is appended to the order (a stored layout that lacks the Population chart gets it appended last). Loading the page writes nothing: with nothing stored the key stays unset until a chart or the key
results panel is moved or collapsed. When the store is unavailable or blocked, the layout lasts for the page session and no error is shown.

Zoom: each chart has its own time window, which starts as the whole game. Pressing the primary mouse button inside a chart's plot area (the grid, not the axes, the
marker label rows, the legends or the zoom bar; the population cap mark's bottom label, on either chart, is inside the grid, so a press on it starts a selection) and dragging selects a stretch of time. Nothing happens until the pointer has moved 4 px; then a grey
band (`chart-zoom-selection`) follows the pointer, and on release the chart zooms to the selected seconds, rounded to whole seconds. A selection shorter than 30 s, or one
that spans the whole game, changes nothing, and the band is gone after every release. Selecting inside a zoomed chart zooms further, and Reset still returns to the whole
game, not to the previous window. Escape, a cancelled pointer or a lost pointer capture during a selection removes the band and keeps the window. A collapsed chart has no plot to select in.

While a chart is zoomed its x axis spans the window and its lines draw only the samples in it, reaching both edges; the y axis fits them. A marker, upgrade dot, ring or other run's age-up
outside the window is not drawn, the population cap mark is drawn on a chart only while its time is inside that chart's window (both edges included) and its label side is judged against that window, marker labels are placed within the window, and the highlighted step span is cut to the window (and absent when it
lies wholly outside). The chart's row group carries `data-zoom-from` and `data-zoom-to` in whole seconds. A zoom bar (`chart-zoom-bar`) appears above the plot only
while the chart is zoomed. It shows the range as `<m:ss> to <m:ss>` (`chart-zoom-range`), the buttons `Show earlier in <title> chart` and `Show later in <title> chart`
(`chart-zoom-pan-earlier`, `chart-zoom-pan-later`) and `Reset zoom` (`chart-zoom-reset`, named `Reset <title> chart zoom`). A pan button moves the window by half its length. At the
start or end of the game the matching button is dimmed and does nothing, and it stays focusable (`aria-disabled`, not `disabled`). Dragging inside a zoomed chart's plot area with Shift held
pans instead: after 4 px the window follows the pointer, release keeps the new window, and Escape or a cancelled pointer restores the window from before the drag; with the
chart not zoomed, Shift and drag does nothing. Reset, by click, Enter or Space, shows the whole game again, removes the zoom bar and moves focus to that chart's collapse caret.

Zooming one chart changes no other chart, the step highlight, which marker kinds are hidden or any series' hidden state. A chart's window survives collapsing and expanding, reordering,
the view toggle and a new run; when a new run changes the game's length the window is cut to the new length, and when nothing usable is left (the
window starts at or past the end, is shorter than 30 s, or covers the whole game) the chart is unzoomed. Windows are not stored, so every chart shows the whole game after a reload. Zoom, pan and
Reset work while the charts are dimmed. In a zoomed chart the Tab order is the handle, the caret and the view toggle of its header row, then Show earlier, Show later and Reset
zoom (the range text takes no focus), then the plot's own stops, then the series legend. There is no keyboard way to select a range, and Escape outside a drag does nothing.

Data patch line: directly under the "Results" heading, whenever the Results column shows and with no run needed, the line `Game data: patch <patch>` (`data-patch`) names the game patch of the data this page was built with (the snapshot's `source.patch`, the catalog's `dataPatch`). The catalogs of both civs share one patch, so it is the same on every build and set, whatever the civ.

Key results panel: under the data patch line, a "Key results" title row (`compare-heading`) holds a collapse caret
(`compare-collapse`). Collapsing the panel hides the compare table; the title row stays. Its collapsed state is part of the chart
layout above, so it survives a reload. The page has no pin: nothing keeps a run for later, and a value an older version of the page stored in `localStorage` under
`aoe4-build-order.pinned-run` is never read, run, shown or cleared. A reload runs only the build or set the address names with `?s=`, `?n=` or `?b=` (the first build when it names none), and restores no run from storage.

The step table, and the text view's gutter annotations, double as the annotated build order for the charts. Pointing at a row, or focusing a control in it, highlights the row and shades that step's span, from Started to Finished, on every chart (a repeated step shades one span from the first copy's Started to the last started copy's Finished, covering the gaps between copies; a copy that has not started adds nothing, and the span shows once any copy has started, even while the row reads waiting or not reached); an in-progress step's span runs to the end of the run, a step that starts and finishes in the same second shows as one vertical line, and a waiting or not-reached step none of whose copies has started, or a row with no run times, shows no band. Pointing at or focusing the start row shades nothing. Moving off the row, or running again, clears the shading. Moving focus between controls of one row keeps it. While the result is stale, a row that still has its times still shades its span.

A run's name in a column header comes from the shown result's input: the name of the entry selected when that input was sent if its text equals the input exactly, else the name of the first entry whose text does (an opened build by its stored name, without the ` (<id>)` of its select label), else `<name> (edited)` for the selected entry,
and `Custom build` when no entry is selected.

The charts (`results-last-good`) and the step table's run cells dim together whenever the shown result no longer
describes the live input:

- Its text or its duration differs from the live text or duration. That includes the 500 ms before the input
  settles and while the page is `updating`.
- The page status is `invalid`, `rejected` or `failed`.
- A change to the select alone does not dim.

`results-last-good` carries `aria-describedby="auto-run-status"` only while it is dimmed and the status text is not
empty, so it is absent while an edit to a current result waits the 500 ms to settle.

When a chart draws more than one run, its x axis covers the union of the runs' sample times; a run's line has a gap at times outside its own run.

Once a run has a result, the key results table (`compare-key-numbers`) lists the runs side by side: one column per run, 1 to 3. With a set open there is one run per member, in position order, and an unavailable member keeps its position. With no set there is one run, the shown result, at position 1. No table shows until a run has a result. The first column is the key number; each other column header (`th`, with `data-position`) reads `<position>. <name>`, and while a set is open the active member's header also reads `(editing)` (with no set no header is marked). The table lists up to seven rows (`data-key`): military spent at
10, 15 and 20 minutes (`military-600`, `military-900`, `military-1200`; the cumulative `spent.military` at the
sample at that time), the Feudal, Castle and Imperial times (`age-2`, `age-3`, `age-4`; the `reachedAt` of that
age) and the time the population cap was reached (`pop-cap`). A row is omitted when no run has a value for
it. Each value cell (`compare-cell`, with `data-position`) reads the formatted number: whole resources for military, `m:ss` for a time. A missing value reads `run ends at <m:ss>` (that run's own duration) for a military time past the end of the run and
`not reached` for an age or the population cap that never happened. A run whose result is still coming reads `…`, an unavailable member `unavailable`, and a member whose run was refused or failed `could not run`. A member other than the active one is run on its own build and duration; the active member shows the shown result only while it was produced for that member, so just after a member switch its column reads `…` until its run lands.

When two or more runs have a value in a row, the cells holding the best value carry `data-best="true"` and read green (`text-success`): the most military spent, the earliest time. Every run tied for the best is marked, a run without a value is never marked, and a row with one value (or one run) marks nothing. The table shows no delta. The table keeps the last numbers while the input is invalid, rejected or failed, and is not dimmed. When every row is omitted the table
is replaced by `compare-empty` reading "Nothing to compare yet". The table sits in a horizontally scrolling wrapper
(`compare-scroll`).

A 400 shows every returned issue's `message` (each starts with the step or field it applies to, such as `steps[2]` or `inputs.durationSeconds`, or with `build order:` or `request:` for whole-body problems; the route never names a line) under the editor view and keeps any earlier result on Results, dimmed; that rejected request is not sent again. With no earlier result, Results shows its heading and the compare panel, which shows no compare table until a run has a result (with a set open, another member's result is enough).
When the body has `omittedIssues`, the list ends with one more item, "N more issues not shown." Any
other HTTP failure shows "The simulation could not be run (HTTP <status>)."; a request or response-body
error shows "The simulation could not be run. Please try again."

Prebuilt builds live in `data/aoe4-build-order/builds/`, one `BuildOrder` JSON file per build, each with a
`source`. Every prebuilt build is paste-representable: it re-parses from its own paste text to the same
`start` and `steps`, and with the same `civ`. At default inputs, with depletion on, every English prebuilt build meets this bar: at 1200 s and
at 3600 s no step is `waiting`, every non-reaction step has started, and a `not-reached` reaction has
`waitingOn: 'trigger'`; at both horizons every gold deposit that has run out has a `move all` reaction from it
whose `startedAt` is its `depletedAt`, and no gold warning has severity `warning`; no `farm-idle` warning
appears at 1200 s, 1800 s or 3600 s; and every `node-depleted` warning through 1800 s has `idleVillagers` 0. Each English build also meets its production floors and floating cap at 1200 s:
villager and unit counts and a food rate at least the build's row in
`lib/aoe4-build-order/production-floors.ts`, and each floating resource at most that file's cap. Each build
named with `1TC` has a `whenever gold runs out move all gold to gold#2` reaction as its first reaction.

The two Abbasid prebuilt builds have no production-floors row and run their own bars, not the long-horizon
bars above, at default inputs on Abbasid data. The Dark Age opening, at a Dark Age horizon: every non-reaction
step has started, no step is `waiting`, there is no `step-stuck` warning, and the age is unchanged, though it
builds the House of Wisdom (which completes at its own time without an age-up). The Eco Wing 2TC ages up and
ends at its second town center: at a horizon past it every non-reaction step has started, no step is `waiting`,
there is no `step-stuck` warning, and its `economic-wing` research step is the one whose completion produces the
Feudal age entry and its age-up marker. It also meets a reference check against its guide: Feudal is reached
within 15 s of the guide's Feudal time, with the villager count at that time within 1 of the guide's.

The six prebuilt builds are `ENG 1TC`, `ENG Knight/Longbow (King's Palace)`, `ENG Spear/Longbow into
MAA/Crossbow`, `ENG 1TC Council Hall` and the Abbasid `Abbasid Dark Age opening` and `Abbasid Eco Wing 2TC`.

## Searching from the page

The editor toggle's third button, Search (`editor-view-search`), shows the Search view (`search-panel`) in place of the text editor and the step table: a search form, a template body, the run controls and the results table. The template grammar, the scoring and the optimizer are described in [the build search doc](aoe4-build-order-search.md); this section covers only the page.

The first time the Search view is opened in a page load, a stored template wins (see below); only when none is stored or the stored value is not a valid template record does the template body start as the current editor text and the form's duration as the page duration in m:ss (20:00 when the page duration is invalid), the other form fields starting at the search defaults with no hole rows. Later opens keep the form and body as they were left. `Copy build into the template` replaces the body with the current editor text, after a `Replace the template text?` confirm when the body differs; it leaves the form alone. The form, the body and the run survive switching views and choosing or opening builds and sets; the toggle button reads `Search (running)` while a run is in flight, whichever view shows, and `Search` again once it ends. The form and the template body are kept in `localStorage` under `aoe4-build-order.search-template`, written 500 ms after the last change to the form or body (a new change restarts the wait); what is stored is the composed template text, the form's `#search` lines followed by the body. A panel that only seeded from the editor writes nothing, so the next load seeds from the then-current editor text. A page load restores the stored text by moving its `#search` lines back into the form, so a reload keeps what the form can read and loses the rest as `Move #search lines to the form` does. A hole row with a name and no values and a cleared scalar field (budget, seed, duration, stall, score times, the float fields) come back as `#search` lines in the body, with no issue until Run, which shows the issue at that body line; the cleared field shows its default value. Two hole rows with one name come back as one row holding the later row's values and start. A row with neither name nor values is not kept. A row with values but no name, or a name that holds a space, comes back with its first word as the name and the rest as the values, or as a `#search` line in the body when no value word is left. The run and its results do not survive a reload. The store is one slot per browser, so with two tabs open the last write wins.

Under the form, a visible `Holes` heading and a short hint show at all times: a hole is written as `{NAME}` (its name in braces) in the template body, and `Copy build into the template` does not add holes. With no hole rows the group shows the line `No holes yet. Add one to search over a number.`; with one or more rows it shows the labels `Name`, `Values` (with the example `(e.g. 6..25)`) and `Start` above the row's three inputs. The labels are not focusable, and each input keeps its own accessible name.

Each hole row shows how many times the body uses its name, beside its inputs (`search-hole-uses`, `<n> use` or `<n> uses`, `0 uses` for a name the body never uses). A use is a name inside a `{...}` or `@{...}` expression, or in an `#if` or `#repeat` expression, counted the way the parser reads the line (two `{N}` on a line count 2); a line the template grammar rejects on its own counts nothing (each line is read apart from the others, so a line rejected only for where it sits, such as a block nested too deep, still counts). A row with an empty name (after trimming) shows no count and highlights nothing, and two rows with the same name show the same count. The labels row keeps an empty cell for the count column. While any of a row's three inputs or its Remove button has focus, the body's gutter marks every line that uses the row's name (`data-hole-use`, a background colour of its own, apart from the issue mark, so a line with both shows both); moving focus out of the row, or pressing Remove, clears the marks, and moving between the row's own controls keeps them. The marks follow the text in the body, not the last run, and they set no invalid state on the body or its gutter. The counts are text, not focusable.

Beside the Budget field, `search-combinations` shows how many points the hole rows' values give together: the product of the number of values each row's values text gives, `1` with no rows, or `—` when any row's values are empty or do not parse (a row with no name and no values counts as a row). A count up to 1e15 is shown with thousands separators; a larger one is shown as a mantissa and exponent such as `1.23e+16`. When the Budget text is a whole number (decimal digits only after trimming) and the count is at or below it, the element carries `data-fits="true"` and its text says every combination fits in that budget; otherwise it has no `data-fits` and no such statement.

Run composes the form's `#search` lines and the body into one template and runs the search in a Web Worker on the game data bundled with the page; the worker is loaded on the first Run, not at page load, and the page stays usable while it runs. While it runs, Run reads Stop. The results table fills as the search goes: rows best first, each showing its rank, the value of each hole in declaration order, the score, each spend term, the float penalty, and the time each constrained age was reached. Above the table, `Evaluated <n> of <budget>` (just `Evaluated <n>` until the first progress arrives), after the run the stop reason, and the rejected candidates counted by kind. Each hole row also lists, under its inputs and as the search goes, every value of that hole as `<value>: <best score>`, the best accepted score among the candidates evaluated so far with that value, rounded to 2 decimals like the table's scores. A value no accepted candidate has, including one not tried yet, reads `<value>: —`. The value with the highest best score is shown in bold, and so is every value tied for it; when every value reads `—` none is. The scores come from the same run as the results table, so they clear and refill exactly when the table does (a new Run clears them, a failed run keeps them with the table), and a row with no name, or whose name matches no hole of the run (renamed or removed after the run), shows none. While no candidate has been accepted, the table reads `No candidate met the constraints yet.` and Apply and Add to set are disabled. Stop ends the run at once and keeps the table and the count, with the stop reason `Stopped before the budget was used up.`; the results table scrolls sideways inside its own box when it is wider than the Build column.

The template is checked only when Run is pressed. Its issues list under the form: an issue on a form line names that field and marks it, and an issue in the body reads `line <n>: <message>` with `n` the body line and marks that line in the body's gutter; the previous table is cleared and Run shows again. A `#search` line typed into the body is an issue at its line (nothing runs), and `Move #search lines to the form` moves each readable one into its form field; the button is disabled when the body has none. Enter in a form field neither runs the search nor submits anything.

Apply (enabled once a row exists, during a run too) takes the best row shown at that moment: it sets the page duration to the template's duration and the editor text to the row's build, switches to the Text view and runs the build through the simulate route at once, with no confirm; the select then shows `(edited)` for a saved or prebuilt build.

Apply also marks the template-driven lines of the applied build in the text view's gutter: each line a hole drives gets a bar under its gutter cell and a popover line `NAME=value (values)` for each hole it uses, in hole name order (code-unit order), once per hole, where `value` is the value the applied build has and `values` is the hole row's values text as searched (for example `6..25`). A line counts as driven by a hole when the hole is used in the line's `{...}` or `@{...}`, or in the `#if` or `#repeat` expression of a block around it, so every copy a `#repeat` writes is marked; a line no hole drives has no mark. The marks describe the searched run (its template, not the form as edited since) and show before any simulate result arrives. They show only while the selected entry and the editor text are the ones they were made for. Once shown, the first edit of the editor text, or selecting another entry, removes them for good; selecting the original entry again does not bring them back. They are not kept across a reload.

Add to set saves the best row as a named build and adds it to a set. Its name is the form's name, trimmed, or when that is empty `<selected build> search best`, cut to the saved-name limit; its duration is the template's. While the save is in flight the button reads `Adding…` and is disabled, and the build select and the set buttons are disabled too. The saved build joins My builds, as a Save as copy does, without being selected, and the editor text and duration do not change. Then:

- With an open set this browser owns (it is in My sets and its edit key was not refused) that has room for another member, the set is saved with the new build appended after its members, keeping its name, and reopens with the new build as the active member. When the editor shows `(edited)`, the `Discard your edits to "<label>"?` confirm comes first, since reopening the set replaces the editor text; cancel does nothing.
- Otherwise (no open set, a shared set, or a full set) the New set form opens with the selected build as its first member when that is a saved named build and the new build after it, or with the new build alone; the open set is not changed. No confirm is asked here (saving the new set asks the discard confirm when the editor is edited, as New set always does). A New set or Edit set form already open is replaced by this one, discarding what was typed in it, and focus moves to the new form's set name field.

Add to set also keeps the marks of the best row for the new build, under the same rules as Apply's, when the saved build loads with exactly the added text: every later load of a saved build formats its stored order, which drops blank lines and rewrites each step in its canonical form, and marks are tied to lines, so a best whose text differs after that formatting gets no marks. The marks show when the new build is selected: right after the set reopens on the append path, or when the user selects it on the New set path. They do not show before then, and an edit of the text the editor held when Add to set ran, or selecting other entries first, does not remove them; once shown, they clear as Apply's do. A failed save, or a declined discard confirm, sets none.

A failed save shows `The best build could not be saved.` under the run controls, or for a 429 reply the save flow's rate-limit message that names the wait, and changes nothing else. A failed set update shows `The best build was saved to My builds but not added to the set.`; the build stays in My builds and the set keeps its members. The message clears when the next Add to set starts. Apply and Add to set do nothing while a build or set is loading, a set is saving, or an Add to set is in flight.

The Search view's Tab order is the form fields (duration, score category, score times, float weight, float from, float to, the three age deadlines, stall, budget, seed, name), the hole rows top to bottom (name, values, start, remove), `Add hole`, `Move #search lines to the form`, the body, `Copy build into the template`, Run or Stop, Apply, Add to set, then the table. The hole use counts and the combination count are plain text and take no Tab stop.

## Help dialog

The page title's heading row holds the `h1` and, beside it on one line, a `How this page works` button (`help-open`), inside the page section. The button comes before the run
bar's controls in the DOM and Tab order. It is always enabled, with no result, invalid text or a run in flight, and clicking it, or pressing Enter or Space on it, starts no run
and changes no page state.

The button opens a modal dialog (`help-modal`, a native `<dialog>` titled `How this page works`) that explains the page: the editor views, the step kinds with their legend
(`step-kind-legend`, which is shown only in the dialog), the yellow tint and what `Blocked by` lists, the charts, comparing the builds of a set, saving, and, in its last section, how close the simulator is to published
guides, with numbers read from the committed `data/aoe4-build-order/guides/summary.json` and not computed by the page.
This doc does not repeat the dialog's text.
While the dialog is open the page behind it is inert, focus is on its Close button (`help-close`, the first control in the dialog), and Tab and Shift+Tab move among the
dialog's own controls only. Its content scrolls inside the dialog and starts at the top on every open. The Close button, Escape, or a click on the backdrop outside the dialog's box
closes it, and focus returns to the `How this page works` button; a click inside the dialog does not close it. The content is the same on every open, and the dialog keeps nothing
between opens. The server render includes the dialog closed.

## Saving a build and opening it by link

The run bar has three save buttons. Save as copy (`save-build-copy`) is shown for every entry, templates and opened
links included, and Save a new version (`save-build`) and Rename (`rename-build`) only for one of My builds whose
edit secret this browser holds. Save as copy and Save a new version are enabled only while the shown result matches
the settled input (status `current`), the input converts, and no save and no build load is in flight; Save a new
version also needs the build to be edited. Rename is described below. A save
stores the parsed build order, not the raw text, and the duration, so comments and blank lines are not kept when
the build is opened elsewhere.

Save as copy opens a small form (`save-copy-form`) with the name (`save-copy-name`, labelled `Name of the copy`)
prefilled as `<name> (copy)`, cut to fit the name cap, where `<name>` is the selected entry's name, or `Custom
build` when no entry is selected. The trimmed name must be 1 to 100 characters; otherwise the field shows `Enter a
name of 1 to 100 characters.` (`save-copy-name-error`) and Save copy (`save-copy-submit`) is disabled. Enter in
the name or Save copy saves; Escape or Cancel (`save-copy-cancel`) closes the form and returns focus to Save as
copy. The form closes when the save starts, and choosing another entry closes it. Each copy is a new named build
with a new id, even for the same content. It becomes the newest of My builds and is selected, and the address gets
`n=<id>`, which closes a set that is open; when the settled input changed while the save was in flight (an edit or
a member switch), the new build is only added to My builds and an open set stays open.

Save a new version replaces the selected build with the shown text and duration, keeping its name, and the build
is no longer edited. With a set open it saves the active member and the address keeps `s=<id>`. A second tab or another browser that saved the build first makes the update fail with `This
build changed somewhere else. Choose it again to get the latest version, or save a copy.`, and Save a new version
stays disabled until the build is chosen again, which loads the latest version.

Rename opens a small form (`rename-form`, group name `Rename`) with the name (`rename-name`, labelled `New name`)
prefilled with the build's current name, focused with its text selected. The trimmed name must be 1 to 100
characters, otherwise the field shows `Enter a name of 1 to 100 characters.` (`rename-name-error`). Save name
(`rename-submit`) is disabled while the trimmed name is invalid or equals the current name, and it is never named
`Rename`. Enter in the name or Save name renames when Save name is enabled; Escape or Cancel (`rename-cancel`)
closes the form without a request and returns focus to Rename. Opening Rename closes the Save as copy form and the
reverse, and choosing another entry closes either. Rename is enabled when no save and no build load is in flight,
the build is not locked by a conflict, and the build has a loaded revision. A stale run, a text that does not
convert and an edited build do not disable it, and a rename leaves an edited build edited. Save name is enabled
under the same conditions, for a valid changed name.

The form closes when the rename starts. The rename changes only the name: the id, the address and the stored edit
key stay, and `?n=<id>` opens the build under its new name. On success the option, the run name, the key results column
headers and the stored My builds list show the new name, the status reads `Renamed` and the link shows; a later
rename or Save a new version uses the revision the rename returned. A rename answered after the settled input
changed still renames the list and the stored entry but shows no link, status or error. When another tab or
browser changed the build first, the rename fails with the same conflict message as Save a new version and both
stay disabled until the build is chosen again. Other failures show their message, change no name and leave Rename
enabled.

The create response carries the build's edit secret once. The page keeps it only in this browser's My builds list,
which holds the newest 50 builds: the 51st save evicts the oldest, which then opens read-only here, and its link
still works. The secret is sent only as the update's `Authorization` header, never in the address. When the
browser cannot store the list, the save still succeeds and the page says `This browser could not store the edit
key, so you can edit this build only until you close the page.` (`my-builds-unavailable`). While the browser can store
the list, a save in another tab, or another tab clearing the storage, updates this tab's My builds; the selected build keeps the text this tab loaded but takes the stored name, whichever name is newer. After a save here, this tab's list also holds
at most 50 My builds: the new build goes first among them and the oldest in list order is dropped, never the
selected one. A stored list the page cannot read, or one with an unreadable entry, is never deleted
by reading it. Before the next save replaces it, the page copies the stored text to
`aoe4-build-order.my-builds.backup` unless that key already holds a copy; if the copy cannot be written, the save
does not replace the list.

The link is the page's origin plus `?n=<id>`. It is shown read-only (`saved-build-link`) with a Copy link button
(`copy-saved-link`) in the save row, and focus moves to the link with its text selected. Copy reads `Copied` once
the clipboard accepts the link; when the browser refuses it, the link stays selected and the page says `Could not
copy. Select the link and copy it by hand.` Escape with focus on the link or on Copy link hides the link and returns focus to the button that
saved (Save a new version, Rename or Save as copy), or to Save as copy when that button is disabled; Escape on a save button does nothing. The link, the save
status and any save error go away on the first settled change of the text, the duration or the selected build (not while the edit is still inside the pause). A save
answered after the settled input changed shows no link and no error. Opening the link anywhere but the browser that
made it opens the build read-only, as a shared build; Save as copy still works there.

The save panel's first child is the save row (`save-row`). In order it holds Save a new version and Rename (when shown), Save as
copy, the save status (`save-status`), and, while the link is shown, the link and Copy link. The Save as copy and Rename forms, the
Copy hint, the storage warning, the `my-sets-unavailable` notice (see Build sets) and the save error sit below the row, in the panel, not in it. The row never wraps, at any width, and the link field shrinks to fit. The status element is always present and is announced politely (`role="status"`). It
reads `Saved` after Save as copy, `Saved version <revision>` after Save a new version, with the revision from the
response, and `Renamed` after a rename. It is empty while a save is in flight, after a failed save, and whenever the link is not shown. It stays
for as long as the link does, with no timer, so a second save replaces its text. A failed save also hides the link.

The page no longer creates `?b=` links. Links made by an earlier version of the page and by the `saveBuild` route
still open:

Opening `/apps/aoe4-build-order?b=<id>` loads that build into the editor and runs it: the select gains an option
`<name> (<id>)` under Opened links that is selected, the duration is the saved one, and the select, duration, text editor, step
table and the save buttons are disabled while the build loads, with no run until it ends. A successful `?n=` or `?b=` load selects nothing and scrolls nothing; it can show the older-patch notice (below). `?n=<id>` opens a named build the same way: one of My builds takes the name the server returns (so a stale stored name is replaced), any other loads as `<name>
(shared)` under Opened links. `?s=<id>` opens a build set (see Build sets). When several are present `s` wins over
`n` and `n` over `b`, and only the winner is fetched; an empty value counts as absent. The first `s`, `n` or `b` in
the address is the only one read, and a later change of any of them (back or forward) loads nothing. After a load or
a choice the address follows the selected entry: `s=<id>` for a set, `n=<id>` for My builds and shared builds,
`b=<id>` for an opened `?b=` build, and none of them for a template; other query keys are kept. A load that fails leaves the address as it was. For `n` or `b`, an unknown or malformed id shows `That saved build was not found. Showing the
default build.`, and a load that failed shows `That saved build could not be loaded. Showing the default build.`;
either runs the default build. A saved build whose text no longer converts opens as text with its issues and does
not run.

A failed save shows one message (`save-build-error`): `This build changed somewhere else. Choose it again to get
the latest version, or save a copy.` for a conflict, `You cannot edit this build here. Save a copy instead.` when
the secret is refused, `This build no longer exists. Save a copy instead.` when the build is gone, the first issue
for a rejected build (`The build could not be saved: <issue>`), `The build is too large to save.`, `Saving is
unavailable right now. Try again later.`, or `The build could not be saved. Try again.` for any other failure.
When saves are limited it reads `Too many saves. Try again in <n> seconds.` below a minute and `Too many saves. Try
again in <m> minutes.` from a minute on (rounded up), or `Too many saves. Try again later.` when the wait is
unknown.

Older-patch notice: a saved build, named build or set records the game patch it was saved on (see the format doc). When an opened record's patch differs from the page's `Game data` patch, the page shows `older-patch-notice` above the columns, right after the load error when there is one, full width and as wide as the columns together. It is plain text in an info block with `role="status"`, so it is announced once; it is not an alert, holds no button or link, and is not focusable. It names the page's patch and says the results use it, then lists each save with a differing patch by its name and recorded patch. A record with no recorded patch (saved before patches were recorded) shows nothing, and so does one at the page's patch; "differs" is plain inequality, so an older or a newer recorded patch both count. With a set open the notice covers the whole set: the set first, by its name, when the set's own patch differs, then each member whose patch differs, in member order; an unavailable member is skipped, and switching the active member leaves the notice as it is.

The notice follows what is open. Editing the open save keeps it, since the record stays selected while edited. Choosing a template, another entry or another link replaces it with what is then open (a template has no record, so none). A successful Save a new version or Save as copy stamps the entry with the page's own patch, so that entry leaves the notice; Rename keeps the entry's patch and changes only the name shown in it. A failed save changes nothing. Saving a set (a rename, or members too) stamps the set with the page's patch and removes it from the notice, leaving members the save did not touch; when the members changed, or the save came back 412, the set is re-read and the notice shows the re-read set's and members' own patches. Saving a member while its set is open removes that member from the notice and leaves the set's own entry.

## The civ select

The Civ select (`civ-select`, a native select labelled Civ) sits in the run bar after the Build select and the member picker, so Tab reaches it before the text editor. It lists each civ by name and shows the civ of the current text: English when the text has no accepted `civ:` line, so a text whose only civ line is rejected (an unknown civ, or one after the start line) shows English. A second civ line is rejected too and does not change the select: it shows the first civ line's civ when that line is accepted, and English otherwise. The issue list reports each rejected line as for any parse issue.

Choosing a civ rewrites the text: for a civ other than English it puts one `civ: <id>` line first, replacing any `civ:` line the text had, and for English it removes every `civ:` line. Every other line stays as it was. The steps are kept, issues for ids the new civ lacks show as for any edit, the Build select's `(edited)` marker follows as for any text edit, and the simulation re-runs after the usual pause. It never resets the steps or asks a question. The select is disabled while a set is open, and in every state that disables the Build select (a load, a set save or an Add to set save in flight); a set being open alone disables only the Civ select.

Saved builds, links, named builds and sets keep the civ: a save stores the build order with its civ, and opening one writes the text back with a `civ:` line for a civ other than English.

## Build sets

A build set names one to three named builds, its members, in order. Opening `/apps/aoe4-build-order?s=<id>`, or
choosing a set under Build sets in the select, or pressing Open in Browse sets (see below), loads the set and then all of its members at once; the select, the
member picker, duration, text editor, step table and the save buttons are disabled until the loads end, with no run.
A set listed in this browser's My sets list (`aoe4-build-order.my-sets`) reads by its name; a set opened by a link
or from the select that is not listed joins Build sets as `<name> (shared)` and is remembered (see Opened sets). Each loaded member joins the select as a named build does
when opened by `?n=`: one of My builds under My builds, any other as `<name> (shared)` under Opened links.

The first member that loaded, in set order, is the active member: the editor and duration take its saved text and
duration, and it runs as an opened build does. Every other member runs with its saved text and duration, and the
charts draw every member's run, each at its position in the set. The select shows the set's entry; its `(edited)`
marker, `data-edited`, the discard question and the save buttons follow the active member. The member picker
is a dropdown (`set-member-picker`, a select labelled Set member) in the run bar right after the Build select, so Tab
reaches it next. It holds one option per member (`set-member`, with `data-position`), in position order, with the
active member's option selected; choosing another option switches to that member. Each option reads
`<position>. <cue> <name>`, where the cue is text for the position's chart line style: `───` solid (1),
`┄┄┄` dashed (2), `┈┈┈` dotted (3). A member whose build is not found or fails to load is a
disabled option reading `<position>. <cue> unavailable` and draws nothing; the other members keep their positions.
The select has a fixed width, so a long name does not widen the run bar: the closed select clips a long label, the
open list shows every option's full label, and the select's hover title holds the active member's full label.

A set may mix civs: each member is converted and run against the catalog of its own text's civ, and each keeps its own civ when saved. The Civ select is disabled while a set is open, so it never edits every member; switching the active member changes the select to that member's civ.

Switching to another member while the active one is edited asks `Discard your edits to "<label>"?` with the active
member's label, and cancelling keeps it and its text. Otherwise the editor takes the other member's saved text and
duration and runs it at once, and the member left runs with its saved text again; a member that stays inactive is
not run again. Until the new member's run lands, the charts keep the run of the member left, at
that member's position and dimmed, and draw nothing at the new member's. A shown run that belongs to no member (the
build open before the set) draws no charts.

While a set is open the address is `?s=<id>` only, and it stays so across member switches and Save a new version of
the active member. Save as copy of the active member selects the copy (`?n=<id>`), which closes the set; the set
itself does not change. Choosing an entry that is not a set closes the set: the picker goes, one run is drawn and
`s` is removed from the address. A set that is not found, or whose members all fail to load, shows `That build set
was not found. Showing the default build.` or `That build set could not be loaded. Showing the default build.` for a
link, and runs the default build. Leaving the page while a set or its members load cancels those requests.

An opened set can show the older-patch notice for the set and its members; see Saving a build and opening it by link for what it names and how a member switch and a save change it.

The page reads My sets and the remembered opened sets on load, while the browser can store them, and a change to
either list in another tab of the same browser re-reads the Build sets group; the open set's entry stays listed even
when the new list no longer holds it.

### Opened sets

A set this browser opened but did not create is remembered in `aoe4-build-order.opened-sets` (`{ version: 1, sets }`,
each entry holding the set's id, name and the time it was opened), at most 50, newest first; an unreadable stored
value is copied to `aoe4-build-order.opened-sets.backup` before the list replaces it, as for My sets. The Build sets
group lists them after every My sets entry, as `<name> (shared)`. Every successful open of a set that is not in My sets
remembers it with its current name and moves it to the front: the `?s=` link on load, choosing it in the select, Open in Browse sets, and a
reload of it. A set whose edit key was refused stays in My sets and is not remembered. A set that is in both lists is
listed once, as a My sets entry, and a set that becomes one of My sets (a create, edit, reload after a conflict or
append) is removed from the opened list. When the browser cannot store, nothing is remembered and the set still opens.

A set that is not found, on the `?s=` load or when chosen, is removed from the opened list and from the select; the
messages stay as above, and a set in My sets is never removed this way.

`forget-set` (Forget) shows after Edit set only while the open set is a remembered set that is not in My sets, and is
disabled while a load or a set save is in flight. Pressing it removes the stored entry at once and hides the button;
the set stays open, selected and listed, and the address, member picker and runs do not change. The select stops
listing it once another entry is chosen, or on a reload. Focus moves to the Build select. A change to the opened list
in another tab re-reads the group without a reload: a set forgotten there leaves this tab's select unless it is the open
set, and a set opened there joins it.

### Browse sets

`browse-sets` (Browse sets) is always shown after the other set buttons and is disabled while a load or a set save is in flight, like New set. It opens a modal dialog (`set-browser`, a native `<dialog>` opened with `showModal`) that lists the sets the server holds, so a set can be opened without having been sent its link. Every open starts from the first page with an empty name and Any civ, requests the list at once, and puts focus in the name field (`set-browser-name`). Escape and Close (`set-browser-close`) close it and return focus to Browse sets. The dialog sits inside the run bar form, so its name field handles Enter itself, every button in it is `type="button"` and it holds no form: Enter never starts a run.

The filters are the name field, at most 100 characters, and the Civ select (`set-browser-civ`: Any civ, then each civ by its display name). The server matches the name against the set's name and its members' names, ignoring case, and the civ against the civs of its members. Changing the name asks for the first page 300 ms after the last keystroke; changing the civ asks at once; Enter in the name field asks at once and cancels a pending 300 ms wait. A new request aborts the one in flight, and the result of an aborted request is never shown. The rows of a page are cleared when the name or civ changes, so pages of different filters never mix.

Each row (`set-browser-row`) shows the set's name, its members' names (a member the server could not read shows `missing build`), its civs by display name, the date it was last updated in the browser's locale, and an Open button. Sets in this browser's My sets are left out of the rows on the client, so a page can show fewer than the server's 20 rows, or none. More (`set-browser-more`) shows while the last response has a next page, even when every row of the page was left out, and appends the next page to the rows already shown. While a request is in flight the results region (`set-browser-results`) has `aria-busy="true"` and a loading line shows. `No sets match` shows only when no row is shown, there is no next page, no request is in flight and the last request did not fail. A 429 shows the server's message with no Retry. A network failure, a 503 or any other failure shows `The sets could not be loaded.` with Retry, which repeats the last request, a More request included. When the server reports that it searched only part of the store, a note says only the newest 500 sets are searched.

Open runs the flow of choosing an unowned set from the select: when the selected build is edited it asks to discard it first, and declining leaves the dialog open and the page unchanged. Otherwise the load and set messages are cleared and the set loads; while it loads every Open button and More are disabled. On success the dialog closes, the set is selected, the address becomes `?s=<id>` and the set is remembered (see Opened sets). A set that is not found, or that fails to load, leaves the dialog open and shows which of the two happened (`set-browser-open-error`). In the dialog Tab and Shift+Tab stay within the name field, the Civ select, the enabled Open buttons, More, Retry and Close, wrapping at the ends.

### New set and Edit set

`new-set` is always shown. `edit-set` shows only while the open set is one of this browser's My sets and has not been refused (see below); both are disabled while a load or a set save is in flight. Either opens the set form (`set-form`, a group named New set or Edit set) below the two buttons; opening one set form closes the other, and the Save as copy and Rename forms are not closed by it. The form closes when the selected entry or the open set changes, including a member switch, and on Cancel or Escape, which do nothing while a set save is in flight; Escape, from the name or any control in the form, returns focus to the button that opened it.

The form holds the name field (`set-name`), three build selects (`set-member-1` to `set-member-3`), Save (`set-save`), Cancel (`set-cancel`) and an error line (`set-form-error`), in that Tab order. The name field is focused with its text selected when the form opens. Slot 1 is required (`Choose a build`); slots 2 and 3 offer `None`. A build picked in one slot is disabled in the other two. Save is enabled when the trimmed name is 1 to 100 characters, slot 1 is picked, no build is picked twice and no set save is in flight or load running. Enter in the name submits only when Save is enabled, and never submits the run bar.

The selects offer named builds only: My builds first, then shared builds, one option per id and labelled as the build select labels them, never a template, a `?b=` link entry or a set. While editing, each current member of the set that is not in that list is offered too, by its name when the page knows it and as `Unavailable build` otherwise, so Edit set never drops a member the user did not change. Edit prefills the set's name and members. With no named build to offer the form says so and Save stays disabled.

Save on New set asks to discard first when the active member is edited, then creates the set, adds it to My sets under its plain name, and opens it as choosing it from the select does, with `?s=<id>`. A set that was created but fails to open stays in My sets and Build sets and shows the open failure message. Save on Edit changes the name, the members, or both: a rename only updates the entry's name and revision, and neither reopens the set nor re-runs a member nor discards the edited text; a change of members asks to discard first when the active member is edited, then reopens the set with the same member active if it is still in the set, else the first loaded member. Each update sends the stored edit key and the revision of the last response.

A 412 shows `This set changed elsewhere`, closes the form and reloads the set as choosing it from the select would (with its discard question), then stores the loaded name and revision. A 401 or 403 shows its message, closes the form and from then on in this page's life treats the set as shared: no `edit-set`, its label reads `<name> (shared)`, and My sets is not edited. Any other failure (400, 413, 429, 503, 404, a network failure) shows its message in the form, which stays open with the name and picks as typed, and adds nothing to My sets. The 412, 401 and 403 messages show in `set-form-error` outside the form once it closes, and go away on the next set form open, member switch, set choice or set close.

When this browser cannot store My sets, a set created here still opens and can be edited until the page closes; the save panel then shows `my-sets-unavailable`, `This browser could not store the edit key, so you can edit this set only until you close the page.`, below the save row and right after the `my-builds-unavailable` notice. The My builds notice covers builds only.

## Saving a build from a script

A script or an agent saves a build with `POST <origin>/api/aoe4-build-order/builds`, `Content-Type:
application/json` and the body `{ "buildOrder": <BuildOrder>, "durationSeconds": <integer> }`. `buildOrder` is the
same JSON the simulate route takes (a file under `data/aoe4-build-order/builds/` is a valid source), and
`durationSeconds` is an integer in the simulate route's bound (60 to 3600). The reply, as `docs/api/openapi.json`
documents it:

| status | meaning | what to do |
|---|---|---|
| 201 | created, body `{ id, path }` | print the link |
| 200 | the same content was already saved, body `{ id, path }` | print the link |
| 400 | rejected, body has `issues` | fix the build and send it again |
| 413 | the saved record is too large | shorten the build |
| 429 | too many saves from this client, `Retry-After` header | wait that many seconds, then send again |
| 500 | the build id could not be created | try again later |
| 503 | storage is unavailable | try again later |

The link to print is the deployment's origin plus `path` (`<origin><path>`). `path` is relative, so the script
adds the origin it posted to. The same content saved on the same game data patch returns the same link.

```bash
curl -sS -X POST http://localhost:3000/api/aoe4-build-order/builds \
  -H 'Content-Type: application/json' \
  -d "{\"buildOrder\": $(cat data/aoe4-build-order/builds/english-1tc.json), \"durationSeconds\": 1200}"
```

The same save in Node, which prints the link:

```bash
node -e "const o='http://localhost:3000',b=JSON.parse(require('fs').readFileSync('data/aoe4-build-order/builds/english-1tc.json','utf8'));fetch(o+'/api/aoe4-build-order/builds',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({buildOrder:b,durationSeconds:1200})}).then(r=>r.json()).then(({path})=>console.log(new URL(path,o).href))"
```

A preview deployment that has Vercel protection on also needs the header `x-vercel-protection-bypass: <secret>`,
with the secret from the owner's "Protection Bypass for Automation" setting. Never print the secret.

## Checking a deployment with the smoke test

`npm run smoke:preview -- https://<preview-host>` checks a deployment end to end. One-time setup: run `npm run
acceptance:setup` (installs Chromium), enable "Protection Bypass for Automation" in the Vercel project settings,
which creates `VERCEL_AUTOMATION_BYPASS_SECRET`, and export that variable in the shell. The script sends it as the
header `x-vercel-protection-bypass` to the deployment's origin only, and never prints it.

The run has four steps, in this order, and stops at the first failure:

1. `save`: posts `data/aoe4-build-order/builds/english-1tc.json` with a duration of 1200 s and expects 201 or 200 with a body whose `id` is a valid build id.
2. `read back`: reads the build by its id and expects the same `buildOrder` and `durationSeconds`.
3. `open`: opens `/apps/aoe4-build-order?b=<id>` in Chromium and expects the saved build selected, the run
   current and the units-produced chart visible.
4. `delete`: deletes the build and expects 204. It does not read the build again: GET is cached as immutable, so
   the CDN can still serve a deleted build.

Each step prints one line, `PASS <step>` or `FAIL <step>: <reason>`. The exit code is 0 when all four pass, 1 when a
step failed, and 2 for a usage error or a missing secret (the first save answered 401 or 403 while the variable was
unset). A redirect (a 3xx answer) from the deployment fails the step it occurs in for the API requests, which the script
does not follow. In `open`, with the secret set, a same-origin request carrying the secret header is not followed
either and a redirect fails the step, so the secret never goes to another host. With the secret unset no header is
added, `open` installs no route handler and the page follows redirects.
A run that fails after the save still deletes the build it saved. A second run saves the same content, so
it reuses the same link. Each run costs one save of the rate limit.

The script is for previews and local runs. Against production the delete is refused, the line is `FAIL production
deployment: delete is disabled`, and the saved build stays.
