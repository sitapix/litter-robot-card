import { reducedMotion } from '@common/environment';
import { css, LitElement, unsafeCSS, type PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';

/** The clip rests on the still for its first second and its last moments. */
const REVEAL_S = 1;
const CONCEAL_S = 119.35;
const FADE_MS = 160;

let supported: boolean | undefined;

/** Whether this browser can mask an element and play the clips at all. */
const canShow = (): boolean => {
  supported ??=
    typeof CSS !== 'undefined' &&
    (CSS.supports('mask-image', 'url(x)') ||
      CSS.supports('-webkit-mask-image', 'url(x)')) &&
    !!document
      .createElement('video')
      .canPlayType('video/mp4; codecs="avc1.42C01E"');
  return supported;
};

/**
 * The Litter-Robot 5's globe turning, laid over the robot's photo while it
 * cleans. It is an illustration of activity, not the globe's real position.
 *
 * The photo underneath is the fallback for everything: reduced motion, a
 * hidden tab, a card off screen, a browser that will not play the clip. The
 * clip is fetched only once it is going to be shown, and it begins and ends
 * on the photo's own pixels, so it fades in and out over a still picture.
 */
@customElement('litter-robot-globe-motion')
export class LitterRobotGlobeMotion extends LitElement {
  /** The clip for this robot's colour */
  @property() clip = '';

  /** The shape of the globe's opening, which keeps the clip off the rim */
  @property() mask = '';

  /** True while the robot is cleaning */
  @property({ type: Boolean }) playing = false;

  private _video?: HTMLVideoElement;
  private _inView = false;
  private _seen?: IntersectionObserver;
  private readonly _reduced = reducedMotion();

  private readonly _resync = (): void => this._sync(false);

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener('visibilitychange', this._resync);
    this._reduced?.addEventListener('change', this._resync);
    if (typeof IntersectionObserver === 'undefined') {
      this._inView = true;
      return;
    }
    this._seen = new IntersectionObserver(([entry]) => {
      this._inView = !!entry?.isIntersecting;
      this._sync(false);
    });
    this._seen.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('visibilitychange', this._resync);
    this._reduced?.removeEventListener('change', this._resync);
    this._seen?.disconnect();
    this._seen = undefined;
    this._inView = false;
    this._hide(false);
  }

  protected override updated(changed: PropertyValues<this>): void {
    // another colour is another clip
    if (changed.has('clip') || changed.has('mask')) this._hide(false);
    // only the robot finishing fades; everything else just goes
    this._sync(changed.has('playing') && !this.playing);
  }

  private _sync(fade: boolean): void {
    const show =
      this.playing &&
      !!this.clip &&
      this._inView &&
      !document.hidden &&
      !this._reduced?.matches &&
      canShow();
    if (!show) {
      this._hide(fade);
      return;
    }
    const video = this._video ?? this._show();
    if (!video.paused) return;
    // a refused or failed play leaves the photo, which is the right picture
    Promise.resolve()
      .then(() => video.play())
      .catch(() => {
        if (video === this._video) this._hide(false);
      });
  }

  private _show(): HTMLVideoElement {
    const video = document.createElement('video');
    this._video = video;
    video.setAttribute('aria-hidden', 'true');
    // as attributes too: some WebKit versions decide whether a clip may start
    // on its own from the markup, not the properties
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = 'none';
    video.disablePictureInPicture = true;
    const opening = `url("${this.mask}")`;
    video.style.setProperty('-webkit-mask-image', opening);
    video.style.setProperty('mask-image', opening);
    const update = () => {
      if (video !== this._video) return;
      const time = video.currentTime;
      video.classList.toggle(
        'visible',
        video.readyState >= 2 &&
          !video.paused &&
          time >= REVEAL_S &&
          time < CONCEAL_S,
      );
    };
    // The media's own clock shows and hides the clip at its resting ends, so
    // nothing here runs per frame.
    if (
      typeof VTTCue === 'function' &&
      typeof video.addTextTrack === 'function'
    ) {
      const track = video.addTextTrack('metadata');
      track.mode = 'hidden';
      track.addCue(new VTTCue(REVEAL_S, CONCEAL_S, 'turn'));
      track.addEventListener('cuechange', update);
    } else {
      video.addEventListener('timeupdate', update);
    }
    for (const event of ['loadeddata', 'playing', 'seeked']) {
      video.addEventListener(event, update);
    }
    video.addEventListener('error', () => {
      if (video === this._video) this._hide(false);
    });
    video.src = this.clip;
    this.renderRoot.append(video);
    return video;
  }

  private _hide(fade: boolean): void {
    const video = this._video;
    if (!video) return;
    this._video = undefined;
    video.pause();
    video.classList.remove('visible');
    const release = () => {
      video.remove();
      video.removeAttribute('src');
      video.load();
    };
    if (fade) setTimeout(release, FADE_MS);
    else release();
  }

  /*
   * Where the globe's opening sits in the 560 × 702 photo, as a share of the
   * 4:5 box the photo is centred in. Measured from the top left whatever the
   * language's direction: it is a place in a picture.
   */
  static override readonly styles = css`
    :host {
      position: absolute;
      left: 33.97435897%;
      top: 10.54131054%;
      width: 51.99430199%;
      height: 41.5954416%;
      pointer-events: none;
    }
    video {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: fill;
      -webkit-mask: center / 100% 100% no-repeat;
      mask: center / 100% 100% no-repeat;
      opacity: 0;
      transition: opacity ${unsafeCSS(FADE_MS)}ms linear;
    }
    video.visible {
      opacity: 1;
    }
    @media (prefers-reduced-motion: reduce) {
      :host {
        display: none;
      }
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'litter-robot-globe-motion': LitterRobotGlobeMotion;
  }
}
