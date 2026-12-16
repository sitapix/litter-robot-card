import { defaultsFor } from '@/config/choice';
import { dropDefaults } from '@/config/normalize';
import english from '@/translations/en.json';
import { graphPresentation } from '@delegates/utils/graph-config';
import {
  CHART_TYPES,
  CONFIG_CHOICES,
  CONFIG_SWITCHES,
  type Config,
  GRAPH_DEFAULTS,
  GRAPH_PRESENTATIONS,
  type GraphSectionConfig,
  PET_METRICS,
  type PetConfig,
  STAT_ITEMS,
  STATISTIC_PERIODS,
  STATISTIC_TYPES,
} from '@type/config';
import { expect, it } from 'vitest';
import { globSync, readFileSync } from 'node:fs';

// Compare the first line of each entry, so a value on a different setting
// (or in an example) cannot cover a missing choice or an incorrect default.
function entries(page: string) {
  const source = readFileSync(`docs/configuration/${page}.md`, 'utf8');
  const rows = Array.from(
    source.matchAll(/^### `([^`]+)`\n\n(.+)$/gm),
    ([, key, line]) => [key!, line!.replaceAll('`', '')] as const,
  );
  expect(rows, `${page} needs a signature below each entry`).toHaveLength(
    source.match(/^### `/gm)?.length ?? 0,
  );
  const result = Object.fromEntries(rows);
  expect(Object.keys(result), page).toHaveLength(rows.length);
  return result;
}

const yaml = (value: unknown) =>
  Array.isArray(value)
    ? `[${value.join(', ')}]`
    : value === 'off'
      ? "'off'"
      : String(value);
const graphDefault = `Mapping · Default ${graphPresentation(undefined)}`;
const choices = (values: readonly string[]) =>
  ` · Choices ${values.map(yaml).join(', ')}`;
const defaults = (a: unknown, b: unknown, first: string, second: string) =>
  yaml(a) === yaml(b)
    ? `Default ${yaml(a)}`
    : `${first} ${yaml(a)} · ${second} ${yaml(b)}`;

it('documents each robot setting, choice and layout default', () => {
  const full = defaultsFor({ layout: 'full' });
  const compact = defaultsFor({ layout: 'compact' });
  const other = {
    device_id: 'String · Required unless robots is set',
    robots: 'List of robots · Required unless device_id is set',
    title: 'String · Default robot’s name',
    cleaning_entity: 'String · Default none',
    stats: 'List of strings · Default []',
    weight: graphDefault,
    visits: graphDefault,
  } satisfies Record<Exclude<keyof Config, keyof typeof full>, string>;
  const expected: Record<string, string> = { ...other };
  for (const key of Object.keys(full) as (keyof typeof full)[]) {
    const value = defaults(full[key], compact[key], 'Full', 'Compact');
    expected[key] =
      key in CONFIG_SWITCHES
        ? `Boolean · ${value}`
        : `String · ${value}${choices(CONFIG_CHOICES[key as keyof typeof CONFIG_CHOICES])}`;
  }
  expect(entries('OPTIONS')).toEqual(expected);
});

it('documents the pet card settings separately', () => {
  expect(entries('PET-CARD')).toEqual({
    title: `String · Default ${english['card.pets']}`,
    pets: 'List of strings · Default all cats',
    show_pets: `Boolean · Default ${CONFIG_SWITCHES.show_pets}`,
    weight: graphDefault,
    visits: graphDefault,
  } satisfies Record<keyof PetConfig, string>);
});

it('documents every graph setting and both metrics’ defaults', () => {
  const { weight, visits } = GRAPH_DEFAULTS;
  const range = (key: keyof typeof weight) =>
    defaults(weight[key], visits[key], 'Weight', 'Visits');
  const switches = {
    collapsed: false,
    hide_names: false,
    whole_numbers: false,
  };
  for (const metric of PET_METRICS) {
    const card: PetConfig = {
      [metric]: { ...switches, presentation: graphPresentation(undefined) },
    };
    dropDefaults(card);
    expect(card).toEqual({});
  }
  expect(entries('GRAPHS')).toEqual({
    presentation: `String · Default ${yaml(graphPresentation(undefined))}${choices(GRAPH_PRESENTATIONS)}`,
    entities: 'List of strings · Default selected pets’ sensors',
    collapsed: `Boolean · Default ${switches.collapsed}`,
    hide_names: `Boolean · Default ${switches.hide_names}`,
    whole_numbers: `Boolean · Default ${switches.whole_numbers}`,
    hours_to_show: `Positive number · ${range('hours_to_show')}`,
    days_to_show: `Positive number · ${range('days_to_show')}`,
    period: `String · ${range('period')}${choices(STATISTIC_PERIODS)}`,
    stat_types: `List of strings · ${range('stat_types')}${choices(STATISTIC_TYPES)}`,
    chart_type: `String · ${range('chart_type')}${choices(CHART_TYPES)}`,
  } satisfies Record<keyof GraphSectionConfig, string>);
});

it('documents exactly the available stats', () => {
  expect(Object.keys(entries('STATS')).sort()).toEqual([...STAT_ITEMS].sort());
});

it('documents the public theme inputs and their CSS fallbacks', () => {
  const inputs = new Map<string, Set<string>>();
  for (const file of globSync('src/cards/**/*.ts')) {
    const source = readFileSync(file, 'utf8');
    for (const [, name, fallback] of source.matchAll(
      /var\(\s*--(litter-robot-[\w-]+)\s*(?:,\s*([^)]+))?\)/g,
    )) {
      const values = inputs.get(name!) ?? new Set<string>();
      if (fallback) values.add(fallback.trim());
      inputs.set(name!, values);
    }
  }
  const theme = entries('THEME');
  expect(Object.keys(theme).sort()).toEqual([...inputs.keys()].sort());
  for (const [name, values] of inputs) {
    const documented = theme[name]!.split(' · ')
      .slice(1)
      .map((part) => part.split(' ').at(-1));
    expect(new Set(documented), name).toEqual(values);
  }
});
