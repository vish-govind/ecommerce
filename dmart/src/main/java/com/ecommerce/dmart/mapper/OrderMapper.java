
package com.ecommerce.dmart.mapper;

import java.util.stream.Collectors;

import com.ecommerce.dmart.dto.OrderDTO;
import com.ecommerce.dmart.dto.OrderItemDTO;
import com.ecommerce.dmart.model.Order;
import com.ecommerce.dmart.model.OrderItem;

public class OrderMapper {

    public static OrderDTO toDto(Order order) {

        if (order == null) {
            return null;
        }

        return new OrderDTO(
                order.getOrderId(),
                order.getUser().getUserId(),
                order.getUser().getUserName(),
                order.getUser().getEmail(),
                order.getItems().stream()
                        .map(OrderMapper::toOrderItemDTO)
                        .collect(Collectors.toList()),
                order.getTotalAmount(),
                order.getStatus().name(),
                order.getOrderDate()
        );
    }

    private static OrderItemDTO toOrderItemDTO(OrderItem item) {

        return new OrderItemDTO(
                item.getOrderItemId(),
                item.getProduct().getProductId(),
                item.getProductName(),
                item.getDescription(),
                item.getPrice(),
                item.getImageUrl(),
                item.getQuantity(),
                item.getPackageSize(),
                item.getBarcode()
        );
    }
}
