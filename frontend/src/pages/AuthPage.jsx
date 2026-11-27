
import React from "react";
import { Outlet } from "react-router-dom";

import "./AuthPage.css";
import "../components/auth/Auth.css";

function AuthPage() {
  return (
    <div className="auth-page">
      <div className="auth-container">

        {/* Left branding section */}
        <div className="auth-brand">
          <div className="brand-content">
            <h1>DMart<span> 🛒</span></h1>
            <h3>
              Your Everyday<br />
              Shopping Destination
            </h3>

            <div className="brand-features">

              <div className="feature">
                <span>🛒</span>
                <div>
                  <h4>Wide Range of Products</h4>
                  <p>Everything you need in one place</p>
                </div>
              </div>

              <div className="feature">
                <span>％</span>
                <div>
                  <h4>Great Deals</h4>
                  <p>Best prices on your favourites</p>
                </div>
              </div>

              <div className="feature">
                <span>🚚</span>
                <div>
                  <h4>Easy Shopping</h4>
                  <p>Simple, secure and convenient</p>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Right form section */}
        <div className="auth-form-section">
          <Outlet />
        </div>

      </div>
    </div>
  );
}

export default AuthPage;
