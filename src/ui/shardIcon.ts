import { picture, svg } from './svg';

/** A small crystal. It stands for the shards that the workshop needs. */
export function shardIcon(): SVGSVGElement {
  return picture(
    '0 0 24 24',
    'shard-icon',
    svg('path', { d: 'M12 1 18 8 14 23 6 16 7 7Z', fill: '#38c9bd' }),
    svg('path', { d: 'M12 1 18 8 12 10 7 7Z', fill: '#d6fff2' }),
    svg('path', { d: 'M12 10 18 8 14 23Z', fill: '#0f6d74' }),
  );
}
