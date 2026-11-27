
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./HomePage.css";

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

function HomePage() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartMessage, setCartMessage] = useState("");

  const [cart, setCart] = useState({
    items: [],
    totalAmount: 0,
  });

  const [cartLoading, setCartLoading] = useState(false);

  const api = useMemo(() => {
    const token = getAuthToken();

    return axios.create({
      baseURL: API_BASE_URL,
      headers: token
        ? { Authorization: `Bearer ${token}` }
        : {},
    });
  }, []);

  // Fetch products and cart when homepage loads
  useEffect(() => {
    fetchAllProducts();
    fetchCart();
  }, []);

  // Fetch all products
  const fetchAllProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/products/list");
      const productList = response.data;

      setAllProducts(productList);
      setProducts(productList);

      const uniqueCategories = [
        ...new Set(
          productList
            .map((product) => product.category)
            .filter(Boolean)
        ),
      ];

      setCategories(uniqueCategories);
    } catch (err) {
      console.error("Error fetching products:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load products. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch logged-in user's cart
  const fetchCart = async () => {
    try {
      setCartLoading(true);

      const response = await api.get("/cart");

      setCart({
        items: response.data?.items || [],
        totalAmount: response.data?.totalAmount || 0,
      });
    } catch (err) {
      console.error("Error fetching cart:", err);

      // A new customer may not have a cart yet
      if (err.response?.status === 404) {
        setCart({ items: [], totalAmount: 0 });
      }
    } finally {
      setCartLoading(false);
    }
  };

  // Calculate total quantity, not number of cart rows
  const cartCount = cart.items.reduce(
    (total, item) => total + (item.quantity || 0),
    0
  );

  // Filter products by category
  const handleCategoryChange = async (category) => {
    setSelectedCategory(category);
    setSearchTerm("");
    setError("");

    if (category === "All") {
      setProducts(allProducts);
      return;
    }

    try {
      setLoading(true);

      const response = await api.get(
        `/products/category/${encodeURIComponent(category)}`
      );

      setProducts(response.data);
    } catch (err) {
      console.error("Error fetching category products:", err);

      if (err.response?.status === 404) {
        setProducts([]);
      } else {
        setError("Unable to load this category. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Add product to cart
  const handleAddToCart = async (product) => {
    try {
      setCartMessage("");

      await api.post("/cart/items", {
        productId: product.productId,
        quantity: 1,
      });

      setCartMessage(
        `${product.productName} added to your cart successfully!`
      );

      // Refresh cart count and total
      await fetchCart();

      return true;
    } catch (err) {
      console.error("Add to cart error:", err);

      if (err.response?.status === 401) {
        setCartMessage("Your session has expired. Please log in again.");
      } else if (err.response?.status === 403) {
        setCartMessage("You are not authorized to modify this cart.");
      } else {
        setCartMessage(
          err.response?.data?.message ||
          "Unable to add this product to your cart."
        );
      }

      return false;
    }
  };

  // Search products
  const filteredProducts = products.filter((product) => {
    const search = searchTerm.trim().toLowerCase();

    return (
      product.productName?.toLowerCase().includes(search) ||
      product.description?.toLowerCase().includes(search) ||
      product.category?.toLowerCase().includes(search)
    );
  });

  return (
    <div className="home-page">

      {/* Header */}
      <header className="home-header">
        <div className="header-content">

          <div className="home-logo">
            DMart<span> 🛒</span>
          </div>

          <div className="header-search">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="header-actions">

            <div className="header-action">
              <span>👤</span>
              <small>Account</small>
            </div>

            {/* Clickable Cart */}
            <div
              className="header-action cart-header-action"
              onClick={() => navigate("/cart")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigate("/cart");
                }
              }}
            >
              <div className="cart-icon-wrapper">
                <span>🛒</span>

                {cartCount > 0 && (
                  <span className="cart-count">
                    {cartCount}
                  </span>
                )}
              </div>

              <small>Cart</small>

              {!cartLoading && (
                <small className="cart-total">
                  €{cart.totalAmount.toFixed(2)}
                </small>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Category Navigation */}
      <nav className="category-nav">
        <div className="category-list">

          <button
            className={selectedCategory === "All" ? "active" : ""}
            onClick={() => handleCategoryChange("All")}
          >
            All Products
          </button>

          {categories.map((category) => (
            <button
              key={category}
              className={
                selectedCategory === category ? "active" : ""
              }
              onClick={() => handleCategoryChange(category)}
            >
              {category}
            </button>
          ))}

        </div>
      </nav>

      <main className="home-content">

        {/* Hero Banner */}
        <section className="hero-banner">
          <div className="hero-text">

            <p className="hero-eyebrow">WELCOME TO DMART</p>

            <h1>
              Everything you need,
              <br />
              all in one place.
            </h1>

            <p>
              Discover your favourite products and enjoy a
              simple, convenient shopping experience.
            </p>

            <button
              onClick={() => {
                handleCategoryChange("All");
                window.scrollTo({
                  top: 500,
                  behavior: "smooth",
                });
              }}
            >
              Explore Products
            </button>

          </div>

          <div className="hero-illustration">
            🛍️
          </div>
        </section>

        {/* Products */}
        <section className="products-section">

          <div className="products-heading">
            <div>
              <h2>
                {selectedCategory === "All"
                  ? "Explore Products"
                  : selectedCategory}
              </h2>

              <p>Find something you'll love.</p>
            </div>

            <span>{filteredProducts.length} products</span>
          </div>

          {cartMessage && (
            <div className="cart-feedback" role="status">
              {cartMessage}
            </div>
          )}

          {loading ? (
            <div className="products-message">
              Loading products...
            </div>
          ) : error ? (
            <div className="products-message error-message">
              {error}
              <button onClick={fetchAllProducts}>
                Retry
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="products-message">
              No products found.
            </div>
          ) : (
            <div className="product-grid">

              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.productId}
                  product={product}
                  onAddToCart={handleAddToCart}
                />
              ))}

            </div>
          )}

        </section>
      </main>

      <footer className="home-footer">
        <p>
          © {new Date().getFullYear()} DMart. All rights reserved.
        </p>
      </footer>

    </div>
  );
}

