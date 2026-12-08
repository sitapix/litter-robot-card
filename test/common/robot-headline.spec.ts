import type { DutyReport } from '@/types/types';
import { robotHeadline } from '@common/robot-headline';
import type { HomeAssistant } from '@hass/types';
import { expect } from 'chai';

describe('robot-headline.ts', () => {
  const duty = {
    name: 'Laundry',
    model: 'Litter-Robot 5',
    serial_number: 'LR5-1',
    status: 'sensor.status',
    online: 'binary_sensor.online',
    sleeping: 'binary_sensor.sleeping',
    drawer_removed: 'binary_sensor.drawer',
    bonnet_removed: 'binary_sensor.bonnet',
    laser_dirty: 'binary_sensor.laser',
    power_status: 'binary_sensor.power',
  } as unknown as DutyReport;

  const headline = (states: Record<string, string>) =>
    robotHeadline(
      duty,
      Object.fromEntries(
        Object.entries(states).map(([id, state]) => [id, { state }]),
      ) as unknown as HomeAssistant['states'],
    );

  it('shows the status of a robot with nothing wrong', () => {
    const result = headline({ 'sensor.status': 'rdy' });
    expect(result.alerts).to.be.empty;
    expect(result.line).to.equal('status');
    expect(result.advice).to.be.undefined;
    expect(result.wasteCueSaid).to.be.false;
  });

  it('raises each alert by the state that means trouble', () => {
    const result = headline({
      'sensor.status': 'ccp',
      'binary_sensor.drawer': 'on',
      'binary_sensor.laser': 'off',
      'binary_sensor.power': 'off',
    });
    expect(result.alerts).to.deep.equal([
      { id: 'binary_sensor.drawer', label: 'Reinsert waste drawer' },
      { id: 'binary_sensor.power', label: 'On battery backup' },
    ]);
    // a robot at work still says so beside its alerts
    expect(result.line).to.equal('status');
  });

  it('lets an alert stand in for "ready" and for the status that repeats it', () => {
    expect(
      headline({ 'sensor.status': 'rdy', 'binary_sensor.drawer': 'on' }).line,
    ).to.equal('none');
    const bonnet = headline({
      'sensor.status': 'br',
      'binary_sensor.bonnet': 'on',
    });
    expect(bonnet.line).to.equal('none');
    expect(bonnet.advice).to.be.undefined;
    // a bonnet status with some other alert is still its own news
    expect(
      headline({ 'sensor.status': 'br', 'binary_sensor.drawer': 'on' }).line,
    ).to.equal('status');
  });

  it('goes by offline, whatever status was last reported', () => {
    const result = headline({
      'sensor.status': 'rdy',
      'binary_sensor.online': 'off',
      'binary_sensor.sleeping': 'on',
    });
    expect(result.status).to.equal('offline');
    expect(result.line).to.equal('offline');
    expect(result.advice).to.contain('Wi-Fi');
  });

  it('says an idle robot in its sleep window is sleeping', () => {
    const asleep = { 'binary_sensor.sleeping': 'on' };
    expect(headline({ ...asleep, 'sensor.status': 'rdy' }).line).to.equal(
      'sleeping',
    );
    expect(headline({ ...asleep, 'sensor.status': 'ccp' }).line).to.equal(
      'status',
    );
  });

  it('gives a fault its advice and the article for this robot', () => {
    const result = headline({ 'sensor.status': 'hpf' });
    expect(result.advice).to.be.a('string');
    expect(result.helpUrl).to.contain('litter-robot-5-position-fault');
  });

  it('counts the waste cue as said only while the status names a full drawer', () => {
    expect(headline({ 'sensor.status': 'dfs' }).wasteCueSaid).to.be.true;
    expect(headline({ 'sensor.status': 'df1' }).wasteCueSaid).to.be.false;
    expect(
      headline({ 'sensor.status': 'dfs', 'binary_sensor.online': 'off' })
        .wasteCueSaid,
    ).to.be.false;
  });
});
