import { css } from 'lit';
import {
  buttonReset,
  focusRing,
  pressDim,
  pressDimActive,
  summaryChevron,
  summaryReset,
} from '../button-styles';

const disclosure = css`
  ${summaryChevron}
  summary {
    ${summaryReset}
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:var(--_lr-space-item);
    min-block-size:var(--_lr-target);
  }
  summary > svg { flex:none; }
  summary:focus-visible, button:focus-visible, .plot:focus-visible {
    ${focusRing}
    outline-offset:-2px;
    border-radius:6px;
  }
  @media (prefers-reduced-motion:no-preference) {
    details[open] > :not(summary) {animation:arrive var(--_lr-arrive) ease-out;}
    @keyframes arrive {from {opacity:0}}
  }
`;

export const weekStyles = css`
  ${disclosure}
  .pets[data-history] {
    --photo:32px;
    --gap:var(--_lr-space-item);
    --indent:calc(var(--photo) + var(--gap));
    display:block;
  }
  @container (width < 280px) {
    .pets[data-history] { --gap:var(--_lr-space-part); }
  }
  .pets[data-history] .pet + .pet::before {
    content:"";
    inset-inline-start:var(--indent);
  }
  .pets[data-history] .pet-avatar { inline-size:var(--photo);block-size:var(--photo); }
  .pet.with-week { display:block; }
  summary { gap:var(--gap);padding-block:var(--_lr-space-pair); }
  summary > svg { color:var(--_lr-label-secondary); }
  summary .pet-weight {
    min-block-size:0;
    min-inline-size:0;
    max-inline-size:100%;
    font-size:var(--_lr-type-callout);
    overflow-wrap:anywhere;
  }
  summary .pet-visits,.pet-last {
    font-size:var(--_lr-type-footnote);
    line-height:var(--_lr-leading-text);
    color:var(--_lr-label-secondary);
  }
  .pets[data-history] .pet-name {
    font-weight:var(--_lr-weight-semibold);
    font-size:var(--_lr-type-callout);
  }
  summary .pet-weight {font-weight:var(--_lr-weight-semibold);}
  .latest {
    color:var(--_lr-label-secondary);
    font-size:var(--_lr-type-footnote);
    font-weight:var(--_lr-weight-medium);
  }
`;

