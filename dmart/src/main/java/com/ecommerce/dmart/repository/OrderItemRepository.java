package com.ecommerce.dmart.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ecommerce.dmart.model.OrderItem;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

}
