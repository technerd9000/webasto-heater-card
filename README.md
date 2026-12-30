# Webasto Heater Card

An animated Home Assistant card for a diesel water heater that warms a hot tub or radiators through a
heat exchanger. It only displays: it never switches anything.

![The card while heating](preview.gif)

Not affiliated with or endorsed by Webasto.

## Install from the Marketplace

For Home Assistant 2026.11 or newer, which has the Marketplace built in.

1. Go to **Settings** > **Marketplace** > **Add from link**. You may be asked to connect GitHub first.
2. Enter `https://github.com/technerd9000/webasto-heater-card` and add it. If asked for the type, choose **Dashboard**.
3. Open **Webasto Heater Card** in the Marketplace and select **Install**. This also registers it with your dashboards.
4. Refresh the page. In the phone app, close the app fully and open it again.

To remove it, open its page in the Marketplace and choose **Uninstall** in the three-dot menu.

On older versions with [HACS](https://www.hacs.xyz), add the same link under **Custom repositories** with the type
**Dashboard**, then download it.

If you installed the card by hand before, first delete its `/local/webasto-heater-card.js` entry under Settings,
Dashboards, three-dot menu, Resources, and delete the file from your `www` folder. Your dashboard needs no changes.

## Install by hand

Copy `webasto-heater-card.js` into the `www` folder next to `configuration.yaml`, restart Home Assistant if you had
to create that folder, and add `/local/webasto-heater-card.js` as a **JavaScript module** under Resources.

## Use

```yaml
type: custom:webasto-heater-card
prefix: diesel_water_heater  # optional: how the entity IDs start, this is the default
entities:                    # optional: any entity that does not follow the pattern
  exhaust: sensor.some_other_name
```

The card looks for these entities. Only `status` has to exist, the rest are shown as `--` or left out when missing.

| Name under `entities` | Default entity | Expected value |
| --- | --- | --- |
| `status` | `sensor.<prefix>_status` | Any text, shown as the title |
| `fault` | `sensor.<prefix>_fault` | `None`, or the text of the fault |
| `load` | `select.<prefix>_load` | `Radiators`, anything else is drawn as a hot tub |
| `heater` | `binary_sensor.<prefix>_heater_request` | On when the heater is asked to run |
| `pump` | `binary_sensor.<prefix>_secondary_pump` | On when the second loop's pump runs |
| `hot_tub_target`, `radiator_target` | `number.<prefix>_hot_tub_target`, `number.<prefix>_radiator_target` | Temperature |
| `heater_outlet` | `sensor.<prefix>_heater_outlet_temperature` | Temperature |
| `exchanger` | `sensor.<prefix>_heat_exchanger_temperature` | Temperature |
| `outlet` | `sensor.<prefix>_secondary_outlet_temperature` | Temperature |
| `return` | `sensor.<prefix>_secondary_return_temperature` | Temperature |
| `exhaust` | `sensor.<prefix>_exhaust_temperature` | Temperature |
| `case` | `sensor.<prefix>_case_temperature` | Temperature |
| `case_hot` | `binary_sensor.<prefix>_case_hot` | On shows a warning |
| `fuel` | `sensor.<prefix>_fuel_level` | Percent |
| `fuel_reading` | `sensor.<prefix>_fuel_reading` | `Full or nearly` shows "Full" instead of a percentage |
| `fuel_hours` | `sensor.<prefix>_minimum_fuel_time_remaining` | Hours, read out by screen readers |
| `fuel_leak` | `binary_sensor.<prefix>_fuel_leak_suspected` | On shows a warning |
| `coolant` | `binary_sensor.<prefix>_coolant_low` | On shows a warning |
| `maintenance` | `switch.<prefix>_maintenance_mode` | On shows a notice |

## What it shows

- The flame is bright when the exhaust is above 70 °C, and dim when the heater has been asked to run but the
  exhaust is still cold.
- Moving dots mean the water is being pumped. The heater's own pump is assumed to run whenever the heater is asked to.
- Pipes are coloured by temperature, from blue (15 °C) through green and orange to red (75 °C).
- The header tank is a picture, not a level reading. It turns red when `coolant` is on.
- Tap any part for its history. The animation stops if your device is set to reduce motion.

This is a display, not a safety device. Do not rely on it to tell you that a heater is off.
