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
  .notice,details {margin-inline-start:var(--indent);}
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
    container-type:inline-size;
    background:color-mix(in srgb, var(--primary-text-color) 6%, transparent);
    border-radius:16px;
    overflow:hidden;
  }
  .readings {
    /* One row for both labels, one for their values, even if a label wraps. */
    --date-width:5.5rem;
    display:grid;
    grid-auto-flow:row dense;
    grid-template-columns:repeat(2, minmax(0, 1fr));
    gap:var(--_lr-space-pair) var(--_lr-space-part);
    padding:var(--_lr-space-item) var(--_lr-space-item) var(--_lr-space-group);
  }
  [data-paired] .readings {
    grid-template-columns:1fr var(--date-width) 1fr;
  }
  .averages {display:none;}
  .metric > * {grid-column:1;}
  .metric + .metric > * {
    grid-column:-2;
    text-align:end;
  }
  .date-info {
    display:flex;
    align-items:center;
    justify-content:center;
    gap:var(--_lr-space-pair);
    box-sizing:border-box;
    inline-size:max-content;
    max-inline-size:100%;
    min-block-size:var(--_lr-target);
    color:var(--primary-text-color);
    font-size:var(--_lr-type-body);
    font-weight:var(--_lr-weight-semibold);
    font-variant-numeric:tabular-nums;
  }
  .readings .date-info {
    grid-area:1 / 2 / span 2;
    justify-self:end;
    display:grid;
    inline-size:var(--date-width);
    grid-template-columns:100%;
    justify-items:center;
    align-content:end;
    line-height:var(--_lr-leading-title);
    text-align:center;
  }
  [data-paired] .date-info {justify-self:center;}
  .weekday {grid-area:1 / 1;font-size:var(--_lr-type-footnote);}
  .readings .date-info bdi {
    grid-row:2;
    font-size:var(--_lr-type-title);
  }
  .dismiss {
    display:grid;
    place-items:center;
    inline-size:16px;
    block-size:16px;
    border-radius:50%;
    background:color-mix(in srgb,var(--primary-text-color) 15%,transparent);
  }
  .dismiss svg {stroke:currentColor;stroke-width:2;}
  .preview {pointer-events:none;}
  .readings .clear .dismiss {
    grid-area:1 / 1;
    justify-self:end;
  }
  @media (hover:hover) {
    .clear:hover .dismiss {background:color-mix(in srgb,var(--primary-text-color) 28%,transparent);}
  }
  .plot {
    cursor:crosshair;
    -webkit-tap-highlight-color:transparent;
    -webkit-user-select:none;
    user-select:none;
    /* Keep single-finger drags on the chart even when a finger drifts vertically. */
    touch-action:pinch-zoom;
  }
  .metric {
    display:contents;
    font-size:var(--_lr-type-footnote);
    font-weight:var(--_lr-weight-semibold);
  }
  .metric > span {
    display:flex;
    align-self:end;
    align-items:center;
    gap:var(--_lr-space-pair);
    color:color-mix(in srgb,var(--primary-text-color),var(--_lr-label-secondary));
  }
  .metric + .metric > span {justify-content:end;}
  .metric svg {flex:none;}
  /* Keep the widest weight and the visit rate in place across missing days. */
  .amount {
    display:grid;
    font-size:var(--_lr-type-display);
    line-height:var(--_lr-leading-title);
    font-weight:var(--_lr-weight-medium);
    color:var(--primary-text-color);
  }
  .amount > * {grid-area:1 / 1;font-weight:inherit;}
  .amount > span {visibility:hidden;}
  .amount small {font-size:var(--_lr-type-subhead);}
  .metric > small {font-weight:var(--_lr-weight-regular);}
  /* Coverage describes the period. Keep the plots still while inspecting a day. */
  [data-inspecting] .metric > small,[data-inspecting] .averages {visibility:hidden;}
  .drawing {position:relative;block-size:60px;}
  .drawing svg {position:relative;display:block;inline-size:100%;block-size:100%;}
  .drawing svg:dir(rtl) {scale:-1 1;}
  .line,.line-key {color:var(--_lr-weight-line);}
  .trace {stroke:currentColor;stroke-width:3;vector-effect:non-scaling-stroke;stroke-linecap:round;fill:none;}
  .bars,.bar-key {color:var(--_lr-visit-bar);}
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
  .axis {
    display:grid;
    grid-template-columns:100%;
    font-size:var(--_lr-type-caption);
    color:var(--_lr-label-secondary);
    padding-block:var(--_lr-space-pair) var(--_lr-space-item);
  }
  .axis span {grid-area:1 / 1;position:relative;inline-size:max-content;translate:-50%;}
  .axis span:dir(rtl),.marker:dir(rtl) {translate:50%;}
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
  @container (width < 20rem) {
    .readings {--date-width:4.75rem;padding-inline:var(--_lr-space-part);}
    .readings .date-info bdi {font-size:var(--_lr-type-body);}
  }
  @container (width < 17rem) {
    .chart-pair .readings {
      grid-template-columns:repeat(2, minmax(0, 1fr));
      padding-block-start:var(--_lr-space-pair);
    }
    .chart-pair:not([data-paired]) .metric > * {grid-column:1 / -1;}
    .readings .date-info,.readings .averages {
      display:flex;
      grid-area:1 / 1 / 2 / -1;
      align-items:center;
      justify-content:center;
      text-align:center;
      min-block-size:var(--_lr-target);
      inline-size:auto;
      font-size:var(--_lr-type-body);
      line-height:var(--_lr-leading-title);
      font-weight:var(--_lr-weight-semibold);
    }
    .readings .date-info {justify-self:stretch;}
    .weekday {font-size:inherit;}
    .axis {display:none;}
    .plot {padding-block-end:var(--_lr-space-part);}
  }
  @container (width < 12rem) {
    .tools {margin-inline-start:0;flex-wrap:wrap;}
  }
  @media(forced-colors:active) {
    .drawing {color:CanvasText;}
    .marker {background:Highlight;}
    .point,rect[data-selected] {stroke:Highlight;border-color:Highlight;}
    .ranges [aria-pressed=true] {outline:2px solid Highlight;}
  }
`;