export const chartStyles = css`
  ${disclosure}
  :host {
    display:block;
    container-type:inline-size;
    font-size:var(--_lr-type-subhead);
    line-height:var(--_lr-leading-text);
    font-variant-numeric:tabular-nums;
    overflow-wrap:anywhere;
    color:var(--primary-text-color);
  }
  .period,.notice {
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:var(--_lr-space-pair) var(--_lr-space-part);
    min-block-size:var(--_lr-target);
    padding-block:var(--_lr-space-pair) var(--_lr-space-part);
  }
  .chart-pair,.notice,details {margin-inline-start:var(--indent);}
  .notice small {flex-basis:100%;}
  small,table,.ranges {font-size:var(--_lr-type-footnote);}
  .metric,small,thead {color:var(--_lr-label-secondary);}
  strong {font-weight:var(--_lr-weight-semibold);text-align:center;}
  button,.calendar {
    ${buttonReset}
    ${pressDim}
    display:flex;
    justify-content:center;
    align-items:center;
    box-sizing:border-box;
    min-inline-size:var(--_lr-target);
    min-block-size:var(--_lr-target);
  }
  button:enabled:active,.calendar:active {${pressDimActive}}
  button:disabled {cursor:default;color:var(--_lr-label-quiet);}
  button svg {flex:none;}
  summary,button,.calendar { color:var(--_lr-tint); font-weight:var(--_lr-weight-medium); }
  /* Align the icons with the avatar and the disclosure chevron. */
  .period {margin-inline:calc(-1 * var(--_lr-space-part));}
  .pager,.ranges,.tools {display:flex;align-items:center;}
  .pager {flex:1 1 11rem;justify-content:space-between;min-inline-size:0;}
  .previous svg,.next:dir(rtl) svg {scale:-1 1;}
  .previous:dir(rtl) svg {scale:1;}
  .tools {margin-inline-start:auto;gap:var(--_lr-space-part);max-inline-size:100%;}
  .ranges {
    inline-size:max(5.75rem,calc(2 * var(--_lr-target)));
    font-weight:var(--_lr-weight-semibold);
    position:relative;
    isolation:isolate;
    flex-wrap:wrap;
  }
  .ranges::before,.ranges button::before {
    content:"";
    position:absolute;
    inset-block:var(--_lr-space-pair);
    inset-inline:0;
    border-radius:11px;
    z-index:-1;
    background:var(--_lr-fill);
  }
  .ranges button {
    flex:1;
    position:relative;
    color:var(--_lr-label-secondary);
    font-weight:inherit;
    font-size:inherit;
    padding-inline:var(--_lr-space-pair);
  }
  .ranges button::before { content:none; }
  .ranges [aria-pressed=true] {color:var(--primary-text-color);}
  .ranges [aria-pressed=true]::before {
    content:"";
    inset-block:calc(var(--_lr-space-part) - var(--_lr-space-hair));
    inset-inline:var(--_lr-space-hair);
    background:var(--_lr-fill-pressed);
    border-radius:9px;
  }
  .calendar {position:relative;overflow:hidden;border-radius:8px;}
  .calendar:has(:focus-visible) {${focusRing} outline-offset:-2px;}
  .calendar input {
    position:absolute;
    inset:0;
    opacity:0;
    cursor:pointer;
    margin:0;
    padding:0;
    inline-size:100%;
    block-size:100%;
    box-sizing:border-box;
    font-size:var(--_lr-type-callout);
  }
  .calendar input::-webkit-calendar-picker-indicator {
    position:absolute;
    inset:0;
    inline-size:100%;
    block-size:100%;
    cursor:pointer;
    margin:0;
    padding:0;
  }
  .chart-pair {
    --dismiss-size:16px;
    position:relative;
    container-type:inline-size;
  }
  .date-info {
    display:flex;
    align-items:center;
    justify-content:center;
    gap:var(--_lr-space-pair);
    padding:0 var(--_lr-space-part) var(--_lr-space-hair);
    box-sizing:border-box;
    inline-size:max-content;
    max-inline-size:100%;
    min-block-size:var(--_lr-target);
    color:var(--primary-text-color);
    font-size:var(--_lr-type-subhead);
    font-weight:var(--_lr-weight-semibold);
    font-variant-numeric:tabular-nums;
  }
  .chart-pair .date-info {position:absolute;inset-block-start:0;inset-inline-end:0;}
  .dismiss {
    display:grid;
    place-items:center;
    inline-size:var(--dismiss-size);
    block-size:var(--dismiss-size);
    border-radius:50%;
    background:color-mix(in srgb,var(--primary-text-color) 15%,transparent);
  }
  .dismiss svg {stroke:currentColor;stroke-width:2;}
  .preview {pointer-events:none;}
  .preview .dismiss {visibility:hidden;}
  @media (hover:hover) {
    .clear:hover .dismiss {background:color-mix(in srgb,var(--primary-text-color) 28%,transparent);}
  }
  .plot {
    display:flex;
    background:color-mix(in srgb, var(--primary-text-color) 6%, transparent);
    border-radius:16px;
    overflow:hidden;
    -webkit-tap-highlight-color:transparent;
    -webkit-user-select:none;
    user-select:none;
    /* Keep single-finger drags on the chart even when a finger drifts vertically. */
    touch-action:pinch-zoom;
  }
  .tile {
    flex:1 1 0;
    min-inline-size:0;
    display:flex;
    flex-direction:column;
    justify-content:space-between;
    overflow:hidden;
    cursor:crosshair;
  }
  @container (width >= 16rem) {
    [data-paired] .date-info {
      /* Center the date itself, allowing for the close icon on its trailing side. */
      inset-inline-start:calc(var(--dismiss-size) + var(--_lr-space-pair));
      margin-inline:auto;
    }
    .tile + .tile .metric {text-align:end;}
    [data-paired] .line svg {mask-image:linear-gradient(to right,black 98%,transparent);}
  }
  @container (width < 16rem) {
    .plot {flex-direction:column;}
    .tile {flex-basis:auto;}
  }
  .metric {
    display:grid;
    gap:var(--_lr-space-pair);
    padding:var(--_lr-space-item) var(--_lr-space-item) var(--_lr-space-part);
    font-size:var(--_lr-type-footnote);
    font-weight:var(--_lr-weight-semibold);
  }
  .metric > span {color:color-mix(in srgb,var(--primary-text-color),var(--_lr-label-secondary));}
  b {
    font-size:var(--_lr-type-display);
    line-height:var(--_lr-leading-title);
    font-weight:var(--_lr-weight-medium);
    color:var(--primary-text-color);
  }
  b small {font-size:var(--_lr-type-subhead);}
  .metric > small {font-weight:var(--_lr-weight-regular);}
  /* Coverage describes the period. Keep the plots still while inspecting a day. */
  .plot[data-inspecting] .metric > small {visibility:hidden;}
  .drawing {position:relative;block-size:60px;}
  .drawing svg {position:relative;display:block;inline-size:100%;block-size:100%;}
  .drawing svg:dir(rtl) {scale:-1 1;}
  .line {color:var(--_lr-weight-line);}
  .trace {stroke:currentColor;stroke-width:3;vector-effect:non-scaling-stroke;stroke-linecap:round;fill:none;}
  .bars {color:var(--_lr-visit-bar);}
  .bars rect {fill:currentColor;vector-effect:non-scaling-stroke;}
  rect[data-zero] {fill:none;stroke:currentColor;}
  rect[data-muted] {opacity:.66;}
  rect[data-selected] {stroke:var(--primary-text-color);stroke-width:1.5;}
  .marker {
    position:absolute;
    inset-block-start:0;
    block-size:100%;
    inline-size:1px;
    background:var(--_lr-label-secondary);
    translate:-50%;
  }
  .point {
    position:absolute;
    inline-size:7px;
    block-size:7px;
    border-radius:50%;
    background:currentColor;
    border:2px solid var(--_lr-knob);
    inset-inline-start:50%;
    translate:-50% -50%;
  }
  .marker:dir(rtl) {translate:50%;}
  .point:dir(rtl) {translate:50% -50%;}
  table {border-collapse:collapse;inline-size:100%;margin-block-end:var(--_lr-space-item);}
  th,td {font-weight:var(--_lr-weight-regular);text-align:end;padding-block:var(--_lr-space-part);border-block-start:var(--_lr-divider);}
  th:first-child{text-align:start}
  td {unicode-bidi:plaintext;}
  @container (width < 21.5rem) {
    .pager {flex-basis:9rem;font-size:var(--_lr-type-footnote);}
  }
  @container (width < 19.75rem) {
    .pager {flex-basis:100%;}
    .tools {flex:1;justify-content:space-between;margin-inline-start:var(--indent);}
  }
  @container (width < 19rem) {
    .chart-pair {margin-inline-start:0;}
  }
  @container (width < 18rem) {
    .date-info {font-size:var(--_lr-type-footnote);}
    .metric {padding-inline:var(--_lr-space-part);}
  }
  @container (width < 12rem) {
    .tools {margin-inline-start:0;flex-wrap:wrap;}
    /* Reserve the date's own row so scrubbing never pushes the plot down. */
    .plot {padding-block-start:calc(var(--_lr-target) - var(--_lr-space-part));}
    .date-info {inset-inline:0;margin-inline:auto;}
  }
  @media(forced-colors:active) {
    .drawing {color:CanvasText;}
    .marker {background:Highlight;}
    .point,rect[data-selected] {stroke:Highlight;border-color:Highlight;}
    .ranges [aria-pressed=true] {outline:2px solid Highlight;}
  }
`;
