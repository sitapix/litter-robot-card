import { LitterRobotControlsEntityRow } from '@cards/components/controls/controls-entity-row';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html, nothing } from 'lit';
import { stub } from 'sinon';

describe('controls-entity-row.ts (LitterRobotControlsEntityRow)', () => {
  const hass = {
    connection: {
      subscribeMessage: () => Promise.resolve(() => {}),
    },
  } as unknown as HomeAssistant;

  let createRowElement: sinon.SinonStub;

  beforeEach(() => {
    createRowElement = stub().callsFake(() => document.createElement('div'));
    globalThis.litterRobotCardHelpers = {
      createCardElement: stub(),
      createRowElement,
      createHuiElement: stub(),
    };
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'litterRobotCardHelpers');
  });

  it('renders nothing when entity is not set', async () => {
    const el = await fixture<LitterRobotControlsEntityRow>(
      html`<litter-robot-controls-entity-row
        .hass=${hass}
      ></litter-robot-controls-entity-row>`,
    );

    expect(el.shadowRoot?.querySelector('.row-host')).to.be.null;
    expect(createRowElement.called).to.be.false;
  });

  it('renders nothing if card helpers are not resolved yet', () => {
    Reflect.deleteProperty(globalThis, 'litterRobotCardHelpers');

    const el = new LitterRobotControlsEntityRow();
    el.hass = hass;
    el.entity = 'select.lr_globe_light';

    expect(el.render()).to.equal(nothing);
  });

  const entity = 'select.lr_globe_light';
  const withOptions = (
    value: string,
    callService = stub().resolves(undefined),
  ): HomeAssistant =>
    ({
      ...hass,
      callService,
      states: {
        [entity]: {
          entity_id: entity,
          state: value,
          attributes: {
            friendly_name: 'Globe light',
            options: ['auto', 'on', 'off'],
          },
        },
      },
      formatEntityState: (_state: unknown, option: string) =>
        ({ auto: 'Automatic', on: 'On', off: 'Off' })[option] ?? option,
    }) as unknown as HomeAssistant;

  it('sends only where arrow keys come to rest on a closed picker', async () => {
    const callService = stub().resolves();
    const el = await fixture<LitterRobotControlsEntityRow>(
      html`<litter-robot-controls-entity-row
        .hass=${withOptions('auto', callService)}
        .entity=${entity}
      ></litter-robot-controls-entity-row>`,
    );
    const select = el.shadowRoot!.querySelector('select')!;
    for (const option of ['on', 'off']) {
      select.dispatchEvent(new Event('keydown'));
      select.value = option;
      select.dispatchEvent(new Event('change'));
    }
    await el.updateComplete;
    expect(callService.called).to.be.false;
    expect(el.shadowRoot!.querySelector('.value')?.textContent).to.equal('Off');
    select.dispatchEvent(new Event('blur'));
    expect(callService.callCount).to.equal(1);
    expect(callService.firstCall.args[2]).to.deep.equal({
      entity_id: entity,
      option: 'off',
    });
  });

  it('labels the native picker and sends the raw option selected anywhere on its row', async () => {
    const callService = stub();
    let finish!: () => void;
    callService.returns(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    const el = await fixture<LitterRobotControlsEntityRow>(
      html`<litter-robot-controls-entity-row
        .hass=${withOptions('auto', callService)}
        .entity=${entity}
      ></litter-robot-controls-entity-row>`,
    );
    const select = el.shadowRoot!.querySelector('select')!;
    expect(select.closest('label')?.control).to.equal(select);
    expect(
      el.shadowRoot!.getElementById(select.getAttribute('aria-labelledby')!)
        ?.textContent,
    ).to.equal('Globe light');
    expect(el.shadowRoot!.querySelector('.value')?.textContent).to.equal(
      'Automatic',
    );
    expect(select.value).to.equal('auto');
    select.value = 'off';
    select.dispatchEvent(new Event('change'));
    await el.updateComplete;
    expect(callService.firstCall.args).to.deep.equal([
      'select',
      'select_option',
      { entity_id: entity, option: 'off' },
    ]);
    // busy, but not disabled: disabling it would drop keyboard focus
    expect(select.getAttribute('aria-busy')).to.equal('true');
    expect(select.disabled).to.be.false;
    expect(el.shadowRoot!.querySelector('.value')?.textContent).to.equal('Off');
    finish();
    await Promise.resolve();
    await el.updateComplete;
    expect(select.getAttribute('aria-busy')).to.equal('false');
    el.hass = withOptions('on', callService);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.value')?.textContent).to.equal('On');
    expect(select.value).to.equal('on');
  });

  it('can reverse a saved choice before the integration sends its next state', async () => {
    const callService = stub().resolves(undefined);
    const el = await fixture<LitterRobotControlsEntityRow>(
      html`<litter-robot-controls-entity-row
        .hass=${withOptions('auto', callService)}
        .entity=${entity}
      ></litter-robot-controls-entity-row>`,
    );
    const select = el.shadowRoot!.querySelector('select')!;
    for (const option of ['off', 'auto']) {
      select.value = option;
      select.dispatchEvent(new Event('change'));
      await Promise.resolve();
      await el.updateComplete;
      el.hass = withOptions('auto', callService);
      await el.updateComplete;
      expect(select.value).to.equal(option);
    }
    expect(
      callService.getCalls().map((call) => call.args[2].option),
    ).to.deep.equal(['off', 'auto']);
  });

  it('restores the reported choice after a failed save and supports a retry', async () => {
    const callService = stub().resolves(undefined);
    callService.onFirstCall().rejects(new Error('Disconnected'));
    const el = await fixture<LitterRobotControlsEntityRow>(
      html`<litter-robot-controls-entity-row
        .hass=${withOptions('auto', callService)}
        .entity=${entity}
      ></litter-robot-controls-entity-row>`,
    );
    const select = el.shadowRoot!.querySelector('select')!;
    const choose = () => {
      select.value = 'off';
      select.dispatchEvent(new Event('change'));
    };
    choose();
    await Promise.resolve();
    await el.updateComplete;
    expect(select.value).to.equal('auto');
    expect(
      el.shadowRoot!.querySelector('[role="status"]')?.textContent,
    ).to.include('Couldn’t save');
    choose();
    expect(callService.calledTwice).to.be.true;
    el.hass = withOptions('unavailable', callService);
    await el.updateComplete;
    expect(select.disabled).to.be.true;
    expect(select.value).to.equal('unavailable');
  });

  it('createRowElement config, assigns hass, and wraps in .row-host', async () => {
    interface RowHost extends HTMLElement {
      hass?: HomeAssistant;
    }
    const mockRow = document.createElement('div') as RowHost;
    createRowElement.returns(mockRow);

    const el = await fixture<LitterRobotControlsEntityRow>(
      html`<litter-robot-controls-entity-row
        .hass=${hass}
        .entity=${'select.lr_globe_light'}
      ></litter-robot-controls-entity-row>`,
    );
    await el.updateComplete;

    expect(createRowElement.calledOnce).to.be.true;
    expect(createRowElement.firstCall.args[0]).to.deep.equal({
      entity: 'select.lr_globe_light',
    });
    expect(mockRow.hass).to.equal(hass);

    const host = el.shadowRoot?.querySelector('.row-host');
    expect(host).to.not.be.null;
    expect(host!.contains(mockRow)).to.be.true;
  });

  describe("rows drawn without Home Assistant's own row", () => {
    const mount = async (
      id: string,
      state: string,
      { callService = stub().resolves(undefined), date = false } = {},
    ) => {
      const el = await fixture<LitterRobotControlsEntityRow>(
        html`<litter-robot-controls-entity-row
          .hass=${{ ...hass, language: 'en', callService, states: { [id]: { entity_id: id, state, attributes: {} } } } as unknown as HomeAssistant}
          .entity=${id}
          .date=${date}
          label="Setting"
        ></litter-robot-controls-entity-row>`,
      );
      return { root: el.shadowRoot!, callService, el };
    };

    it('turns a switch on and off with a labelled switch control', async () => {
      const { root, callService, el } = await mount('switch.lock', 'off');
      const toggle = root.querySelector<HTMLInputElement>('[role=switch]')!;
      expect(createRowElement.called).to.be.false;
      expect(root.querySelector('#setting-name')?.textContent).to.equal(
        'Setting',
      );
      expect(toggle.getAttribute('aria-labelledby')).to.equal('setting-name');
      expect(toggle.checked).to.be.false;
      toggle.click();
      expect(callService.firstCall.args).to.deep.equal([
        'switch',
        'turn_on',
        { entity_id: 'switch.lock' },
      ]);
      await el.updateComplete;
      expect(toggle.checked).to.be.true;
    });

    it('puts a switch back and says so when the change fails', async () => {
      const { root, el } = await mount('switch.lock', 'on', {
        callService: stub().rejects(new Error('offline')),
      });
      const toggle = root.querySelector<HTMLInputElement>('[role=switch]')!;
      toggle.click();
      await new Promise((resolve) => setTimeout(resolve));
      await el.updateComplete;
      expect(toggle.checked).to.be.true;
      expect(root.querySelector('[role=status]')?.textContent).to.contain(
        'Try again',
      );
    });

    it('sets a time entity from a time field', async () => {
      const { root, callService } = await mount('time.start', '22:00:00');
      const field = root.querySelector<HTMLInputElement>('input[type=time]')!;
      expect(field.value).to.equal('22:00');
      // every digit typed is a change; only the time left in the field is sent
      for (const typed of ['02:00', '21:00', '21:30']) {
        field.value = typed;
        field.dispatchEvent(new Event('change'));
      }
      expect(callService.called).to.be.false;
      field.dispatchEvent(new Event('blur'));
      expect(callService.callCount).to.equal(1);
      expect(callService.firstCall.args).to.deep.equal([
        'time',
        'set_value',
        { entity_id: 'time.start', time: '21:30:00' },
      ]);
    });

    it('shows a sensor as a reading, a timestamp as its date', async () => {
      const { root } = await mount('sensor.due', '2027-01-02T12:00:00+00:00', {
        date: true,
      });
      expect(root.querySelector('input, select')).to.be.null;
      expect(root.querySelector('.value')?.textContent).to.equal('Jan 2, 2027');
    });
  });
});
