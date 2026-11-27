
package com.ecommerce.dmart.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProductVariantDTO {

    private Long variantId;
    private String barcode;
    private String packageSize;
    private double price;
    private boolean available;
}