function ProductCard({ product, onAddToCart }) {
  const [imageError, setImageError] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const handleClick = async () => {
    setAdding(true);
    setAdded(false);

    const success = await onAddToCart(product);

    setAdded(success);
    setAdding(false);
  };

  return (
    <article className="product-card">

      <div className="product-image-container">
        <img
          src={
            product.imageUrl && !imageError
              ? product.imageUrl
              : FALLBACK_IMAGE
          }
          alt={product.productName}
          onError={() => setImageError(true)}
        />
      </div>

      <div className="product-details">

        <span className="product-category">
          {product.category}
        </span>

        <h3>{product.productName}</h3>

        {/* Product Rating */}
        {product.reviewCount > 0 && (
          <div className="product-rating">
            <span className="rating-stars">
              {"★".repeat(
                Math.max(0, Math.min(5, Math.round(Number(product.averageRating) || 0)))
              )}
              {"☆".repeat(
                5 - Math.max(0, Math.min(5, Math.round(Number(product.averageRating) || 0)))
              )}
            </span>

            <span className="rating-value">
              {Number(product.averageRating).toFixed(1)}
            </span>

            <span className="review-count">
              ({product.reviewCount} reviews)
            </span>
          </div>
        )}

        <p className="product-description">
           {product.description?.trim() || "No description available."}
        </p>

        <div className="product-card-bottom">
          <span className="product-price">
            €{Number(product.price).toFixed(2)}
          </span>
        </div>

        <button
          className={`add-cart-button ${added ? "added" : ""}`}
          onClick={handleClick}
          disabled={adding}
        >
          {adding
            ? "Adding..."
            : added
              ? "✓ Added to Cart"
              : "🛒 Add to Cart"}
        </button>

      </div>
    </article>
  );
}

export default HomePage;
