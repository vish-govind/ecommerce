
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./CartPage.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

const FALLBACK_IMAGE =
  "https://placehold.co/400x300/f1f5f4/718087?text=DMart+Product";

function getAuthToken() {
  return (
    sessionStorage.getItem("token") ||
    localStorage.getItem("token")
  );
}

function CartPage() {
  const navigate = useNavigate();

  const [cart, setCart] = useState({
    items: [],
    totalAmount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingProduct, setUpdatingProduct] = useState(null);

  // Checkout states
  const [placingOrder, setPlacingOrder] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [order, setOrder] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [payment, setPayment] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const api = useMemo(() => {
    const token = getAuthToken();

    return axios.create({
      baseURL: API_BASE_URL,
      headers: token
        ? { Authorization: `Bearer ${token}` }
        : {},
    });
  }, []);

  useEffect(() => {
    fetchCart();
  }, []);

  // Fetch cart
  const fetchCart = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/cart");

      setCart({
        items: response.data?.items || [],
        totalAmount: response.data?.totalAmount || 0,
      });
    } catch (err) {
      console.error("Error fetching cart:", err);

      if (err.response?.status === 404) {
        setCart({ items: [], totalAmount: 0 });
      } else if (err.response?.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else {
        setError("Unable to load your cart. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Update quantity
  const handleQuantityChange = async (item, newQuantity) => {
    if (newQuantity < 1) return;

    try {
      setUpdatingProduct(item.productId);
      setError("");

      await api.put("/cart/items", {
        productId: item.productId,
        quantity: newQuantity,
      });

      await fetchCart();
    } catch (err) {
      console.error("Error updating cart:", err);
      setError("Unable to update quantity. Please try again.");
    } finally {
      setUpdatingProduct(null);
    }
  };

  // Remove individual product
  const handleRemoveItem = async (productId) => {
    try {
      setUpdatingProduct(productId);
      setError("");

      await api.delete(`/cart/items/${productId}`);

      await fetchCart();
    } catch (err) {
      console.error("Error removing cart item:", err);
      setError("Unable to remove this product. Please try again.");
    } finally {
      setUpdatingProduct(null);
    }
  };

  // Clear entire cart
  const handleClearCart = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to clear your cart?"
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      setError("");

      await api.delete("/cart");

      setCart({ items: [], totalAmount: 0 });
    } catch (err) {
      console.error("Error clearing cart:", err);
      setError("Unable to clear your cart. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Place order
  const handlePlaceOrder = async () => {
    try {
      setPlacingOrder(true);
      setCheckoutError("");

      const response = await api.post("/orders/place");

      setOrder(response.data);
    } catch (err) {
      console.error("Error placing order:", err);

      if (err.response?.status === 401) {
        setCheckoutError("Your session has expired. Please log in again.");
      } else {
        setCheckoutError(
          err.response?.data?.message ||
          "Unable to place your order. Please try again."
        );
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  // Process payment
  const handlePayment = async () => {
    if (!order?.orderId) return;

    try {
      setProcessingPayment(true);
      setCheckoutError("");

      const response = await api.post(
        `/payments/process/${order.orderId}`,
        null,
        {
          params: {
            paymentMethod: paymentMethod,
          },
        }
      );

      setPayment(response.data);
      setPaymentSuccess(true);

      // Backend clears the cart after successful payment.
      setCart({
        items: [],
        totalAmount: 0,
      });
    } catch (err) {
      console.error("Error processing payment:", err);

      setCheckoutError(
        err.response?.data?.message ||
        "Payment failed. Please try again."
      );
    } finally {
      setProcessingPayment(false);
    }
  };

  const cartCount = cart.items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  if (loading) {
    return (
      <div className="cart-loading">
        Loading your cart...
      </div>
    );
  }

  return (
    <div className="cart-page">

      {/* Header */}
      <header className="cart-page-header">
        <div className="cart-page-header-content">

          <div
            className="cart-page-logo"
            onClick={() => navigate("/home")}
            role="button"
          >
            DMart <span>🛒</span>
          </div>

          <button
            className="continue-shopping-button"
            onClick={() => navigate("/home")}
          >
            ← Continue Shopping
          </button>

        </div>
      </header>

      <main className="cart-page-content">

        <div className="cart-title-section">
          <div>
            <h1>Shopping Cart</h1>
            <p>{cartCount} items in your cart</p>
          </div>

          {cart.items.length > 0 && !order && (
            <button
              className="clear-cart-button"
              onClick={handleClearCart}
            >
              Clear Cart
            </button>
          )}
        </div>

        {error && (
          <div className="cart-error">
            {error}

            {error.includes("session has expired") && (
              <button onClick={() => navigate("/login")}>
                Login Again
              </button>
            )}
          </div>
        )}

        {/* Payment Success */}
        {paymentSuccess ? (
          <div className="empty-cart">
            <div className="empty-cart-icon">✅</div>

            <h2>Order Placed Successfully!</h2>

            <p>
              Thank you for shopping with DMart.
              Your payment has been completed.
            </p>

            <p>
              <strong>Order ID:</strong> {order.orderId}
            </p>

            <p>
              <strong>Payment ID:</strong> {payment?.paymentId}
            </p>

            <p>
              <strong>Amount Paid:</strong> ₹
              {Number(payment?.amount || 0).toFixed(2)}
            </p>

            <p>
              <strong>Payment Method:</strong>{" "}
              {payment?.paymentMethod}
            </p>

            <button onClick={() => navigate("/home")}>
              Continue Shopping
            </button>
          </div>

        ) : cart.items.length === 0 && !order ? (

          <div className="empty-cart">
            <div className="empty-cart-icon">🛒</div>
            <h2>Your cart is empty</h2>
            <p>Looks like you haven't added anything yet.</p>

            <button onClick={() => navigate("/home")}>
              Start Shopping
            </button>
          </div>

        ) : (

          <div className="cart-layout">

            {/* Cart Items */}
            <section className="cart-items-section">

              {cart.items.map((item) => (
                <article
                  className="cart-item"
                  key={item.productId}
                >

                  <div className="cart-item-image">
                    <img
                      src={item.imageUrl || FALLBACK_IMAGE}
                      alt={item.productName}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                    />
                  </div>

                  <div className="cart-item-details">

                    <h3>{item.productName}</h3>

                    <p>{item.description}</p>

                    <span className="cart-item-price">
                      ₹{Number(item.price).toFixed(2)}
                    </span>

                    <div className="cart-item-actions">

                      <div className="quantity-control">

                        <button
                          onClick={() =>
                            handleQuantityChange(
                              item,
                              item.quantity - 1
                            )
                          }
                          disabled={
                            updatingProduct === item.productId ||
                            item.quantity <= 1 ||
                            !!order
                          }
                        >
                          −
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          onClick={() =>
                            handleQuantityChange(
                              item,
                              item.quantity + 1
                            )
                          }
                          disabled={
                            updatingProduct === item.productId ||
                            !!order
                          }
                        >
                          +
                        </button>

                      </div>

                      <button
                        className="remove-item-button"
                        onClick={() =>
                          handleRemoveItem(item.productId)
                        }
                        disabled={
                          updatingProduct === item.productId ||
                          !!order
                        }
                      >
                        Remove
                      </button>

                    </div>

                  </div>

                  <div className="cart-item-subtotal">
                    ₹
                    {(
                      Number(item.price) * item.quantity
                    ).toFixed(2)}
                  </div>

                </article>
              ))}

            </section>

            {/* Order Summary */}
            <aside className="order-summary">

              <h2>
                {order ? "Checkout Summary" : "Order Summary"}
              </h2>

              {order ? (
                <>
                  <div className="summary-row">
                    <span>Order ID</span>
                    <span>#{order.orderId}</span>
                  </div>

                  <div className="summary-row">
                    <span>Order Status</span>
                    <span>{order.status}</span>
                  </div>

                  {order.items?.map((item) => (
                    <div
                      className="summary-row"
                      key={item.orderItemId}
                    >
                      <span>
                        {item.productName} × {item.quantity}
                      </span>

                      <span>
                        ₹
                        {(
                          Number(item.price) * item.quantity
                        ).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <div className="summary-row">
                    <span>Items ({cartCount})</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>

                  <div className="summary-row">
                    <span>Delivery</span>
                    <span>Free</span>
                  </div>
                </>
              )}

              <div className="summary-divider" />

              <div className="summary-total">
                <span>Total</span>
                <strong>
                  ₹
                  {Number(
                    order?.totalAmount ?? cart.totalAmount
                  ).toFixed(2)}
                </strong>
              </div>

              {/* Checkout Button */}
              {!order ? (
                <button
                  className="checkout-button"
                  onClick={handlePlaceOrder}
                  disabled={placingOrder || cart.items.length === 0}
                >
                  {placingOrder
                    ? "Placing Order..."
                    : "Proceed to Checkout"}
                </button>
              ) : (
                <>
                  <label
                    htmlFor="paymentMethod"
                    style={{ display: "block", marginTop: "20px" }}
                  >
                    Select Payment Method
                  </label>

                  <select
                    id="paymentMethod"
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value)
                    }
                    disabled={processingPayment}
                    style={{
                      width: "100%",
                      padding: "12px",
                      marginTop: "10px",
                      marginBottom: "15px",
                    }}
                  >
                    <option value="UPI">UPI</option>
                    <option value="CARD">Credit / Debit Card</option>
                    <option value="NET_BANKING">Net Banking</option>
                    <option value="COD">Cash on Delivery</option>
                  </select>

                  <button
                    className="checkout-button"
                    onClick={handlePayment}
                    disabled={processingPayment}
                  >
                    {processingPayment
                      ? "Processing Payment..."
                      : "Pay Now"}
                  </button>
                </>
              )}

              {checkoutError && (
                <div className="cart-error">
                  {checkoutError}

                  {checkoutError.includes("session has expired") && (
                    <button onClick={() => navigate("/login")}>
                      Login Again
                    </button>
                  )}
                </div>
              )}

              <p className="secure-checkout">
                🔒 Secure shopping experience
              </p>

            </aside>

          </div>
        )}

      </main>
    </div>
  );
}

export default CartPage;
