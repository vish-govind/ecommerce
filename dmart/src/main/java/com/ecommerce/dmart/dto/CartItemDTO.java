package com.ecommerce.dmart.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CartItemDTO {

    private Long cartItemId;
    private Long cartId;
    private Long productId;
    private Long variantId;
    private String packageSize;
    private String barcode;
    private String productName;
    private String description;
    private double price;
    private String imageUrl;
    private int quantity;

}
