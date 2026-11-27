# Office Simulator

A browser-based 3D office simulation built with React, Vite, Three.js, React Three Fiber, Drei, and Tailwind CSS. The office, furniture, and characters are procedural. Simulation and profile storage run entirely in the browser.

## Run locally

Use Node.js 20.19+ or 22.12+ and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, usually http://localhost:5173.

```sh
npm test
npm run build
npm run preview
```

The production build lives in `dist/` and can be served by any static HTTP server. For Laragon, with Apache running and the project under its default web root, use http://localhost/office/dist/.

## Use the simulator

- Drag to rotate the isometric view, right-drag to pan, and scroll or pinch to zoom. Use the on-screen arrows to pan in any direction. With the view focused, the arrow keys pan and Home centers the view.
- Center returns to the office midpoint at the current angle and zoom. Reset camera restores the original isometric view.
- Pause or resume from the toolbar or with Space. Choose 1x, 2x, or 5x. Restart begins before the first arrival.
- Click an employee in the scene or directory to see their activity and schedule. Follow keeps the camera centered on their position.
- Use Set status in a profile to select Working, On break, or Out for office matters. Select Follow schedule to resume automatic activities. The directory’s Leave button toggles leave and takes precedence over the status saved in the profile.
- Add a status note in a profile to show a short message above the employee and in the team directory. Saved notes stay visible in the directory while the employee is away.
- The simulated day runs from 8:00 AM to 5:00 PM. From noon to 1:00 PM, employees present stay in the office on lunch break and the office lights switch off. Status and leave selections are saved in the browser.
- Use Add employee in the directory to fill an open workstation. Edit names, roles, gender, avatar, clothing color, and workstation from an employee profile. The browser stores the roster and assignments locally.
- Drag a person from the directory, an overhead name label, or their 3D character onto a highlighted workstation. On touch screens, use a directory row’s grip to drag. Drop onto an available spot and the employee will walk to their assigned chair during the running simulation.
- Click furniture to identify it. Use the toolbar to toggle overhead names and activity icons. The sidebar switches between the directory and the live activity log.
- Open **Edit office** and drag an item in the 3D view to move it. You can also select it in the list and enter coordinates or use **Place in scene**. Drag empty space to orbit, or right-drag to pan.
- In the editor, add plants, area rugs, side tables, storage cabinets, water dispensers, and partitions. Partitions support glass or solid finishes and a central doorway. The main entrance can move along the back wall.
- Use **Appearance** for themes and room finishes. **Save office** validates employee routes and stores the design in your browser. Saving changes to walkable geometry restarts the day. Use **Cancel** to discard the draft.
- If you already have a saved layout, the editor uses it as your default. **Save as default** replaces that snapshot. **Restore default layout** loads it into the draft so you can preview it before saving.
- To resize an item, select it in the Layout tab and change its width, depth, or height. Furniture sizes are percentages of the default model. Walls and the main door use dimension fields.

## Customize the simulation

- `src/data/layout.js` defines the room boundaries, desk and chair coordinates, interaction points, and obstacle footprints. The sketch's small upper rectangle is the main entrance. The left executive office contains the larger managing director's desk and a second workstation.
- `src/data/employees.js` defines the employees, office hours, time scale, scheduled activities, and seeded timing ranges.
- `src/sim/navigation.js` generates connected waypoints and checks each walking segment against furniture and wall footprints. `src/sim/schedule.js` generates independent agendas and `src/sim/engine.js` advances each employee's state on a fixed timestep.
- `src/scene/Character.jsx` owns world placement and selection. To use a rigged GLB, replace its avatar component with a local model and map `person.activity` to action clips. The rendering component can use `person.seatMix` to blend sitting transitions and `simulation.elapsed` for animation timing. Leave world movement to the character wrapper so attached models use the same paths and schedules.
