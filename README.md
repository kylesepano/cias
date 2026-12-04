# Office Simulator

A browser-based 3D office simulation built with React, Vite, Three.js, React Three Fiber, Drei, and Tailwind CSS. The office, furniture, characters, and simulation run in the browser. Supabase can store one shared office across devices.

## Run locally

Use Node.js 22.12 or later and a browser with WebGL 2.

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

## Set up the shared office on Vercel

1. Create or connect a Supabase project. In its SQL Editor, run [the shared-office migration](supabase/migrations/202611270001_shared_office.sql) once.
2. In Supabase **Authentication → Users**, create a confirmed email/password account for each authorized user. Add each account to the office using its user UUID. Set `can_edit` to `true` for editors or `false` for viewers.

   ```sql
   insert into public.office_members (user_id, can_edit)
   values ('replace-with-the-user-uuid', true);
   ```

3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in your Vercel project's environment variables and redeploy. Use the public project URL and the `sb_publishable_…` key from Supabase. For local testing, copy `.env.example` to `.env.local`, fill in the values, and restart Vite. With both variables absent the app runs in browser-only mode.
4. On the **same deployed URL, browser, and profile** where the latest office edits are already saved, sign in as an editor. Click **Use this browser’s office** to import the layout, default layout, and staff roster into Supabase. Do this before initializing on a new device. Afterward, every approved account loads the shared copy, and only editors can change it.

The app loads the latest shared save when opened or reloaded. If another editor saved first, the app keeps your draft open and asks you to reload before retrying. The simulation clock, activity log, and display theme are per device.

## Use the simulator

- Drag to rotate the isometric view, right-drag to pan, and scroll or pinch to zoom. Use the on-screen arrows to pan in any direction. With the view focused, the arrow keys pan and Home centers the view.
- Center returns to the office midpoint at the current angle and zoom. Reset camera restores the original isometric view.
- Pause or resume from the toolbar or with Space. Choose 1x, 2x, or 5x. Restart begins before the first arrival.
- Click an employee in the scene or directory to see their activity and schedule. Follow keeps the camera centered on their position.
- Use Set status in a profile to select Working, On break, or Out for office matters. Select Follow schedule to resume automatic activities. The directory’s Leave button toggles leave and takes precedence over the status saved in the profile.
- Add a status note in a profile to show a short message above the employee and in the team directory. Saved notes stay visible in the directory while the employee is away.
- The simulation rolls into a new day at midnight while playing. Employees may arrive in the 6, 7, or 8 AM hour and leave at 5 PM or later. From noon to 1 PM, employees present stay inside on lunch break and the lights switch off. They also switch off when the office is empty at night.
- The main entrance locks when the last person leaves and unlocks for the next arrival.
- Employees drink coffee at their desks. Add a water dispenser or an oven with clear space in front to enable water trips or lunch prep before noon.
- Use Add employee in the directory to fill an open workstation. Edit names, roles, gender, avatar, clothing color, and workstation from an employee profile.
- Drag a person from the directory, an overhead name label, or their 3D character onto a highlighted workstation. On touch screens, use a directory row’s grip to drag. Drop onto an available spot and the employee will walk to their assigned chair during the running simulation.
- Click furniture to identify it. Use the toolbar to toggle overhead names and activity icons. The sidebar switches between the directory and the live activity log.
- Use **Dark mode** in the header to change the display theme. The app follows your device setting until you choose a theme, then remembers your choice in that browser.
- Open **Edit office** and drag an item in the 3D view to move it. You can also select it in the list and enter coordinates or use **Place in scene**. Drag empty space to orbit, or right-drag to pan.
- In the editor, add plants, rugs, side tables, rectangular and round tables, chairs, cabinets, water dispensers, ovens, small printers, and partitions. Partitions support glass or solid finishes and a central doorway. The main entrance can move along the back wall.
- Use **Appearance** for themes and room finishes. **Save office** validates employee routes before saving. Saving changes to walkable geometry restarts the day. Use **Cancel** to discard the draft.
- If you already have a saved layout, the editor uses it as your default. **Save as default** replaces that snapshot. **Restore default layout** loads it into the draft so you can preview it before saving.
- To resize an item, select it in the Layout tab and change its width, depth, or height. Furniture sizes are percentages of the default model. Walls and the main door use dimension fields.

## Customize the simulation

- `src/data/layout.js` defines the room boundaries, desk and chair coordinates, interaction points, and obstacle footprints. The sketch's small upper rectangle is the main entrance. The left executive office contains the larger managing director's desk and a second workstation.
- `src/data/employees.js` defines the employees, office hours, time scale, scheduled activities, and seeded timing ranges.
- `src/sim/navigation.js` generates connected waypoints and checks each walking segment against furniture and wall footprints. `src/sim/schedule.js` generates independent agendas and `src/sim/engine.js` advances each employee's state on a fixed timestep.
- `src/scene/Character.jsx` owns world placement and selection. To use a rigged GLB, replace its avatar component with a local model and map `person.activity` to action clips. The rendering component can use `person.seatMix` to blend sitting transitions and `simulation.elapsed` for animation timing. Leave world movement to the character wrapper so attached models use the same paths and schedules.
