import { OrderStatus } from '@prisma/client';
import {
  canTransition,
  ORDER_STATUS_LABELS,
  ORDER_TRANSITIONS,
} from './order-status';

describe('OrderStatus state machine', () => {
  describe('canTransition - valid transitions', () => {
    it('cho phép PENDING -> PAID và CANCELLED', () => {
      expect(canTransition(OrderStatus.PENDING, OrderStatus.PAID)).toBe(true);
      expect(canTransition(OrderStatus.PENDING, OrderStatus.CANCELLED)).toBe(
        true,
      );
    });

    it('cho phép PAID -> SHIPPING và CANCELLED', () => {
      expect(canTransition(OrderStatus.PAID, OrderStatus.SHIPPING)).toBe(true);
      expect(canTransition(OrderStatus.PAID, OrderStatus.CANCELLED)).toBe(true);
    });

    it('cho phép SHIPPING -> DELIVERED', () => {
      expect(canTransition(OrderStatus.SHIPPING, OrderStatus.DELIVERED)).toBe(
        true,
      );
    });

    it('kiểm tra toàn bộ các cặp trong ORDER_TRANSITIONS đều hợp lệ', () => {
      for (const [from, allowed] of Object.entries(ORDER_TRANSITIONS)) {
        for (const to of allowed) {
          expect(canTransition(from as OrderStatus, to)).toBe(true);
        }
      }
    });
  });

  describe('canTransition - invalid transitions', () => {
    it('chặn các bước nhảy trạng thái không hợp lệ', () => {
      expect(canTransition(OrderStatus.PENDING, OrderStatus.SHIPPING)).toBe(
        false,
      );
      expect(canTransition(OrderStatus.DELIVERED, OrderStatus.CANCELLED)).toBe(
        false,
      );
      expect(canTransition(OrderStatus.CANCELLED, OrderStatus.PAID)).toBe(
        false,
      );
      expect(canTransition(OrderStatus.PAID, OrderStatus.PENDING)).toBe(false);
      expect(canTransition(OrderStatus.SHIPPING, OrderStatus.PAID)).toBe(false);
      expect(canTransition(OrderStatus.DELIVERED, OrderStatus.PAID)).toBe(
        false,
      );
    });

    it('chặn chuyển sang chính nó', () => {
      expect(canTransition(OrderStatus.PENDING, OrderStatus.PENDING)).toBe(
        false,
      );
      expect(canTransition(OrderStatus.PAID, OrderStatus.PAID)).toBe(false);
    });
  });

  describe('ORDER_STATUS_LABELS', () => {
    it('định nghĩa đầy đủ nhãn tiếng Việt cho 5 trạng thái', () => {
      expect(ORDER_STATUS_LABELS[OrderStatus.PENDING]).toBe('Chờ thanh toán');
      expect(ORDER_STATUS_LABELS[OrderStatus.PAID]).toBe('Đã thanh toán');
      expect(ORDER_STATUS_LABELS[OrderStatus.SHIPPING]).toBe('Đang giao');
      expect(ORDER_STATUS_LABELS[OrderStatus.DELIVERED]).toBe('Đã giao');
      expect(ORDER_STATUS_LABELS[OrderStatus.CANCELLED]).toBe('Đã hủy');
    });
  });
});
