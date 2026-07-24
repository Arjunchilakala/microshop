"use client";

import { type SubmitEvent, useEffect, useState } from "react";

type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
};

type OrderItem = {
  product_id: number;
  quantity: number;
};

const CATALOG_API_URL = process.env.NEXT_PUBLIC_CATALOG_API_URL ?? "http://localhost:8001";
const ORDERS_API_URL = process.env.NEXT_PUBLIC_ORDERS_API_URL ?? "http://localhost:8002";

const ICON_RULES: [string, string][] = [
  ["mouse", "🖱️"],
  ["keyboard", "⌨️"],
  ["hub", "🔌"],
  ["monitor", "🖥️"],
];

function iconFor(name: string): string {
  const match = ICON_RULES.find(([keyword]) => name.toLowerCase().includes(keyword));
  return match ? match[1] : "📦";
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [email, setEmail] = useState("");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [orderResult, setOrderResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${CATALOG_API_URL}/products`)
      .then((res) => res.json())
      .then((data: Product[]) => {
        setProducts(data);
        if (data.length > 0) {
          setSelectedProductId(data[0].id);
        }
      })
      .catch(() => setError("Could not load products from catalog-api."));
  }, []);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setOrderResult(null);

    if (selectedProductId === null) {
      return;
    }

    const items: OrderItem[] = [{ product_id: selectedProductId, quantity }];

    try {
      const response = await fetch(`${ORDERS_API_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer_email: email, items }),
      });

      if (!response.ok) {
        throw new Error(`orders-api responded with ${response.status}`);
      }

      const data = await response.json();
      setOrderResult(`Order placed! Confirmation ID: ${data.order_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to place order.");
    }
  }

  return (
    <main className="page">
      <header className="hero">
        <div className="hero-icon">🛒</div>
        <h1>Microshop</h1>
        <p>A small microservices storefront.</p>
      </header>

      <section className="product-grid">
        {products.map((product) => (
          <button
            key={product.id}
            type="button"
            className={`product-card ${selectedProductId === product.id ? "selected" : ""}`}
            onClick={() => setSelectedProductId(product.id)}
          >
            <div className="product-icon">{iconFor(product.name)}</div>
            <div className="product-name">{product.name}</div>
            <div className="product-price">${product.price.toFixed(2)}</div>
            <div className="product-stock">{product.stock} in stock</div>
          </button>
        ))}
      </section>

      {error && <p className="banner banner-error">{error}</p>}
      {orderResult && <p className="banner banner-success">{orderResult}</p>}

      <form onSubmit={handleSubmit} className="order-form">
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </label>

        <label>
          Quantity
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(event) => setQuantity(Number(event.target.value))}
          />
        </label>

        <button type="submit" className="submit-button">
          Place order
        </button>
      </form>
    </main>
  );
}
