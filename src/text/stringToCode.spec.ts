import { expect, test } from 'vitest';
import { allBmpString, E } from '../../test/helpers/oracle';
import { stringToCode } from './stringToCode';

test('stringToCode は全 BMP 文字列で一致', () => {
  const s = allBmpString();
  expect(stringToCode(s)).toEqual(E.stringToCode(s));
});
