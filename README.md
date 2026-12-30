# Appliance Cards

![Washing machine, dishwasher and dryer cards](images/appliance-cards.png)

Futuristic, animated neon cards for Home Assistant: **washing machine**, **dishwasher** and **tumble dryer**.

| Card | What it shows |
|---|---|
| `custom:appliance-washer-card` | Neon washing machine with tumbling / spinning drum, water and bubbles, progress ring around the door. Big phase label (Weighing, Washing, Rinsing, Spinning, Finished…), step bar, time left and end time, progress %, water temperature, spin speed, rinses, cycle energy and cost, cycle counter, power |
| `custom:appliance-dishwasher-card` | Neon dishwasher with rotating spray arms, water jets, steam and glowing heater. Phase from power: Off / Washing / Heating |
| `custom:appliance-dryer-card` | Neon tumble dryer with turning drum and hot-air waves. Phase from power: Off / Tumbling / Drying |

All cards are in Italian by default (`lang: en` for English) and can show an optional ⏻ button to switch the appliance's smart plug.

## Card names changed in 2.0.0

Version 2.0.0 gives the cards their own names, so they no longer clash with other cards in the HACS catalog.

| Card | New name (use this) | Old name |
|---|---|---|
| Washing machine | `custom:appliance-washer-card` | `custom:washer-card`: still works if no other card uses that name |
| Dishwasher | `custom:appliance-dishwasher-card` | `custom:dishwasher-card`: **no longer works** (that name belongs to another card) |
| Tumble dryer | `custom:appliance-dryer-card` | `custom:dryer-card`: still works if no other card uses that name |

**What to do:** in your dashboards replace `custom:dishwasher-card` with `custom:appliance-dishwasher-card` (required), and preferably also `custom:washer-card` with `custom:appliance-washer-card` and `custom:dryer-card` with `custom:appliance-dryer-card`. All the other options stay the same.

## Requirements

- **Washing machine card:** made for **Samsung washing machines connected to Home Assistant** (SmartThings integration). Phase, time left, progress, temperature, spin and rinses come from the Samsung entities. It still works with only a power sensor, but then the phase is estimated from watts.
- **Dishwasher card and dryer card:** need a **smart plug that measures power (W)**. The phase is worked out from the power reading.

## Installation

**HACS (recommended):** Appliance Cards is in the default HACS catalog.
Open HACS → search for **Appliance Cards** → **Download** → refresh the browser.
On Home Assistant 2026.11 and newer HACS is built in: you find it under **Settings → Marketplace**.

**Manual:** copy `appliance-cards.js` to `/config/www/` and add the resource `/local/appliance-cards.js` (JavaScript module) in Settings → Dashboards → Resources.

## Washer card (Samsung)

```yaml
type: custom:appliance-washer-card
entity: sensor.washer_plug_power              # power sensor (W)
name: Washing machine
phase: sensor.washer_washer_job_state         # Samsung job state
state: sensor.washer_washer_machine_state     # run / pause / stop
end: sensor.washer_washer_completion_time     # completion time
progress: sensor.washer_progress              # %
temp: select.washer_water_temperature
spin: select.washer_spin_level
rinse: number.washer_rinse_cycles
cycle_energy: sensor.washer_cycle_energy      # optional, kWh of the current cycle
cycles: counter.washer_cycles                 # optional, cycle counter
price: input_number.energy_price              # optional, €/kWh (entity or number)
switch: switch.washer_plug                    # optional, smart plug on/off button
```

`cycle_energy` and `cycles` are helpers you create yourself: a template sensor (energy now − energy at cycle start) and a counter increased by an automation when the job state becomes `finish`.

## Dishwasher card

```yaml
type: custom:appliance-dishwasher-card
entity: sensor.dishwasher_plug_power
name: Dishwasher
energy: sensor.dishwasher_plug_energy   # optional
switch: switch.dishwasher_plug          # optional
```

## Dryer card

```yaml
type: custom:appliance-dryer-card
entity: sensor.dryer_plug_power
name: Dryer
energy: sensor.dryer_plug_energy   # optional
switch: switch.dryer_plug          # optional
```

## Options

| Option | Default | Description |
|---|---|---|
| `entity` | required | Power sensor (W) |
| `name` | friendly name | Title |
| `lang` | `it` | `it` or `en` |
| `max` | `2500` | Power used for the power bar |
| `off_threshold` | `5` | Below this (W) the appliance is Off |
| `heat_threshold` | `1200` | Washer / dishwasher: above this (W) it is heating |
| `spin_threshold` | `250` | Washer without `phase`: above this (W) it is spinning |
| `dry_threshold` | `400` | Dryer: above this (W) it is drying, below it is tumbling |
| `energy` | — | Total energy sensor (kWh) |
| `switch` | — | Smart plug switch: shows a ⏻ button |

Tapping the card opens the more-info dialog.

The ⏻ button needs **two taps within 3 seconds**: the first tap shows *Tocca di nuovo per confermare* / *Tap again to confirm*
and remembers the exact command (turn on or turn off); the second tap sends that command. If the plug changes state in between,
the confirmation is cancelled and nothing is sent.

If the power sensor does not exist (a typo or a renamed entity), the card says **Entità non trovata** / **Entity not found** with the id.

## SmartThings changes (December 2026)

Since **15 December 2026** the official SmartThings integration only works with a paid **SmartThings API Developer Plan** and has to be set up again with a Personal Access Token (Home Assistant 2026.12 and newer). The washer entities themselves did not change: job state, machine state and completion time keep the same values.

**Washer card, three ways to feed it**
- **SmartThings (official):** nothing changes. Use `phase` (washer job state), `state` (machine state), `end` (completion time) and the other Samsung entities as in the example above. If you re-added the integration and the entity IDs changed, update them in the card.
- **[LocalThings](https://github.com/mbillow/localthings) or another integration:** map its entities to the same keys. `phase` understands the Samsung job states (`none`, `weight_sensing`, `wash`, `rinse`, `spin`, `finish`, ...); unknown values still show the washer as running.
- **No Samsung entities at all:** use only the smart plug power sensor as `entity` (the phase is estimated from watts), or give `phase` a template sensor of your own that returns `none`, `wash`, `rinse`, `spin` or `finish`.

The dishwasher and dryer cards only use a smart plug, so they are not affected.

## Fonts

The card works fully offline: it makes no request to Google Fonts or any other server.
The Orbitron and Rajdhani fonts (latin subset) are embedded in `appliance-cards.js`, in the font block shared by the cards of this family (it also carries Righteous, so the fonts are loaded only once when you use several of these cards). All are licensed under the SIL Open Font License 1.1, see [OFL.txt](OFL.txt).

## License

MIT for the code, SIL Open Font License 1.1 for the fonts.
