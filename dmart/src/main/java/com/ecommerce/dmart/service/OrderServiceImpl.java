package com.ecommerce.dmart.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.ecommerce.dmart.dto.OrderDTO;
import com.ecommerce.dmart.exception.EntityNotFoundException;
import com.ecommerce.dmart.exception.InvalidRequestException;
import com.ecommerce.dmart.mapper.OrderMapper;
import com.ecommerce.dmart.model.Cart;
import com.ecommerce.dmart.model.CartItem;
import com.ecommerce.dmart.model.Order;
import com.ecommerce.dmart.model.OrderItem;
import com.ecommerce.dmart.model.OrderStatus;
import com.ecommerce.dmart.model.ProductVariant;
import com.ecommerce.dmart.model.User;
import com.ecommerce.dmart.repository.CartRepository;
import com.ecommerce.dmart.repository.OrderRepository;
import com.ecommerce.dmart.repository.UserRepository;

import jakarta.transaction.Transactional;

@Service
public class OrderServiceImpl implements OrderService {

    private static final Logger logger =
            LoggerFactory.getLogger(OrderServiceImpl.class);

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;

    public OrderServiceImpl(
            OrderRepository orderRepository,
            CartRepository cartRepository,
            UserRepository userRepository) {

        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    @CacheEvict(value = {"orders", "order"}, allEntries = true)
    public OrderDTO placeOrder(String username) {

        logger.info("Placing order for user {}", username);

        User user = userRepository.findByUserName(username)
                .orElseThrow(() -> new InvalidRequestException(
                        "User not found: " + username));

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new EntityNotFoundException(
                        "No cart found for user with ID " + user.getUserId()));

        if (cart.getItems().isEmpty()) {
            throw new InvalidRequestException(
                    "Cannot place an order with an empty cart.");
        }

        // Calculate total using the selected variant price
        double orderTotal = cart.getItems().stream()
                .mapToDouble(item ->
                        getCartItemPrice(item) * item.getQuantity())
                .sum();

        if (orderTotal <= 0) {
            throw new InvalidRequestException(
                    "Order total amount must be greater than zero.");
        }

        Order order = new Order();
        order.setUser(user);
        order.setTotalAmount(orderTotal);
        order.setStatus(OrderStatus.PENDING);
        order.setOrderDate(LocalDateTime.now());

        List<OrderItem> orderItems = new ArrayList<>();

        for (CartItem cartItem : cart.getItems()) {

            ProductVariant variant = cartItem.getVariant();

            OrderItem orderItem = new OrderItem();

            orderItem.setOrder(order);
            orderItem.setProduct(cartItem.getProduct());
            orderItem.setVariant(variant);

            // Save purchase-time snapshots
            orderItem.setProductName(
                    cartItem.getProduct().getProductName());

            orderItem.setDescription(
                    cartItem.getProduct().getDescription());

            orderItem.setPrice(getCartItemPrice(cartItem));

            orderItem.setImageUrl(
                    cartItem.getProduct().getImageUrl());

            orderItem.setPackageSize(
                    variant != null ? variant.getPackageSize() : null);

            orderItem.setBarcode(
                    variant != null ? variant.getBarcode() : null);

            orderItem.setQuantity(cartItem.getQuantity());

            orderItems.add(orderItem);
        }

        order.setItems(orderItems);

        Order savedOrder = orderRepository.save(order);

        logger.info("Order {} placed successfully for user {}",
                savedOrder.getOrderId(), username);

        return OrderMapper.toDto(savedOrder);
    }

    /**
     * Returns the selected variant price.
     * Falls back to the base product price for legacy cart items.
     */
    private double getCartItemPrice(CartItem cartItem) {

        ProductVariant variant = cartItem.getVariant();

        if (variant == null) {
            return cartItem.getProduct().getPrice();
        }

        if (!variant.getProduct().getProductId()
                .equals(cartItem.getProduct().getProductId())) {
            throw new InvalidRequestException(
                    "Selected variant does not belong to this product.");
        }

        if (!variant.isAvailable()) {
            throw new InvalidRequestException(
                    "Selected product variant is unavailable.");
        }

        return variant.getPrice();
    }

    @Override
    @Cacheable(value = "orders", key = "#username")
    public List<OrderDTO> getOrdersByUser(String username) {

        User user = userRepository.findByUserName(username)
                .orElseThrow(() -> new InvalidRequestException(
                        "User not found: " + username));

        List<Order> userOrders =
                orderRepository.findByUserUserId(user.getUserId());

        return userOrders.stream()
                .map(OrderMapper::toDto)
                .collect(Collectors.toList());
    }

    @Override
    @Cacheable(value = "order", key = "#orderId")
    public OrderDTO getOrderById(Long orderId, String username) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new EntityNotFoundException("Order", orderId));

        if (!order.getUser().getUserName().equals(username)) {
            throw new AccessDeniedException(
                    "You are not authorized to access this order.");
        }

        return OrderMapper.toDto(order);
    }

    @Override
    @Caching(evict = {
            @CacheEvict(value = "order", key = "#orderId"),
            @CacheEvict(value = "orders", allEntries = true)
    })
    public void cancelOrder(Long orderId) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new EntityNotFoundException("Order", orderId));

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new InvalidRequestException(
                    "Order with ID " + orderId + " is already cancelled.");
        }

        order.setStatus(OrderStatus.CANCELLED);
        orderRepository.save(order);

        logger.info("Order {} cancelled successfully", orderId);
    }
}
