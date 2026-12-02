// "Now" is injected instead of calling new Date() directly, so tests can freeze time
// (booking rules depend on it: no past slots, no late cancellations).
export abstract class Clock {
  abstract now(): Date;
}

export class SystemClock extends Clock {
  now() {
    return new Date();
  }
}
