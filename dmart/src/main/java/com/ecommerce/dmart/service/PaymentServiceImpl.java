
package com.ecommerce.dmart.service;

import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.CachePut;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.ecommerce.dmart.dto.PaymentDTO;
import com.ecommerce.dmart.exception.EntityNotFoundException;
import com.ecommerce.dmart.exception.InvalidRequestException;
import com.ecommerce.dmart.mapper.PaymentMapper;
import com.ecommerce.dmart.model.Cart;
import com.ecommerce.dmart.model.Order;
import com.ecommerce.dmart.model.OrderStatus;
import com.ecommerce.dmart.model.Payment;
import com.ecommerce.dmart.repository.CartRepository;
import com.ecommerce.dmart.repository.OrderRepository;
import com.ecommerce.dmart.repository.PaymentRepository;

import jakarta.transaction.Transactional;

@Service
public class PaymentServiceImpl implements PaymentService {

    private static final Logger logger =
            LoggerFactory.getLogger(PaymentServiceImpl.class);

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;

    public PaymentServiceImpl(
            PaymentRepository paymentRepository,
            OrderRepository orderRepository,
            CartRepository cartRepository) {

        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
    }

    @Override
    @Transactional
    @CachePut(value = "payments", key = "#orderId")
    @CacheEvict(value = {"order", "orders"}, allEntries = true)
    public PaymentDTO processPayment(
            Long orderId,
            String paymentMethod,
            String username) {

        logger.info("Processing payment for order {} by user {}",
                orderId, username);

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new EntityNotFoundException("Order", orderId));

        // Verify order ownership.
        if (!order.getUser().getUserName().equals(username)) {
            throw new AccessDeniedException(
                    "You are not authorized to pay for this order.");
        }

        // Only pending orders can be paid.
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new InvalidRequestException(
                    "Payment can only be processed for pending orders.");
        }

        if (order.getTotalAmount() <= 0) {
            throw new InvalidRequestException(
                    "Payment amount must be greater than zero.");
        }

        if (paymentMethod == null || paymentMethod.isBlank()) {
            throw new InvalidRequestException(
                    "Payment method is required.");
        }

        // Prevent duplicate payments.
        if (paymentRepository.existsByOrderOrderId(orderId)) {
            throw new InvalidRequestException(
                    "Payment already exists for this order.");
        }

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAmount(order.getTotalAmount());
        payment.setPaymentMethod(paymentMethod);
        payment.setStatus("COMPLETED");
        payment.setPaymentDate(LocalDateTime.now());

        Payment savedPayment = paymentRepository.save(payment);

        // Clear the customer's active cart.
        Cart cart = cartRepository.findByUser(order.getUser())
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Cart not found for user " +
                                order.getUser().getUserId()));

        cart.getItems().clear();
        cart.setTotalAmount(0);
        cartRepository.save(cart);

        // Complete the order.
        order.setStatus(OrderStatus.COMPLETED);
        orderRepository.save(order);

        logger.info("Payment completed successfully for order {}",
                orderId);

        return PaymentMapper.toDto(savedPayment);
    }
}
