package com.ecommerce.dmart.mapper;

import com.ecommerce.dmart.dto.CartItemDTO;
import com.ecommerce.dmart.model.CartItem;
import com.ecommerce.dmart.model.ProductVariant;

public class CartItemMapper {

   public static CartItemDTO toDTO(CartItem cartItem) {

    ProductVariant variant = cartItem.getVariant();

    return new CartItemDTO(
        cartItem.getCartItemid(),
        cartItem.getCart().getCartId(),
        cartItem.getProduct().getProductId(),
        variant != null ? variant.getVariantId() : null,
        variant != null ? variant.getPackageSize() : null,
        variant != null ? variant.getBarcode() : null,
        cartItem.getProduct().getProductName(),
        cartItem.getProduct().getDescription(),
        variant != null ? variant.getPrice() : cartItem.getProduct().getPrice(),
        cartItem.getProduct().getImageUrl(),
        cartItem.getQuantity()
    );
}
}
