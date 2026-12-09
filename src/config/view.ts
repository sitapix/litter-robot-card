import type { Config } from '@type/config';
import { choiceOf } from './choice';

/**
 * What a robot card's config comes to once its layout's defaults apply: the
 * one place `auto` is decided, read by the card, its editor and the demo.
 */
export interface RobotView {
  /** The mini layout */
  mini: boolean;

  /** The picture drawn; mini has room for the thumbnail only */
  picture: 'large' | 'small' | 'none';

  /** The action buttons and the ⋯ device controls are shown */
  actions: boolean;
}

/**
 * Resolves a robot card config's layout-dependent settings.
 * @param {Config | undefined} config - The card config
 * @returns {RobotView} What the card draws
 */
export const viewOf = (config: Config | undefined): RobotView => {
  const mini = choiceOf(config, 'layout') === 'mini';
  const picture = choiceOf(config, 'picture');
  const shown = picture === 'auto' ? (mini ? 'none' : 'large') : picture;
  const actions = choiceOf(config, 'actions');
  return {
    mini,
    picture: mini && shown === 'large' ? 'small' : shown,
    actions: actions === 'auto' ? !mini : actions === 'shown',
  };
};
