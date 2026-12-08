import { familyOf, type ModelKey, type RobotFamily } from './robot-model';

/**
 * Where Whisker's own troubleshooting for a status lives. The status text
 * says what is wrong and its advice says what to do; this is where to read
 * more, so the card can be acted on without opening the Whisker app.
 */

const SUPPORT = 'https://www.litter-robot.com/support/article/';

/** The five faults the LR5 and Evo each have an article for. */
const articles = (prefix: string): Record<string, string> => {
  const position = `${SUPPORT}${prefix}-position-fault/`;
  const obstruction = `${SUPPORT}${prefix}-obstruction-detected/`;
  return {
    br: `${SUPPORT}${prefix}-bonnet-removed/`,
    csi: `${SUPPORT}${prefix}-cycle-interrupted/`,
    pd: obstruction,
    spf: obstruction,
    dhf: position,
    dpf: position,
    hpf: position,
    otf: `${SUPPORT}${prefix}-overloaded-globe/`,
  };
};

/**
 * Only statuses with an article that names the fault: a link to a general
 * support page would send the owner searching, which they can do unaided.
 */
const HELP: Record<RobotFamily, Record<string, string>> = {
  lr3: {
    br: `${SUPPORT}litter-robot-3-yellow-flashing-slowly-bonnet-removed-cat-sensor`,
    pd: `${SUPPORT}litter-robot-3-yellow-flashing-quickly-pinch-sensor/`,
    otf: `${SUPPORT}litter-robot-3-flashing-yellow-red-or-blue-red-motor-over-torque`,
  },
  lr4: {
    otf: `${SUPPORT}litter-robot-4-red-with-partial-yellow-flashing-over-torque-fault/`,
  },
  lr5: articles('litter-robot-5'),
  lre: articles('litter-robot-evo'),
};

/**
 * @param rawState - `sensor.status_code` state string from HA
 * @param model - The robot's detected model
 * @returns Whisker's troubleshooting article for this fault on this robot
 */
export const litterRobotHelpUrl = (
  rawState: string | undefined | null,
  model: ModelKey,
): string | undefined => HELP[familyOf(model)][rawState?.toLowerCase() ?? ''];
