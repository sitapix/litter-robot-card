import { choiceOf } from '@/config/choice';
import { dropDefaults } from '@/config/normalize';
import { assertConfig } from '@/config/validate';
import {
  offeredChoices,
  offeredSettings,
  petViewOf,
  viewOf,
} from '@/config/view';
import { robotPicture } from '@cards/robot/picture';
import { faceActions } from '@common/action-reading';
import { deviceControls } from '@common/device-controls';
import { statChoices } from '@common/stat-slots';
import {
  petSnapshot,
  type RobotReading,
  robotSnapshot,
} from '@delegates/utils/card-snapshot';
import type { HomeAssistant } from '@hass/types';
import {
  CONFIG_CHOICES,
  type Config,
  GRAPH_PRESENTATIONS,
  MODEL_KEYS,
  PET_METRICS,
} from '@type/config';
import { describe, expect, it } from 'vitest';
import { house, ROBOT } from '../../demo/house';

const switches = [false, true];

// Exercise the actual config tables so new choices join the same checks.
function* layouts(): Generator<Config> {
  for (const layout of CONFIG_CHOICES.layout)
    for (const picture of CONFIG_CHOICES.picture)
      for (const gauges of CONFIG_CHOICES.gauges)
        for (const levels of CONFIG_CHOICES.levels)
          for (const show_actions of switches)
            for (const show_controls of switches)
              for (const controls_style of CONFIG_CHOICES.controls_style)
                yield {
                  device_id: ROBOT,
                  layout,
                  picture,
                  gauges,
                  levels,
                  show_actions,
                  show_controls,
                  controls_style,
                };
}

describe('combinations of card settings', () => {
  for (const model of MODEL_KEYS) {
    for (const hopper of switches) {
      it(`keeps the editor, saved config and controls in sync on ${model} with hopper=${hopper}`, () => {
        const hass = house({
          model,
          hopper,
          diagnostics: true,
        }) as unknown as HomeAssistant;
        const [{ duty, stats }] = robotSnapshot(hass, {
          device_id: ROBOT,
        }).robots as [RobotReading];
        const robot = duty!;
        const fitted = hopper && ['lr4', 'lr5', 'lr5-pro'].includes(model);
        expect(!!robot.hopper_status).to.equal(fitted);
        expect(!!robot.hopper_connected).to.equal(fitted);
        expect(!!robot.power_status).to.equal(
          model === 'lr3' || model === 'lr4',
        );
        expect(!!robot.litter_level).to.equal(model !== 'lr3');
        expect(!!robot.online).to.equal(model === 'lr5' || model === 'lr5-pro');
        expect(!!robot.reset_waste_drawer).to.equal(model !== 'lr4');
        expect(faceActions(robot).includes('reset_waste_drawer')).toBe(
          model === 'lr3' || model === 'lre',
        );
        expect(stats).to.be.empty;
        const { options } = statChoices(robot);
        expect(options.includes('pet_weight')).to.equal(model !== 'lr3');
        expect(options.includes('next_filter_replacement')).to.equal(
          model === 'lr5' || model === 'lr5-pro',
        );
        for (const config of layouts()) {
          const view = viewOf(config);
          const { offers } = robotPicture(robot, config, fitted);
          const shown = offeredSettings(config, offers, [robot]);
          const saved = { ...config };
          dropDefaults(saved);
          assertConfig(saved);
          const context = JSON.stringify(config);
          expect(viewOf(saved), context).to.deep.equal(view);
          expect(choiceOf(saved, 'controls_style'), context).to.equal(
            config.controls_style,
          );
          expect(offeredChoices(saved, 'picture'), context).to.include(
            view.picture,
          );
          expect(shown.has('levels'), context).to.equal(
            model !== 'lr3' &&
              view.compact &&
              !view.tanks &&
              view.picture === 'none',
          );
          expect(shown.has('hopper_status'), context).to.equal(fitted);
          expect(shown.has('hopper_artwork'), context).to.equal(
            view.picture !== 'none' && offers.accessories,
          );
          expect(shown.has('details'), context).to.equal(!view.compact);
          expect(shown.has('controls_style'), context).to.equal(view.controls);
          expect(shown.has('button_style'), context).to.equal(view.actions);
          if (view.controls) {
            const panel = deviceControls(robot, hass.states, !view.actions);
            expect(panel?.actions, context).to.deep.equal(
              view.actions ? [] : faceActions(robot),
            );
          }
        }
      });
    }
  }

  it('keeps a list or at least one graph with data for every pet selection', () => {
    const hass = house() as unknown as HomeAssistant;
    const { plotted } = petSnapshot(hass, {});
    for (const weight of GRAPH_PRESENTATIONS)
      for (const visits of GRAPH_PRESENTATIONS)
        for (const show_pets of switches)
          for (const hasWeight of switches)
            for (const hasVisits of switches) {
              const config = {
                weight: { presentation: weight },
                visits: { presentation: visits },
                show_pets,
              };
              const sensors = {
                weight: hasWeight ? plotted.weight : [],
                visits: hasVisits ? plotted.visits : [],
              };
              const expected = PET_METRICS.filter(
                (key) =>
                  sensors[key].length && config[key].presentation !== 'off',
              );
              expect(petViewOf(config, sensors)).to.deep.equal({
                graphs: expected,
                showPets: show_pets || expected.length === 0,
              });
            }
  });
});
