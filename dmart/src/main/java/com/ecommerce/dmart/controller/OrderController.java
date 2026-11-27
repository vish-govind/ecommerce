
package com.ecommerce.dmart.controller;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.dmart.dto.OrderDTO;
import com.ecommerce.dmart.service.OrderService;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private static final Logger logger =
            LoggerFactory.getLogger(OrderController.class);

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/place")
    public ResponseEntity<OrderDTO> placeOrder(
            Authentication authentication) {

        String username = authentication.getName();

        logger.info("Placing order for user {}", username);

        OrderDTO order = orderService.placeOrder(username);

        logger.info("Order placed successfully for user {}", username);

        return ResponseEntity.ok(order);
    }

    @GetMapping("/user")
    public ResponseEntity<List<OrderDTO>> getOrdersByUser(
            Authentication authentication) {

        String username = authentication.getName();

        logger.info("Fetching orders for user {}", username);

        return ResponseEntity.ok(
                orderService.getOrdersByUser(username));
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<OrderDTO> getOrderById(
            @PathVariable Long orderId,
            Authentication authentication) {

        String username = authentication.getName();

        logger.info("Fetching order {} for user {}", orderId, username);

        return ResponseEntity.ok(
                orderService.getOrderById(orderId, username));
    }

    @PutMapping("/cancel/{orderId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> cancelOrder(
            @PathVariable Long orderId) {

        logger.info("Admin attempting to cancel order {}", orderId);

        orderService.cancelOrder(orderId);

        logger.info("Order {} cancelled successfully", orderId);

        return ResponseEntity.ok("Order cancelled successfully");
    }
}
