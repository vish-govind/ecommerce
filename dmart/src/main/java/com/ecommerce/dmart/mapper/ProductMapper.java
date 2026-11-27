
package com.ecommerce.dmart.mapper;

import java.util.stream.Collectors;

import com.ecommerce.dmart.dto.ProductDTO;
import com.ecommerce.dmart.dto.ProductVariantDTO;
import com.ecommerce.dmart.model.Product;
import com.ecommerce.dmart.model.ProductVariant;

public class ProductMapper {

    public static ProductDTO toDTO(Product product) {

        ProductDTO dto = new ProductDTO();

        dto.setProductId(product.getProductId());
        dto.setProductName(product.getProductName());
        dto.setDescription(product.getDescription());
        dto.setPrice(product.getPrice());
        dto.setCategory(product.getCategory());
        dto.setImageUrl(product.getImageUrl());
        dto.setBrand(product.getBrand());

        dto.setAverageRating(product.getAverageRating());
        dto.setReviewCount(product.getReviewCount());

        dto.setVariants(
            product.getVariants().stream()
                .map(ProductMapper::toVariantDTO)
                .collect(Collectors.toList())
        );

        return dto;
    }

    private static ProductVariantDTO toVariantDTO(ProductVariant variant) {
        return new ProductVariantDTO(
            variant.getVariantId(),
            variant.getBarcode(),
            variant.getPackageSize(),
            variant.getPrice(),
            variant.isAvailable()
        );
    }

    public static Product toEntity(ProductDTO productDto) {

        Product product = new Product();

        product.setProductName(productDto.getProductName());
        product.setDescription(productDto.getDescription());
        product.setPrice(productDto.getPrice());
        product.setCategory(productDto.getCategory());
        product.setImageUrl(productDto.getImageUrl());
        product.setBrand(productDto.getBrand());

        product.setAverageRating(productDto.getAverageRating());
        product.setReviewCount(productDto.getReviewCount());

        return product;
    }
}
