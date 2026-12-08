import {
  backCurve,
  isCompact,
  letsGo,
  openingCurve,
  placePopover,
  thrownCurve,
} from '@common/popover';
import { expect } from 'chai';

const box = (left: number, top: number, size = 44) => ({
  left,
  top,
  right: left + size,
  bottom: top + size,
  width: size,
  height: size,
});

describe('popover.ts', () => {
  describe('placePopover', () => {
    const screen = { vw: 1200, vh: 800, width: 380, height: 400 };

    it('stands below its anchor, hanging from its trailing edge', () => {
      const place = placePopover({ ...screen, anchor: box(700, 100) });
      expect(place.side).to.equal('below');
      expect(place.top).to.equal(152);
      expect(place.left).to.equal(744 - 380);
    });

    it('goes above when there is no room below', () => {
      const place = placePopover({ ...screen, anchor: box(700, 700) });
      expect(place.side).to.equal('above');
      expect(place.top).to.equal(700 - 8 - 400);
    });

    it('keeps clear of the edge of the screen', () => {
      const place = placePopover({ ...screen, anchor: box(20, 100) });
      expect(place.left).to.equal(12);
    });

    it('goes to a side when it fits neither above nor below', () => {
      const place = placePopover({ ...screen, vh: 500, anchor: box(100, 230) });
      expect(place.side).to.equal('right');
      expect(place.left).to.equal(152);
    });

    it('is shortened on the roomiest side when it fits nowhere whole', () => {
      const place = placePopover({
        ...screen,
        vw: 420,
        height: 900,
        anchor: box(340, 100),
      });
      expect(place.side).to.equal('below');
      expect(place.maxHeight).to.equal(800 - 144 - 8 - 12);
    });

    it('falls to the foot of the screen when no side has room', () => {
      const place = placePopover({
        ...screen,
        vw: 420,
        vh: 420,
        height: 900,
        anchor: box(300, 190),
      });
      expect(place.side).to.equal('sheet');
      expect(place.maxHeight).to.equal(396);
    });

    it('says when its anchor has scrolled out of sight', () => {
      expect(placePopover({ ...screen, anchor: box(700, -90) }).side).to.equal(
        'gone',
      );
      expect(placePopover({ ...screen, anchor: null }).side).to.equal('sheet');
    });
  });

  it('counts a phone held either way up as compact', () => {
    expect(isCompact(390, 844)).to.be.true;
    expect(isCompact(844, 390)).to.be.true;
    expect(isCompact(1024, 768)).to.be.false;
  });

  describe('letsGo', () => {
    it('goes when pulled past half way', () => {
      expect(letsGo(260, 500, 0)).to.be.true;
      expect(letsGo(120, 500, 0)).to.be.false;
    });

    it('goes when flicked, however short the pull', () => {
      expect(letsGo(40, 500, 1)).to.be.true;
    });

    it('stays when the finger was heading back up', () => {
      expect(letsGo(260, 500, -0.5)).to.be.false;
      expect(letsGo(0, 500, 2)).to.be.false;
    });
  });

  describe('springs', () => {
    it('ends at its place', () => {
      for (const curve of [
        backCurve(200),
        thrownCurve(300, 1.2),
        openingCurve(),
      ]) {
        expect(curve.points[0]).to.equal(0);
        expect(curve.points.at(-1)).to.equal(1);
        expect(curve.ms).to.be.greaterThan(0).and.at.most(1000);
      }
    });

    it('springs back without passing its place', () => {
      expect(Math.max(...backCurve(200).points)).to.equal(1);
    });

    it('carries on down a little when let go still moving down', () => {
      expect(Math.min(...backCurve(200, 1).points)).to.be.lessThan(0);
    });

    it('sets off faster the faster it was thrown', () => {
      expect(thrownCurve(300, 2).points[1]).to.be.greaterThan(
        thrownCurve(300, 0.2).points[1]!,
      );
    });

    it('opens a little past full size before settling', () => {
      expect(Math.max(...openingCurve().points)).to.be.greaterThan(1);
    });
  });
});
