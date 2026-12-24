import { craft, type Delivery, type Order } from './craft';

/**
 * The workshop where our instruments are made. This is a "worker": a second
 * program that runs next to the game. Calculating an orchestra takes a moment,
 * and in here that moment never makes the picture stutter.
 */
addEventListener('message', ({ data }: MessageEvent<Order>) => {
  const sample = craft(data);
  const delivery: Delivery = { order: data, sample };
  // "Transfer" hands the numbers over instead of copying them.
  postMessage(delivery, { transfer: [sample.left.buffer, sample.right.buffer] });
});
