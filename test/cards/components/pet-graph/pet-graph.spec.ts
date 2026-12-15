import {
  LitterRobotPetGraph,
  renderPetHistory,
} from '@cards/components/pet-graph/pet-graph';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { GRAPH_DEFAULTS } from '@type/config';
import { nothing, type TemplateResult } from 'lit';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest';

describe('pet-graph.ts (LitterRobotPetGraph)', () => {
  let mockHass: HomeAssistant;
  let mockCreateCardElement: Mock;

  beforeEach(() => {
    mockCreateCardElement = vi.fn(() => document.createElement('div'));

    globalThis.litterRobotCardHelpers = {
      createCardElement: mockCreateCardElement,
      createRowElement: vi.fn(),
    };

    mockHass = {
      connection: {
        subscribeMessage: () => Promise.resolve(() => {}),
      },
    } as unknown as HomeAssistant;
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'litterRobotCardHelpers');
  });

  const mountWeight = () => {
    const el = new LitterRobotPetGraph();
    el.hass = mockHass;
    el.metric = 'weight';
    return el;
  };

  const mountVisits = () => {
    const el = new LitterRobotPetGraph();
    el.hass = mockHass;
    el.metric = 'visits';
    return el;
  };

  it('renders nothing when there are no entities', () => {
    expect(mountWeight().render()).to.equal(nothing);
  });

  it('creates a statistics-graph card with weight defaults when options are omitted', () => {
    const el = mountWeight();
    el.entities = ['sensor.cat_weight'];

    el.render();

    expect(mockCreateCardElement).toHaveBeenCalledOnce();
    expect(mockCreateCardElement.mock.calls[0]![0]).to.deep.equal({
      type: 'statistics-graph',
      entities: ['sensor.cat_weight'],
      days_to_show: GRAPH_DEFAULTS.weight.days_to_show,
      stat_types: GRAPH_DEFAULTS.weight.stat_types,
      chart_type: 'line',
      hide_legend: false,
      period: 'day',
    });
  });

  it('creates a statistics-graph of daily totals as bars for visits by default', () => {
    const el = mountVisits();
    el.entities = ['sensor.ellie_visits_today'];

    el.render();

    expect(mockCreateCardElement.mock.calls[0]![0]).to.deep.equal({
      type: 'statistics-graph',
      entities: ['sensor.ellie_visits_today'],
      days_to_show: GRAPH_DEFAULTS.visits.days_to_show,
      stat_types: GRAPH_DEFAULTS.visits.stat_types,
      chart_type: 'bar-stack',
      hide_legend: false,
      period: 'day',
    });
  });

  it('creates a history-graph card with the weight default hours_to_show', () => {
    const el = mountWeight();
    el.type = 'history';
    el.options = { presentation: 'history' };
    el.entities = ['sensor.cat_weight'];

    el.render();

    expect(mockCreateCardElement.mock.calls[0]![0]).to.deep.equal({
      type: 'history-graph',
      entities: ['sensor.cat_weight'],
      hours_to_show: GRAPH_DEFAULTS.weight.hours_to_show,
      show_names: true,
    });
  });

  it('creates a history-graph card with the visits default hours_to_show', () => {
    const el = mountVisits();
    el.type = 'history';
    el.options = { presentation: 'history' };
    el.entities = ['sensor.ellie_visits_today'];

    el.render();

    expect(mockCreateCardElement.mock.calls[0]![0]).to.deep.equal({
      type: 'history-graph',
      entities: ['sensor.ellie_visits_today'],
      hours_to_show: GRAPH_DEFAULTS.visits.hours_to_show,
      show_names: true,
    });
  });

  it('uses the configured hours_to_show when set', () => {
    const el = mountWeight();
    el.type = 'history';
    el.options = { presentation: 'history', hours_to_show: 48 };
    el.entities = ['sensor.cat_weight'];

    el.render();

    expect(mockCreateCardElement.mock.calls[0]![0].hours_to_show).to.equal(48);
  });

  it('sets show_names to false when hide_names is enabled', () => {
    const el = mountWeight();
    el.type = 'history';
    el.options = { presentation: 'history', hide_names: true };
    el.entities = ['sensor.cat_weight'];

    el.render();

    expect(mockCreateCardElement.mock.calls[0]![0].show_names).to.equal(false);
  });

  it('passes configured statistics options through', () => {
    const el = mountWeight();
    el.options = {
      presentation: 'statistics',
      days_to_show: 90,
      period: 'week',
      stat_types: ['mean', 'max'],
      chart_type: 'bar',
      hide_names: true,
    };
    el.entities = ['sensor.cat_weight'];

    el.render();

    expect(mockCreateCardElement.mock.calls[0]![0]).to.deep.equal({
      type: 'statistics-graph',
      entities: ['sensor.cat_weight'],
      days_to_show: 90,
      period: 'week',
      stat_types: ['mean', 'max'],
      chart_type: 'bar',
      hide_legend: true,
    });
  });

  it('creates the native chart on first open and keeps it mounted when closed', async () => {
    const graph = mountWeight();
    graph.collapsed = true;
    graph.entities = ['sensor.cat_weight'];
    const host = await fixture('<div></div>');
    host.append(graph);
    await graph.updateComplete;

    const root = graph.shadowRoot!;
    const heading = root.querySelector('button')!;
    const content = root.getElementById(
      heading.getAttribute('aria-controls')!,
    )!;
    expect(heading.textContent.trim()).to.equal('Pet weight');
    expect(heading.getAttribute('aria-expanded')).to.equal('false');
    expect(content.hidden).to.be.true;
    expect(mockCreateCardElement).not.toHaveBeenCalled();

    heading.click();
    await graph.updateComplete;
    const chart = mockCreateCardElement.mock.results[0]!.value;
    expect(content.hidden).to.be.false;
    expect(content.firstElementChild).to.equal(chart);

    heading.click();
    await graph.updateComplete;
    expect(content.hidden).to.be.true;
    expect(content.firstElementChild).to.equal(chart);

    heading.click();
    await graph.updateComplete;
    expect(content.firstElementChild).to.equal(chart);
    expect(mockCreateCardElement).toHaveBeenCalledOnce();
  });

  it('hands the same card each new hass instead of building it again', () => {
    const el = mountWeight();
    el.entities = ['sensor.cat_weight'];

    el.render();
    const card = mockCreateCardElement.mock.results[0]!.value as HTMLElement & {
      hass?: HomeAssistant;
    };
    const later = { ...mockHass };
    el.hass = later;
    el.render();

    expect(mockCreateCardElement).toHaveBeenCalledOnce();
    expect(card.hass).to.equal(later);
  });

  it('builds a new card when what it plots changes', () => {
    const el = mountWeight();
    el.entities = ['sensor.cat_weight'];

    el.render();
    el.options = { presentation: 'statistics', days_to_show: 90 };
    el.render();

    expect(mockCreateCardElement).toHaveBeenCalledTimes(2);
  });

  it('opens the visits chart by default with the same heading as the other sections', async () => {
    const graph = mountVisits();
    graph.entities = ['sensor.ellie_visits_today'];
    const host = await fixture('<div></div>');
    host.append(graph);
    await graph.updateComplete;
    const heading = graph.shadowRoot!.querySelector('button')!;
    expect(heading.textContent.trim()).to.equal('Pet visits');
    expect(heading.getAttribute('aria-expanded')).to.equal('true');
  });

  it('reads its settings from the options prop', () => {
    const el = mountVisits();
    el.options = { days_to_show: 14 };
    el.entities = ['sensor.ellie_visits_today'];

    el.render();

    const result = mockCreateCardElement.mock.calls[0]![0];
    expect(result.type).to.equal('statistics-graph');
    expect(result.days_to_show).to.equal(14);
  });

  describe('renderPetHistory', () => {
    const sensors = [
      {
        entity: 'sensor.cat_weight',
        pet: { id: 'cat', name: 'Cat' },
        place: 0,
      },
    ];

    it('renders nothing while the section is off', () => {
      expect(
        renderPetHistory(mockHass, 'weight', { presentation: 'off' }, sensors),
      ).to.equal(nothing);
    });

    it('renders nothing with nothing to plot', () => {
      expect(
        renderPetHistory(mockHass, 'weight', { presentation: 'trend' }, []),
      ).to.equal(nothing);
    });

    it('draws the trend for a trend section, with each sensor’s pet', async () => {
      const rendered = (await fixture(
        renderPetHistory(
          mockHass,
          'visits',
          { presentation: 'trend', collapsed: true },
          sensors,
        ) as TemplateResult,
      )) as HTMLElementTagNameMap['litter-robot-pet-trend'];

      expect(rendered.localName).to.equal('litter-robot-pet-trend');
      expect(rendered.sensors).to.equal(sensors);
      expect(rendered.metric).to.equal('visits');
      expect(rendered.collapsed).to.equal(true);
    });

    it("wraps Home Assistant's graph the section names", async () => {
      const section = {
        presentation: 'history',
        hours_to_show: 48,
        collapsed: true,
      } as const;
      const rendered = (await fixture(
        renderPetHistory(
          mockHass,
          'weight',
          section,
          sensors,
        ) as TemplateResult,
      )) as LitterRobotPetGraph;

      expect(rendered).to.be.instanceOf(LitterRobotPetGraph);
      expect(rendered.type).to.equal('history');
      expect(rendered.metric).to.equal('weight');
      expect(rendered.entities).to.deep.equal(['sensor.cat_weight']);
      expect(rendered.options).to.equal(section);
      expect(rendered.collapsed).to.be.true;
    });

    it('does not build the graph again for the same sensors in a new list', async () => {
      const graph = (await fixture(
        renderPetHistory(
          mockHass,
          'weight',
          { presentation: 'history' },
          sensors,
        ) as TemplateResult,
      )) as LitterRobotPetGraph;
      graph.entities = ['sensor.cat_weight'];
      expect(graph.isUpdatePending).to.be.false;
      graph.entities = ['sensor.cat_weight', 'sensor.dog_weight'];
      expect(graph.isUpdatePending).to.be.true;
    });
  });
});
