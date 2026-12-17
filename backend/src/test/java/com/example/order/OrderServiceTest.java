package com.example.order;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private PaymentGateway gateway;

    @InjectMocks
    private OrderService orderService;

    @Test
    void successfulCheckoutReturnsPaidAndExpectedTotal() {
        when(gateway.charge("C-1", 60.0)).thenReturn(true);

        Order order = orderService.checkout("C-1", 2, 30.0);

        assertEquals("PAID", order.getStatus());
        assertEquals(60.0, order.getTotal(), 0.001);
        verify(gateway).charge("C-1", 60.0);
    }

    @Test
    void declinedPaymentReturnsFailed() {
        when(gateway.charge("C-1", 50.0)).thenReturn(false);

        Order order = orderService.checkout("C-1", 2, 25.0);

        assertEquals("FAILED", order.getStatus());
        assertEquals(50.0, order.getTotal(), 0.001);
        verify(gateway).charge("C-1", 50.0);
    }

    @Test
    void missingCustomerIdIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> orderService.checkout("   ", 2, 10.0));
        assertThrows(IllegalArgumentException.class, () -> orderService.checkout(null, 2, 10.0));
        verifyNoInteractions(gateway);
    }

    @Test
    void zeroQuantityIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> orderService.checkout("C-1", 0, 10.0));
        verifyNoInteractions(gateway);
    }

    @Test
    void negativeQuantityIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> orderService.checkout("C-1", -3, 10.0));
        verifyNoInteractions(gateway);
    }

    @Test
    void zeroOrNegativeUnitPriceIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> orderService.checkout("C-1", 2, 0.0));
        assertThrows(IllegalArgumentException.class, () -> orderService.checkout("C-1", 2, -5.0));
        verifyNoInteractions(gateway);
    }

    @Test
    void subtotalExactlyHundredHasNoDiscount() {
        when(gateway.charge(anyString(), anyDouble())).thenReturn(true);

        Order order = orderService.checkout("C-1", 2, 50.0);

        assertEquals(100.0, order.getTotal(), 0.001);
        verify(gateway).charge("C-1", 100.0);
    }

    @Test
    void subtotalJustAboveHundredGetsTenPercentDiscount() {
        when(gateway.charge(anyString(), anyDouble())).thenReturn(true);

        Order order = orderService.checkout("C-1", 1, 101.0);

        assertEquals(90.9, order.getTotal(), 0.001);
        verify(gateway).charge("C-1", 90.9);
    }
}
