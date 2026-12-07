import { describe, expect, it } from 'vitest';
import { MAKES, makeName, mentionedMakes } from './makes';

describe('the catalogue Make list', () => {
  it('holds the catalogue Makes the Works are tied to', () => {
    expect(MAKES).toContainEqual(expect.objectContaining({ slug: 'bmw' }));
    expect(MAKES).toContainEqual(
      expect.objectContaining({ slug: 'volkswagen', name: 'Volkswagen' }),
    );
  });

  it('names a Make by its slug', () => {
    expect(makeName('mercedes-benz')).toBe('Mercedes-Benz');
  });
});

describe('mentionedMakes', () => {
  const bmw = { slug: 'bmw', name: 'BMW' };
  const skoda = { slug: 'skoda', name: 'Škoda' };
  const landRover = { slug: 'land-rover', name: 'Land Rover' };

  it('splits the text around every named Make', () => {
    expect(
      mentionedMakes('BMW, Škoda и Land Rover.', [bmw, skoda, landRover]),
    ).toEqual([
      { text: 'BMW', make: bmw },
      { text: ', ' },
      { text: 'Škoda', make: skoda },
      { text: ' и ' },
      { text: 'Land Rover', make: landRover },
      { text: '.' },
    ]);
  });

  it('leaves a name inside a longer word alone', () => {
    expect(mentionedMakes('BMWX и Škodas', [bmw, skoda])).toEqual([
      { text: 'BMWX и Škodas' },
    ]);
  });

  it('returns the text whole when no Make is given', () => {
    expect(mentionedMakes('BMW', [])).toEqual([{ text: 'BMW' }]);
  });
});
