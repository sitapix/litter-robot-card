import { choiceOf, switchOf } from '@/config/choice';
import {
  controlsStyleOf,
  offeredChoices,
  offeredRobotSettings,
  offeredSettings,
  rowConfig,
  viewOf,
} from '@/config/view';
import {
  type ChoiceKey,
  CONFIG_CHOICES,
  CONFIG_SWITCHES,
  type Config,
  type Picture,
  ROBOT_FIELDS,
  ROBOT_SETTINGS,
  type SingleConfig,
  type SwitchKey,
} from '@type/config';
import { describe, expect, expectTypeOf, it } from 'vitest';

describe('view.ts', () => {
  const config = (settings: Partial<SingleConfig> = {}): Config => ({
    device_id: 'lr-1',
    ...settings,
  });
  const everything = { accessories: true };
  const offered = (
    settings: Partial<SingleConfig> = {},
    picture = everything,
  ): (keyof Config)[] => [...offeredSettings(config(settings), picture)];

  it('keeps each setting’s type when applying a layout default', () => {
    const compact = config({ layout: 'compact' });
    const picture = choiceOf(compact, 'picture');
    const actions = switchOf(compact, 'show_actions');
    expectTypeOf(picture).toEqualTypeOf<Picture>();
    expectTypeOf(actions).toBeBoolean();
    expectTypeOf<Required<Pick<Config, SwitchKey>>>().toEqualTypeOf<
      Record<SwitchKey, boolean>
    >();
    expect(picture).to.equal('none');
    expect(actions).to.be.false;
  });

  describe('viewOf', () => {
    it('only groups selected robots and keeps the same rows on Compact', () => {
      expect(viewOf({ robots: [{ device_id: 'lr-1' }] })).toEqual(
        viewOf(config()),
      );
      const both = { robots: [{ device_id: 'lr-1' }, { device_id: 'lr-2' }] };
      const rows = {
        compact: true,
        rows: true,
        details: true,
        picture: 'small',
        actions: false,
        controls: true,
        levels: 'inline',
        tanks: false,
      };
      expect(viewOf(both)).toEqual(rows);
      expect(viewOf({ ...both, layout: 'compact' })).toEqual({
        ...rows,
        details: false,
      });
      expect(offeredChoices(both, 'controls_style')).not.toContain('card');
      // each robot's own settings are offered per robot, apart from the card's
      const shared = offeredSettings(both, { accessories: true });
      for (const key of ROBOT_FIELDS) expect(shared.has(key), key).toBe(false);
      expect(shared.has('robots')).toBe(true);
      expect([...offeredRobotSettings(both, { accessories: true })]).toEqual([
        ...ROBOT_SETTINGS,
      ]);
      expect([...offeredRobotSettings(both, { accessories: false })]).toEqual([
        'title',
        'artwork',
        'color',
        'cleaning_entity',
      ]);
      expect([
        ...offeredRobotSettings(
          { ...both, picture: 'none' },
          { accessories: true },
        ),
      ]).toEqual(['title', 'cleaning_entity']);
      // a single robot's own settings sit among the card's
      const single = offeredSettings(config(), { accessories: false });
      for (const key of offeredRobotSettings(config(), { accessories: false }))
        expect(single.has(key), key).toBe(true);
      // a row reads every shared setting as the card resolves it
      const mixed = {
        ...both,
        gauges: 'bars' as const,
        show_timing: false,
        hopper_status: 'always' as const,
      };
      const row = rowConfig(
        mixed,
        { device_id: 'lr-2', color: 'black' },
        'Hall',
      );
      for (const key of Object.keys(CONFIG_CHOICES) as ChoiceKey[]) {
        if (ROBOT_FIELDS.some((own) => own === key)) continue;
        expect(choiceOf(row, key), key).toBe(choiceOf(mixed, key));
      }
      for (const key of Object.keys(CONFIG_SWITCHES) as SwitchKey[])
        expect(switchOf(row, key), key).toBe(switchOf(mixed, key));
      expect(row).toMatchObject({
        device_id: 'lr-2',
        title: 'Hall',
        color: 'black',
        artwork: 'auto',
      });
      // a saved in-card style gives way on a group and returns with one robot
      const inCard = { ...both, controls_style: 'card' as const };
      expect(controlsStyleOf(inCard)).toBe('popup');
      expect(rowConfig(inCard, both.robots[0]!, 'Hall').controls_style).toBe(
        'popup',
      );
      expect(
        controlsStyleOf({ device_id: 'lr-1', controls_style: 'card' }),
      ).toBe('card');
      expect(offeredChoices(both, 'picture')).toEqual(['small', 'none']);
    });

    it('gives the full card the large picture and the buttons', () => {
      expect(viewOf(config())).to.deep.equal({
        compact: false,
        rows: false,
        details: true,
        picture: 'large',
        actions: true,
        controls: true,
        levels: 'stacked',
        tanks: false,
      });
    });

    it('starts compact with tanks, no picture and no buttons, and allows a thumbnail', () => {
      expect(viewOf(config({ layout: 'compact' }))).to.deep.equal({
        compact: true,
        rows: false,
        details: false,
        picture: 'none',
        actions: false,
        controls: false,
        levels: 'inline',
        tanks: true,
      });
      expect(
        viewOf(config({ layout: 'compact', picture: 'large' })).picture,
      ).to.equal('small');
      expect(
        viewOf(config({ layout: 'compact', picture: 'medium' })).picture,
      ).to.equal('small');
    });

    it('gives the full card a medium picture when asked, with the levels stacked beside it', () => {
      const view = viewOf(config({ picture: 'medium' }));
      expect(view.picture).to.equal('medium');
      expect(view.levels).to.equal('stacked');
      expect(
        viewOf(config({ picture: 'medium', gauges: 'tanks' })).levels,
      ).to.equal('large');
    });

    it('offers the compact card the pictures it has room for', () => {
      expect(offeredChoices(config({}), 'picture')).to.include.members([
        'large',
        'medium',
      ]);
      const pictures = offeredChoices(config({ layout: 'compact' }), 'picture');
      expectTypeOf(pictures).toEqualTypeOf<readonly Picture[]>();
      expect(pictures).to.deep.equal(['small', 'none']);
    });
  });

  describe('the levels', () => {
    const levels = (settings: Partial<SingleConfig>) =>
      viewOf(config(settings)).levels;

    it('stacks them beside a large picture, and sets them large otherwise', () => {
      expect(levels({})).to.equal('stacked');
      expect(levels({ picture: 'small' })).to.equal('large');
      expect(levels({ picture: 'none' })).to.equal('large');
    });

    it('keeps tanks side by side, even beside a large picture', () => {
      expect(viewOf(config({ gauges: 'tanks' }))).to.include({
        tanks: true,
        levels: 'large',
      });
    });

    it('keeps both bar arrangements on compact without a picture', () => {
      const bars = { layout: 'compact', gauges: 'bars' } as const;
      expect(viewOf(config(bars))).to.include({
        tanks: false,
        levels: 'stacked',
      });
      expect(levels({ ...bars, levels: 'side_by_side' })).to.equal('inline');
      expect(levels({ ...bars, picture: 'small' })).to.equal('large');
    });

    it('lets compact tanks share a line with or without a photo, regardless of the bar arrangement', () => {
      for (const picture of ['none', 'small'] as const) {
        expect(viewOf(config({ layout: 'compact', picture }))).to.include({
          tanks: true,
          levels: 'inline',
        });
        expect(
          levels({
            layout: 'compact',
            picture,
            gauges: 'tanks',
            levels: 'side_by_side',
          }),
        ).to.equal('inline');
      }
    });
  });

  describe('offeredSettings', () => {
    it('offers the full card everything its picture can use, in order', () => {
      expect(offered()).to.deep.equal([
        'device_id',
        'title',
        'cleaning_entity',
        'layout',
        'gauges',
        'hopper_status',
        'show_timing',
        'show_filter_reminder',
        'show_actions',
        'button_style',
        'show_controls',
        'controls_style',
        'picture',
        'picture_side',
        'artwork',
        'color',
        'hopper_artwork',
        'details',
        'show_activity',
        'show_pets',
        'stats',
        'weight',
        'visits',
      ]);
    });

    it('only offers activity and timing supported by the selected robot and pets', () => {
      const robot = {
        name: 'LR',
        litter_level: null,
        waste_drawer: null,
        reset: null,
      };
      const picture = { accessories: false };
      const bare = offeredSettings({ device_id: 'r' }, picture, [robot], []);
      for (const key of [
        'details',
        'show_activity',
        'show_timing',
        'show_filter_reminder',
        'show_pets',
      ] as const)
        expect(bare.has(key), key).to.be.false;
      const pets = [{ id: 'ada', name: 'Ada', visits: 'sensor.ada' }];
      const graphsOnly = {
        device_id: 'r',
        show_pets: false,
        show_activity: false,
      };
      expect(offeredSettings(graphsOnly, picture, [robot], pets).has('details'))
        .to.be.true;
      expect(
        offeredSettings(
          { ...graphsOnly, weight: { entities: ['sensor.scale'] } },
          picture,
          [robot],
          [],
        ).has('details'),
      ).to.be.true;
      expect(
        offeredSettings({ device_id: 'r' }, picture, [robot], pets).has(
          'show_activity',
        ),
      ).to.be.true;
      expect(
        offeredSettings(
          { device_id: 'r', show_pets: false },
          picture,
          [robot],
          pets,
        ).has('show_activity'),
      ).to.be.false;
      const timed = {
        ...robot,
        status: 'sensor.robot',
        cycle_delay: 'select.delay',
        next_filter_replacement: 'sensor.filter',
      };
      const full = offeredSettings(
        { device_id: 'r', show_pets: false },
        picture,
        [timed],
        [],
      );
      for (const key of [
        'details',
        'show_activity',
        'show_timing',
        'show_filter_reminder',
      ] as const)
        expect(full.has(key), key).to.be.true;
    });

    it('offers compact a choice of gauges and hides the details and graphs', () => {
      const compact = offered({ layout: 'compact', picture: 'small' });
      for (const key of [
        'details',
        'show_activity',
        'show_pets',
        'stats',
        'weight',
        'visits',
        'levels',
      ] as const) {
        expect(compact).not.to.include(key);
      }
      expect(compact).to.include.members([
        'gauges',
        'artwork',
        'color',
        'hopper_artwork',
      ]);
    });

    it('offers the arrangement only for compact bars without a picture', () => {
      const bars = { layout: 'compact', gauges: 'bars' } as const;
      expect(offered({ layout: 'compact' })).not.to.include('levels');
      expect(offered(bars)).to.include.members(['gauges', 'levels']);
      expect(offered({ ...bars, picture: 'small' })).not.to.include('levels');
    });

    it('offers the picture settings only while a picture shows', () => {
      const none = offered({ picture: 'none' });
      expect(none).to.include('picture');
      for (const key of [
        'picture_side',
        'artwork',
        'color',
        'hopper_artwork',
      ] as const) {
        expect(none).not.to.include(key);
      }
    });

    it('offers a side to the large picture alone', () => {
      expect(offered({ picture: 'small' })).not.to.include('picture_side');
    });

    it('follows what the pictured model has artwork for', () => {
      const plain = offered({}, { accessories: false });
      expect(plain).not.to.include('hopper_artwork');
    });

    it('shows the action buttons and the ⋯ button each on its own', () => {
      const view = (settings: Partial<SingleConfig>) => {
        const { actions, controls } = viewOf(config(settings));
        return { actions, controls };
      };
      expect(view({ show_controls: false })).to.deep.equal({
        actions: true,
        controls: false,
      });
      expect(view({ show_actions: false })).to.deep.equal({
        actions: false,
        controls: true,
      });
      expect(view({ layout: 'compact', show_controls: true })).to.deep.equal({
        actions: false,
        controls: true,
      });
      expect(view({ layout: 'compact', show_actions: true })).to.deep.equal({
        actions: true,
        controls: false,
      });
    });

    it('offers each style only with the button it styles', () => {
      const noButtons = offered({ show_actions: false });
      expect(noButtons).not.to.include('button_style');
      expect(noButtons).to.include('controls_style');
      const noControls = offered({ show_controls: false });
      expect(noControls).not.to.include('controls_style');
      expect(noControls).to.include('button_style');
      const compact = offered({ layout: 'compact' });
      expect(compact).not.to.include('controls_style');
      expect(compact).not.to.include('button_style');
      expect(
        offered({ layout: 'compact', show_actions: true, show_controls: true }),
      ).to.include.members(['controls_style', 'button_style']);
    });
  });
});
