export const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
export type Weekday = (typeof WEEKDAYS)[number];
export interface SleepScheduleDay {
  enabled?: string;
  start?: string;
  end?: string;
}

/** Registry identifiers and device metadata needed to render one robot. */
export interface DutyReport extends RobotEntities {
  /** Name of the Litter Robot */
  name: string;

  /** Device model string (e.g. "Litter-Robot 5 Pro"), when reported. */
  model?: string | null;

  /** Device serial number (e.g. "LR5-..."); its prefix selects the artwork. */
  serial_number?: string | null;

  sleep_schedule?: Partial<Record<Weekday, SleepScheduleDay>>;
}

/** Fields that each hold one Home Assistant entity ID. */
export interface RobotEntities {
  /** Entity id for waste drawer level sensor */
  waste_drawer?: string | null;

  /** Litter level sensor, absent on the LR3 */
  litter_level?: string | null;

  /**
   * Litter state sensor (`translation_key` litter_level_state), on an
   * integration that publishes Whisker's own word for the globe
   */
  litter_state?: string | null;

  /**
   * Night light on/off switch (`translation_key` night_light_mode). The
   * Litter-Robot 3 has this in place of a dimmable light.
   */
  night_light_switch?: string | null;

  /**
   * The one nightly sleep start time (`translation_key`
   * sleep_mode_start_time) of a Litter-Robot 3, which sleeps for eight
   * hours from it every day
   */
  sleep_start?: string | null;

  /** Status code sensor (`translation_key` status_code), when present */
  status?: string | null;

  /** Entity id for reset button (LR4+), when present */
  reset?: string | null;

  /** Reset waste drawer button (`translation_key` reset_waste_drawer), when enabled */
  reset_waste_drawer?: string | null;

  /**
   * Main litter box vacuum entity (`translation_key` litter_box in Whisker integration).
   * Tap triggers `vacuum.start` (clean cycle).
   */
  litter_box?: string | null;

  /** Last seen sensor entity id (from translation_key last_seen), when present */
  last_seen?: string | null;

  /** Total cycles sensor entity id (translation_key total_cycles), when present */
  total_cycles?: string | null;

  /** Entity id for globe light select (`translation_key` globe_light) */
  globe_light?: string | null;

  /** Entity id for globe brightness select (`translation_key` globe_brightness) */
  globe_brightness?: string | null;

  /** Entity id for panel brightness select (`translation_key` brightness_level) */
  brightness_level?: string | null;

  /** Entity id for cycle delay select (`translation_key` cycle_delay) */
  cycle_delay?: string | null;

  /** Panel lockout switch (`translation_key` panel_lockout), when enabled */
  panel_lockout?: string | null;

  /** Hopper status sensor entity id (`translation_key` hopper_status), when a LitterHopper is attached */
  hopper_status?: string | null;

  /** Hopper connected binary sensor entity id (`translation_key` hopper_connected), when a LitterHopper is attached */
  hopper_connected?: string | null;

  night_light?: string;
  /** Current or last sleep window's end, as a timestamp. */
  sleep_end?: string;
  /** Last weight measured at this robot, without a pet identity. */
  pet_weight?: string;
  next_filter_replacement?: string;
  change_filter?: string;
  scoops_saved?: string;
  drawer_removed?: string;
  bonnet_removed?: string;
  laser_dirty?: string;

  /** Cloud connection binary sensor (`translation_key` online); off by default upstream */
  online?: string;

  /** On while the robot is inside its sleep window (`translation_key` sleeping) */
  sleeping?: string;

  /** On while mains power is connected (`translation_key` power_status; LR3 and LR4) */
  power_status?: string;
}

/**
 * One pet as the pet card sees it. The integration gives each pet its own
 * device, so a pet is a device id plus whichever of its sensors exist.
 */
export interface PetReport {
  /** Device id of the pet */
  id: string;

  /** The registered name, if any. Fallback names are resolved when drawn. */
  name: string | undefined;

  /** For a plotted sensor without a named device, the entity that supplies its label. */
  nameEntity?: string;

  /** Weight sensor entity id, when present */
  weight?: string;

  /** `visits_today` sensor entity id, when present */
  visits?: string;

  /** Image entity id holding the pet's photo from the Whisker app, when present */
  image?: string;
}
