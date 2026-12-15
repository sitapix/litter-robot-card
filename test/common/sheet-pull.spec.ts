import { backCurve, thrownCurve } from '@common/popover';
import { type PullPress, SheetPull } from '@common/sheet-pull';
import { describe, expect, it } from 'vitest';

/** The sheet's height, in px: half way is 250. */
const HEIGHT = 500;

/** A pull begun 100 px across and down, on the list at its top. */
const pressed = (press: Partial<PullPress> = {}): SheetPull => {
  const pull = new SheetPull();
  pull.begin({
    x: 100,
    y: 100,
    onTitleBar: false,
    scrolled: 0,
    from: 0,
    ...press,
  });
  return pull;
};

describe('sheet-pull.ts', () => {
  describe('taking the sheet', () => {
    it('waits until a press has gone 6 px before saying where it is going', () => {
      const pull = pressed();
      expect(pull.move(103, 104, 0)).to.equal('wait');
      expect(pull.move(100, 106, 16)).to.equal(6);
    });

    it('leaves a sideways swipe to the list', () => {
      const pull = pressed();
      expect(pull.move(130, 110, 16)).to.equal('pass');
      // the list has the press now, however far down it goes after
      expect(pull.move(130, 220, 32)).to.equal('pass');
      expect(pull.pressed).to.be.false;
      expect(pull.end(true, HEIGHT, 1000)).to.be.undefined;
    });

    it('takes a downward drag on the list only when the list is at its top', () => {
      expect(pressed({ scrolled: 120 }).move(100, 140, 16)).to.equal('pass');
      expect(pressed({ scrolled: 0 }).move(100, 140, 16)).to.equal(40);
      // a list bounced past its top is at its top
      expect(pressed({ scrolled: -8 }).move(100, 140, 16)).to.equal(40);
    });

    it('takes a downward drag on the title bar wherever the list is', () => {
      const pull = pressed({ onTitleBar: true, scrolled: 300 });
      expect(pull.move(100, 140, 16)).to.equal(40);
      expect(pressed({ onTitleBar: true }).move(100, 60, 16)).to.equal('pass');
    });

    it('follows the finger exactly, and never rises past its place', () => {
      const pull = pressed();
      expect(pull.move(100, 160, 0)).to.equal(60);
      expect(pull.move(140, 130, 16)).to.equal(30);
      expect(pull.move(100, 40, 32)).to.equal(0);
      expect(pull.drawn).to.equal(0);
    });

    it('resumes from where it is when caught on its way back', () => {
      const pull = pressed({ from: 80 });
      expect(pull.drawn).to.equal(80);
      // caught, it takes the first move however small and whichever way
      expect(pull.move(101, 102, 0)).to.equal(82);
      expect(pull.move(130, 100, 16)).to.equal(80);

      const held = pressed({ from: 80 });
      expect(held.end(true, HEIGHT, 1000)).to.deep.equal({
        goes: false,
        by: 80,
        curve: backCurve(80, 0),
      });
    });

    it('keeps the first press when a second comes down', () => {
      const pull = pressed();
      pull.begin({ x: 0, y: 400, onTitleBar: false, scrolled: 0, from: 0 });
      expect(pull.move(100, 140, 0)).to.equal(40);
    });
  });

  describe('letting go', () => {
    it('goes when let go past half way, and springs back short of it', () => {
      const far = pressed();
      far.move(100, 360, 0);
      expect(far.end(true, HEIGHT, 1000)).to.deep.equal({
        goes: true,
        by: 260,
        curve: thrownCurve(240, 0),
      });

      const near = pressed();
      near.move(100, 220, 0);
      expect(near.end(true, HEIGHT, 1000)).to.deep.equal({
        goes: false,
        by: 120,
        curve: backCurve(120, 0),
      });
      expect(near.drawn).to.equal(0);
    });

    it('goes when flicked past the speed threshold, however short the pull', () => {
      const pull = pressed();
      pull.move(100, 110, 0);
      pull.move(100, 140, 30);
      // on out at the finger's 1 px a ms
      expect(pull.end(true, HEIGHT, 1000)).to.deep.equal({
        goes: true,
        by: 40,
        curve: thrownCurve(460, 1),
      });
    });

    it('springs back from a short pull let go slowly', () => {
      const pull = pressed();
      pull.move(100, 110, 0);
      pull.move(100, 140, 100);
      expect(pull.end(true, HEIGHT, 1000)).to.include({ goes: false, by: 40 });
    });

    it('reads the speed from the last 100 ms only', () => {
      const flung = pressed();
      flung.move(100, 110, 0);
      flung.move(100, 200, 60);
      expect(flung.end(true, HEIGHT, 1000)).to.include({ goes: true });

      // the same flick, then held still: let go, it has no speed left
      const held = pressed();
      held.move(100, 110, 0);
      held.move(100, 200, 60);
      held.move(100, 200, 300);
      expect(held.end(true, HEIGHT, 1000)).to.include({ goes: false, by: 100 });
    });

    it('springs back when the finger was heading back up, even past half way', () => {
      const pull = pressed();
      pull.move(100, 420, 0);
      pull.move(100, 360, 40);
      expect(pull.end(true, HEIGHT, 1000)).to.include({
        goes: false,
        by: 260,
      });
    });

    it('stays put when let go at its place, however fast it was going down', () => {
      const pull = pressed();
      pull.move(100, 110, 0);
      pull.move(100, 20, 200);
      pull.move(100, 60, 230);
      expect(pull.end(true, HEIGHT, 1000)).to.deep.equal({
        goes: false,
        by: 0,
        curve: undefined,
      });
    });

    it('springs back however far it went when the browser takes the press away', () => {
      const pull = pressed();
      pull.move(100, 500, 0);
      expect(pull.end(false, HEIGHT, 1000)).to.include({
        goes: false,
        by: 400,
      });
    });
  });

  describe('the click a pull ends with', () => {
    it('is swallowed right after a pull, once', () => {
      const pull = pressed();
      pull.move(100, 140, 0);
      pull.end(true, HEIGHT, 1000);
      expect(pull.claimsClick(1100)).to.be.true;
      expect(pull.claimsClick(1150)).to.be.false;
    });

    it('goes through 350 ms after a pull', () => {
      const pull = pressed();
      pull.move(100, 140, 0);
      pull.end(true, HEIGHT, 1000);
      expect(pull.claimsClick(1351)).to.be.false;
    });

    it('goes through after a press that never pulled', () => {
      const tap = pressed();
      expect(tap.move(102, 103, 0)).to.equal('wait');
      expect(tap.end(true, HEIGHT, 1000)).to.be.undefined;
      expect(tap.claimsClick(1000)).to.be.false;

      const caught = pressed({ from: 80 });
      caught.end(true, HEIGHT, 1000);
      expect(caught.claimsClick(1000)).to.be.false;

      expect(new SheetPull().claimsClick(0)).to.be.false;
    });
  });
});
