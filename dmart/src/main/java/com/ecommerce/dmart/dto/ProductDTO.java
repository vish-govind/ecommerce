
package com.ecommerce.dmart.dto;

import java.util.List;
import java.util.ArrayList;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProductDTO {

    private Long productId;
    private String productName;
    private String description;
    private double price;
    private String category;
    private String imageUrl;
    private String brand;

    private double averageRating;
    private int reviewCount;

    private List<ProductVariantDTO> variants = new ArrayList<>();
}
