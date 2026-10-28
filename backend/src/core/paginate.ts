import { BadRequestException } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  current: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 10;

  @IsOptional()
  @IsString()
  @Matches(/^-?\w+$/)
  sort?: string;
}

export const pageArgs = (q: { current: number; pageSize: number }) => ({
  skip: (q.current - 1) * q.pageSize,
  take: q.pageSize,
});

export const orderBy = (sort: string | undefined, allowed: string[]) => {
  if (!sort) return { createdAt: 'desc' as const };
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  if (!allowed.includes(field))
    throw new BadRequestException(`Không hỗ trợ sắp xếp theo ${field}`);
  return { [field]: desc ? 'desc' : 'asc' } as Record<string, 'asc' | 'desc'>;
};

export const pageResult = <T>(
  q: { current: number; pageSize: number },
  total: number,
  result: T[],
) => ({
  meta: {
    current: q.current,
    pageSize: q.pageSize,
    pages: Math.ceil(total / q.pageSize),
    total,
  },
  result,
});
