package com.ecommerce.dmart.service;

import java.util.List;

import com.ecommerce.dmart.dto.OrderDTO;

public interface OrderService {

    OrderDTO placeOrder(String username);

    List<OrderDTO> getOrdersByUser(String username);

    OrderDTO getOrderById(Long orderId, String username);

    void cancelOrder(Long orderId);
}
