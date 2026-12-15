import { type DutyReport, WEEKDAYS, type Weekday } from '@/types/types';
import { type ActionKind, faceActions } from '@common/action-reading';
import type { HassEntities } from '@hass/ws/types';

/** One day of the weekly sleep schedule, with the entities it reports. */
export interface ScheduleDay {
  day: Weekday;

  /** The day's place in the week, from Monday at 0 */
  index: number;

  enabled: string | undefined;
  start: string | undefined;
  end: string | undefined;
}

/** A dimmable night light, with how it is set. */
export interface NightLight {
  entity: string;

  /** Its mode: on, off or automatic */
  mode: string | undefined;

  /** Its brightness presets */
  preset: string | undefined;
}

/**
 * The settings a robot offers, by group, as its controls panel lists them.
 * A setting's entity id is undefined when the robot lacks it.
 */
export interface DeviceControls {
  /**
   * The card's action buttons, listed here while its face hides them, so a
   * cycle can still be started from the card
   */
  actions: ActionKind[];

  /** When it cleans and sleeps */
  timing: {
    cycleDelay: string | undefined;
    schedule: ScheduleDay[];

    /** A Litter-Robot 3's one nightly time: it sleeps eight hours from it */
    sleepStart: string | undefined;
  };

  /** Its lights, and the panel on its front */
  lights: {
    /** A dimmable night light, which takes the globe light and its brightness */
    nightLight: NightLight | undefined;
    globeLight: string | undefined;

    /** A Litter-Robot 3's plain on/off night light */
    nightLightSwitch: string | undefined;
    globeBrightness: string | undefined;
    panelBrightness: string | undefined;
    panelLock: string | undefined;
  };

  /** When the filter is due, and the button that says it was changed */
  filter: { next: string | undefined; change: string | undefined };

  /** The button that restarts it */
  reset: string | undefined;
}

/**
 * The settings a robot offers, as its controls panel groups them; nothing
 * when it offers none, so there is nothing to open. Some entities are
 * registered for every robot whether it has the setting or not, so those
 * count only while Home Assistant reports a state for them.
 * @param {Partial<DutyReport>} duty - The robot's entities
 * @param {HassEntities | undefined} states - Home Assistant's states
 * @param {boolean} actions - Whether to list the action buttons too, because the card's face hides them
 * @returns {DeviceControls | undefined} The settings, or nothing
 */
export const deviceControls = (
  duty: Partial<DutyReport>,
  states: HassEntities | undefined,
  actions = false,
): DeviceControls | undefined => {
  const live = (id?: string | null) => (id && states?.[id] ? id : undefined);
  const given = (id?: string | null) => id || undefined;

  const schedule = WEEKDAYS.flatMap((day, index): ScheduleDay[] => {
    const settings = duty.sleep_schedule?.[day];
    const enabled = live(settings?.enabled);
    const start = live(settings?.start);
    const end = live(settings?.end);
    return enabled || start || end ? [{ day, index, enabled, start, end }] : [];
  });

  const light = live(duty.night_light);
  const globeLight = given(duty.globe_light);
  const nightLight = light
    ? { entity: light, mode: globeLight, preset: given(duty.globe_brightness) }
    : undefined;

  const controls: DeviceControls = {
    actions: actions ? faceActions(duty) : [],
    timing: {
      cycleDelay: given(duty.cycle_delay),
      schedule,
      sleepStart: given(duty.sleep_start),
    },
    lights: {
      nightLight,
      globeLight: nightLight ? undefined : globeLight,
      nightLightSwitch:
        nightLight || globeLight ? undefined : given(duty.night_light_switch),
      globeBrightness: nightLight ? undefined : given(duty.globe_brightness),
      panelBrightness: given(duty.brightness_level),
      panelLock: given(duty.panel_lockout),
    },
    filter: {
      next: live(duty.next_filter_replacement),
      change: live(duty.change_filter),
    },
    reset: given(duty.reset),
  };

  const { timing, lights, filter, reset } = controls;
  const offered = [
    timing.cycleDelay,
    timing.sleepStart,
    ...Object.values(lights),
    ...Object.values(filter),
    reset,
  ];
  const any =
    controls.actions.length > 0 || schedule.length > 0 || offered.some(Boolean);
  return any ? controls : undefined;
};
