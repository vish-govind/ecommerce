package com.ecommerce.dmart.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ecommerce.dmart.model.ProductVariant;

public interface ProductVariantRepository
        extends JpaRepository<ProductVariant, Long> {

    List<ProductVariant> findByProductProductId(Long productId);

    Optional<ProductVariant> findByBarcode(String barcode);
}