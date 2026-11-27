
package com.ecommerce.dmart.service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.dmart.dto.CartDTO;
import com.ecommerce.dmart.dto.CartItemDTO;
import com.ecommerce.dmart.exception.EntityNotFoundException;
import com.ecommerce.dmart.exception.InvalidRequestException;
import com.ecommerce.dmart.mapper.CartItemMapper;
import com.ecommerce.dmart.mapper.CartMapper;
import com.ecommerce.dmart.model.Cart;
import com.ecommerce.dmart.model.CartItem;
import com.ecommerce.dmart.model.Product;
import com.ecommerce.dmart.model.ProductVariant;
import com.ecommerce.dmart.model.User;
import com.ecommerce.dmart.repository.CartItemRepository;
import com.ecommerce.dmart.repository.CartRepository;
import com.ecommerce.dmart.repository.ProductRepository;
import com.ecommerce.dmart.repository.ProductVariantRepository;
import com.ecommerce.dmart.repository.UserRepository;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;

@Service
public class CartServiceImpl implements CartService {

    private static final Logger logger =
            LoggerFactory.getLogger(CartServiceImpl.class);

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final ProductVariantRepository productVariantRepository;

    public CartServiceImpl(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            ProductVariantRepository productVariantRepository) {

        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.productVariantRepository = productVariantRepository;
    }

    private User getUserByUsername(String username) {
        return userRepository.findByUserName(username)
                .orElseThrow(() -> new EntityNotFoundException(
                        "User with username '" + username + "' not found"));
    }

    private double calculateCartTotal(Cart cart) {
        return cart.getItems().stream()
                .mapToDouble(item -> {
                    double price = item.getVariant() != null
                            ? item.getVariant().getPrice()
                            : item.getProduct().getPrice();

                    return price * item.getQuantity();
                })
                .sum();
    }

    @Override
    @Transactional
    @CacheEvict(value = {"cart", "cartItems"}, key = "#username")
    public CartDTO addToCart(String username, CartItemDTO cartItemDto) {

        try {
            logger.info("Adding product {} to cart for user {}",
                    cartItemDto.getProductId(), username);

            if (cartItemDto.getProductId() == null
                    || cartItemDto.getQuantity() <= 0) {
                throw new InvalidRequestException(
                        "Invalid product ID or quantity");
            }

            User user = getUserByUsername(username);

            Cart cart = cartRepository.findByUser(user)
                    .orElseGet(() -> {
                        Cart newCart = new Cart();
                        newCart.setUser(user);
                        return cartRepository.save(newCart);
                    });

            Product product = productRepository
                    .findById(cartItemDto.getProductId())
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Product", cartItemDto.getProductId()));

            ProductVariant variant = null;
            Optional<CartItem> existingCartItem;

            if (cartItemDto.getVariantId() != null) {

                variant = productVariantRepository
                        .findById(cartItemDto.getVariantId())
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Product variant",
                                cartItemDto.getVariantId()));

                if (!variant.getProduct().getProductId()
                        .equals(product.getProductId())) {
                    throw new InvalidRequestException(
                            "Selected variant does not belong to this product");
                }

                if (!variant.isAvailable()) {
                    throw new InvalidRequestException(
                            "Selected variant is unavailable");
                }

                existingCartItem =
                        cartItemRepository.findByCartAndVariant(cart, variant);

            } else {

                existingCartItem =
                        cartItemRepository
                                .findByCartAndProductAndVariantIsNull(
                                        cart, product);
            }

            if (existingCartItem.isPresent()) {

                CartItem cartItem = existingCartItem.get();

                cartItem.setQuantity(
                        cartItem.getQuantity() + cartItemDto.getQuantity());

                cartItemRepository.save(cartItem);

            } else {

                CartItem newCartItem = new CartItem();

                newCartItem.setCart(cart);
                newCartItem.setProduct(product);
                newCartItem.setVariant(variant);
                newCartItem.setQuantity(cartItemDto.getQuantity());

                cart.getItems().add(newCartItem);

                cartItemRepository.save(newCartItem);
            }

            Cart updatedCart = cartRepository.findById(cart.getCartId())
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Cart", cart.getCartId()));

            updatedCart.setTotalAmount(calculateCartTotal(updatedCart));

            cartRepository.save(updatedCart);

            logger.info("Product {} added to cart for user {}",
                    cartItemDto.getProductId(), username);

