import { BadRequestException } from '@nestjs/common';
import { orderBy, pageArgs, pageResult } from './paginate';

describe('paginate', () => {
  const allowed = ['price', 'createdAt', 'name'];

  it('orderBy mặc định', () => {
    expect(orderBy(undefined, allowed)).toEqual({ createdAt: 'desc' });
  });
  it('orderBy tăng', () => {
    expect(orderBy('price', allowed)).toEqual({ price: 'asc' });
  });
  it('orderBy giảm', () => {
    expect(orderBy('-price', allowed)).toEqual({ price: 'desc' });
  });
  it('orderBy trường cấm → throw', () => {
    expect(() => orderBy('stock', allowed)).toThrow(BadRequestException);
    expect(() => orderBy('-stock', allowed)).toThrow(BadRequestException);
  });
  it('pageArgs', () => {
    expect(pageArgs({ current: 3, pageSize: 10 })).toEqual({
      skip: 20,
      take: 10,
    });
  });
  it('pageResult', () => {
    expect(pageResult({ current: 1, pageSize: 10 }, 25, [1]).meta).toEqual({
      current: 1,
      pageSize: 10,
      pages: 3,
      total: 25,
    });
  });
});
