import { css } from 'lit';
import {
  buttonReset,
  focusRing,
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
  litter-robot-pet-week { margin-inline-start:var(--indent); }
`;

export const chartStyles = css`
  ${disclosure}
  :host {
    display:block;
    font-size:var(--_lr-type-subhead);
    line-height:var(--_lr-leading-text);
    font-variant-numeric:tabular-nums;
    overflow-wrap:anywhere;
    color:var(--primary-text-color);
  }
  .period,.notice,.metric {
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:var(--_lr-space-pair) var(--_lr-space-part);
  }
  .period,.notice {min-block-size:var(--_lr-target);}
  .notice {padding-block:var(--_lr-space-part);}
  .notice small {flex-basis:100%;}
  .notice small,table {
    font-size:var(--_lr-type-footnote);
  }
  .metric, .notice small, thead, .days {color:var(--_lr-label-secondary);}
  b,strong {font-weight:var(--_lr-weight-semibold);color:var(--primary-text-color);}
  b {unicode-bidi:plaintext;font-size:var(--_lr-type-callout);}
  button {
    ${buttonReset}
    min-inline-size:var(--_lr-target);
    min-block-size:var(--_lr-target);
    font-size:var(--_lr-type-footnote);
  }
  summary,button { color:var(--_lr-tint); font-weight:var(--_lr-weight-medium); }
  .plot {
    cursor:pointer;
    -webkit-tap-highlight-color:transparent;
    user-select:none;
    touch-action:pan-y pinch-zoom;
  }
  .plot svg { display:block; inline-size:100%; block-size:44px; fill:currentColor; }
  .plot svg:dir(rtl) {scale:-1 1}
  .line {color:var(--_lr-tint);}
  .bars {color:var(--_lr-visits);}
  .marker {stroke:var(--_lr-label-secondary);}
  .point {stroke:var(--primary-text-color);stroke-width:2;}
  .other {opacity:0.45;}
  .metric:not(:first-child){margin-block-start:var(--_lr-space-part);}
  .days {
    display:grid;
    grid-template-columns:repeat(7,1fr);
    text-align:center;
    font-size:var(--_lr-type-footnote);
    padding-block:var(--_lr-space-pair);
  }
  [data-selected] {color:var(--primary-text-color);font-weight:var(--_lr-weight-bold);text-decoration:underline;text-underline-offset:3px;}
  table {border-collapse:collapse;inline-size:100%;margin-block-end:var(--_lr-space-item);}
  th,td {font-weight:var(--_lr-weight-regular);text-align:end;padding-block:var(--_lr-space-part);border-block-start:var(--_lr-divider);}
  th:first-child{text-align:start}
  td {unicode-bidi:plaintext;}
  @media(forced-colors:active) {
    .plot svg {color:CanvasText;}
    .marker {stroke:Highlight;}
  }
`;