            return CartMapper.toDTO(updatedCart);

        } catch (Exception e) {
            logger.error("Error adding product {} to cart for user {}: {}",
                    cartItemDto.getProductId(), username, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional
    @CacheEvict(value = {"cart", "cartItems"}, key = "#username")
    public void updateCart(String username, CartItemDTO cartItemDto) {

        try {
            if (cartItemDto.getProductId() == null
                    || cartItemDto.getQuantity() <= 0) {
                throw new InvalidRequestException(
                        "Invalid product ID or quantity");
            }

            User user = getUserByUsername(username);

            Cart cart = cartRepository.findByUser(user)
                    .orElseThrow(() -> new EntityNotFoundException(
                            "No cart found for user " + user.getUserId()));

            Product product = productRepository
                    .findById(cartItemDto.getProductId())
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Product", cartItemDto.getProductId()));

            CartItem cartItem;

            if (cartItemDto.getVariantId() != null) {

                ProductVariant variant = productVariantRepository
                        .findById(cartItemDto.getVariantId())
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Product variant",
                                cartItemDto.getVariantId()));

                if (!variant.getProduct().getProductId()
                        .equals(product.getProductId())) {
                    throw new InvalidRequestException(
                            "Selected variant does not belong to this product");
                }

                if (!variant.isAvailable()) {
                    throw new InvalidRequestException(
                            "Selected variant is unavailable");
                }

                cartItem = cartItemRepository
                        .findByCartAndVariant(cart, variant)
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Cart item not found for selected variant"));

            } else {

                cartItem = cartItemRepository
                        .findByCartAndProductAndVariantIsNull(cart, product)
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Cart item not found for product "
                                        + cartItemDto.getProductId()));
            }

            cartItem.setQuantity(cartItemDto.getQuantity());

            cartItemRepository.save(cartItem);

            cart.setTotalAmount(calculateCartTotal(cart));

            cartRepository.save(cart);

            logger.info("Cart updated for user {}", username);

        } catch (Exception e) {
            logger.error("Error updating cart for user {}: {}",
                    username, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional
    @CacheEvict(value = {"cart", "cartItems"}, key = "#username")
    public void removeFromCart(
            String username, Long productId, Long variantId) {

        try {
            logger.info(
                    "Removing product {} variant {} from cart for user {}",
                    productId, variantId, username);

            if (productId == null) {
                throw new InvalidRequestException(
                        "Product ID is required");
            }

            User user = getUserByUsername(username);

            Cart cart = cartRepository.findByUser(user)
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Cart not found for userId " + user.getUserId()));

            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Product", productId));

            CartItem cartItem;

            if (variantId != null) {

                ProductVariant variant = productVariantRepository
                        .findById(variantId)
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Product variant", variantId));

                if (!variant.getProduct().getProductId()
                        .equals(productId)) {
                    throw new InvalidRequestException(
                            "Selected variant does not belong to this product");
                }

                cartItem = cartItemRepository
                        .findByCartAndVariant(cart, variant)
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Cart item not found for selected variant"));

            } else {

                cartItem = cartItemRepository
                        .findByCartAndProductAndVariantIsNull(cart, product)
                        .orElseThrow(() -> new EntityNotFoundException(
                                "Cart item not found for product " + productId));
            }

            cartItemRepository.delete(cartItem);
            cart.getItems().remove(cartItem);

            cart.setTotalAmount(calculateCartTotal(cart));

            cartRepository.save(cart);

            logger.info(
                    "Product {} variant {} removed from cart for user {}",
                    productId, variantId, username);

        } catch (Exception e) {
            logger.error(
                    "Error removing product {} from cart for user {}: {}",
                    productId, username, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Cacheable(value = "cartItems", key = "#username")
    @CircuitBreaker(
            name = "cartService",
            fallbackMethod = "fallbackGetCartItems")
    public List<CartItemDTO> getCartItems(String username) {

        logger.info("Fetching cart items for user {}", username);

        try {
            User user = getUserByUsername(username);

            Cart cart = cartRepository.findByUser(user)
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Cart not found for userId " + user.getUserId()));

            return cart.getItems().stream()
                    .map(CartItemMapper::toDTO)
                    .collect(Collectors.toList());

        } catch (Exception e) {
            logger.error("Error fetching cart items for user {}: {}",
                    username, e.getMessage());
            throw e;
        }
    }

    public List<CartItemDTO> fallbackGetCartItems(
            String username, Throwable t) {

        logger.warn(
                "Circuit breaker triggered for getCartItems() for user {}. Reason: {}",
                username, t.getMessage());

        return List.of();
    }

    @Override
    @Transactional
    @CacheEvict(value = {"cart", "cartItems"}, key = "#username")
    public void clearCart(String username) {

        logger.info("Clearing cart for user {}", username);

        try {
            User user = getUserByUsername(username);

            Cart cart = cartRepository.findByUser(user)
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Cart not found for userId " + user.getUserId()));

            cartItemRepository.deleteAll(cart.getItems());

            cart.getItems().clear();
            cart.setTotalAmount(0.0);

            cartRepository.save(cart);

            logger.info("Cart cleared for user {}", user.getUserId());

        } catch (Exception e) {
            logger.error("Error clearing cart for user {}: {}",
                    username, e.getMessage());
            throw e;
        }
    }

    @Override
    @Cacheable(value = "cart", key = "#username")
    @CircuitBreaker(
            name = "cartService",
            fallbackMethod = "fallbackGetCart")
    public CartDTO getCart(String username) {

        logger.info("Fetching cart for user {}", username);

        try {
            User user = getUserByUsername(username);

            Cart cart = cartRepository.findByUser(user)
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Cart not found for userId " + user.getUserId()));

            return CartMapper.toDTO(cart);

        } catch (Exception e) {
            logger.error("Error fetching cart for user {}: {}",
                    username, e.getMessage());
            throw e;
        }
    }

    public CartDTO fallbackGetCart(String username, Throwable t) {

        logger.warn(
                "Circuit breaker triggered for getCart() for user {}. Reason: {}",
                username, t.getMessage());

        return new CartDTO(null, null, "Unknown", List.of(), 0.0);
    }
}
